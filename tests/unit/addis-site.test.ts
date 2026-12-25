// The Dr Addis public website (sites/addis/): a static site, separate from the app image.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const out = mkdtempSync(path.join(tmpdir(), 'addis-site-'))
const read = (file: string) => readFileSync(path.join(out, file), 'utf8')
const pages = () =>
  (readdirSync(out, { recursive: true }) as string[]).filter((f) => f.endsWith('.html'))

beforeAll(() => {
  execFileSync('node', ['sites/addis/build.mjs'], { env: { ...process.env, OUT: out } })
})
afterAll(() => rmSync(out, { recursive: true, force: true }))

describe('Dr Addis website', () => {
  it('builds every page in English and Amharic', () => {
    for (const page of ['', 'treatments', 'dentist', 'book', 'contact', 'privacy'])
      for (const root of ['', 'am']) {
        const html = read(path.join(root, page, 'index.html'))
        expect(html).toContain(`<html lang="${root ? 'am' : 'en'}">`)
      }
  })

  it('has no broken internal links or missing files', () => {
    for (const page of pages()) {
      const links = [...read(page).matchAll(/(?:href|src|srcset)="(\/[^"#]*)(?:#[^"]*)?"/g)]
      for (const [, link] of links) {
        const file = path.join(out, link.endsWith('/') ? `${link}index.html` : link)
        expect(existsSync(file), `${page} -> ${link}`).toBe(true)
      }
    }
  })

  it('shows the clinic phone and no placeholder or invented claims', () => {
    for (const page of pages()) {
      const html = read(page)
      expect(html).toContain('tel:+251901215757')
      expect(html).not.toMatch(/addis\.test|20K|lorem ipsum|TODO|\bETB\b|undefined/i)
    }
  })

  it('serves its Latin fonts itself', () => {
    expect(read('index.html')).not.toMatch(/fonts\.(googleapis|gstatic)/)
    for (const [, font] of read('assets/site.css').matchAll(/url\((fonts\/[^)]+)\)/g))
      expect(existsSync(path.join(out, 'assets', font)), font).toBe(true)
  })

  it('stays within the first-load budget', () => {
    const gz = (file: string) => gzipSync(readFileSync(path.join(out, file))).length
    // Home page without the hero photo and web fonts: 60 KB compressed.
    const core = ['index.html', 'assets/site.css', 'assets/site.js', 'assets/logo.png']
    expect(core.reduce((sum, f) => sum + gz(f), 0)).toBeLessThan(60_000)
    expect(gz('assets/mouth.js')).toBeLessThan(10_000)
    expect(statSync(path.join(out, 'assets/hero-800.jpg')).size).toBeLessThan(70_000)
    expect(statSync(path.join(out, 'assets/hero-1600.jpg')).size).toBeLessThan(200_000)
  })

  it('books through the clinic public API with the fields the route accepts', async () => {
    const html = read('am/book/index.html')
    document.documentElement.lang = 'am'
    document.body.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
    const reply = (body: unknown, status = 200) =>
      Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
    const fetchMock = vi.fn((url: string, options?: RequestInit) => {
      if (url.endsWith('/doctors'))
        return reply({ doctors: [{ id: 'd1', firstName: 'A', lastName: 'B' }] })
      if (url.includes('/slots')) return reply({ slots: [{ time: '09:30', available: true }] })
      if (options?.method === 'POST')
        return reply(
          { appointment: { appointmentNo: 'APT-1', date: '2030-01-07', time: '09:30' } },
          201
        )
      return reply({ username: null })
    })
    vi.stubGlobal('fetch', fetchMock)
    window.eval(read('assets/book.js'))

    const form = document.querySelector<HTMLFormElement>('#booking')!
    await vi.waitFor(() => expect(form.querySelectorAll('option')).toHaveLength(1))
    const set = (name: string, value: string) =>
      ((form.elements.namedItem(name) as HTMLInputElement).value = value)
    set('firstName', 'Abebe')
    set('lastName', 'Kebede')
    set('phone', '0911234567')
    set('date', '2030-01-07')
    form.elements.namedItem('date') &&
      (form.elements.namedItem('date') as HTMLInputElement).dispatchEvent(new Event('change'))
    await vi.waitFor(() => expect(form.querySelector('#slots button')).not.toBeNull())
    const slot = form.querySelector<HTMLButtonElement>('#slots button')!
    // 09:30 is 3:30 in the morning on the Ethiopian clock.
    expect(slot.textContent).toBe('3:30 ጠዋት')
    slot.click()
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    await vi.waitFor(() => expect(document.querySelector('#done')!.textContent).toContain('APT-1'))

    const [url, options] = fetchMock.mock.calls.find(([, o]) => o?.method === 'POST')!
    expect(url).toBe('https://addis.dental.clinic-cms.cc/api/public/addis/book')
    expect(JSON.parse(options!.body as string)).toEqual({
      firstName: 'Abebe',
      lastName: 'Kebede',
      phone: '0911234567',
      email: '',
      doctorId: 'd1',
      date: '2030-01-07',
      time: '09:30',
      chiefComplaint: '',
      website: '',
    })
    vi.unstubAllGlobals()
  })

  it('is not part of the app, so other clinics are unaffected', () => {
    const found = spawnSync('git', [
      'grep',
      '-l',
      'sites/addis',
      '--',
      'app',
      'components',
      'lib',
      'config',
      'proxy.ts',
    ])
    expect(found.stdout.toString()).toBe('')
  })
})
