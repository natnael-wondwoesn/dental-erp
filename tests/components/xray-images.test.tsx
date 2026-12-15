import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { XrayImages } from '@/components/xray/xray-images'

const toast = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }))

const xray = {
  id: 'doc1',
  originalName: 'molar.png',
  description: 'Tooth 46',
  createdAt: '2026-12-10T08:00:00.000Z',
}

function respond(body: unknown, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response)
}

describe('XrayImages', () => {
  beforeEach(() => vi.restoreAllMocks())
  afterEach(() => vi.restoreAllMocks())

  it('lists only x-rays, labelled as X-ray images', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => respond({ documents: [xray] }))
    render(<XrayImages patientId="p1" />)

    expect(screen.getByText('X-ray images')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /open x-ray tooth 46/i })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/patients/p1/documents?type=XRAY')
    expect(screen.getByAltText('Tooth 46')).toHaveAttribute(
      'src',
      '/api/patients/p1/documents/doc1?download=true'
    )
  })

  it('says so when a patient has none', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => respond({ documents: [] }))
    render(<XrayImages patientId="p1" />)
    expect(await screen.findByText('No x-ray images yet.')).toBeInTheDocument()
  })

  it('uploads as XRAY, attached to the treatment, with the note', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => respond({ documents: [] }))
    render(<XrayImages patientId="p1" treatmentId="t1" />)
    await screen.findByText('No x-ray images yet.')
    expect(fetchMock).toHaveBeenCalledWith('/api/patients/p1/documents?type=XRAY&treatmentId=t1')

    fireEvent.change(screen.getByLabelText('X-ray note'), { target: { value: 'Tooth 36' } })
    const file = new File([new Uint8Array([1, 2, 3])], 'bitewing.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Choose x-ray images'), { target: { files: [file] } })

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')
      expect(post).toBeTruthy()
      const body = (post![1] as RequestInit).body as FormData
      expect(body.get('documentType')).toBe('XRAY')
      expect(body.get('treatmentId')).toBe('t1')
      expect(body.get('description')).toBe('Tooth 36')
      expect((body.get('file') as File).name).toBe('bitewing.png')
    })
  })

  it('refuses files over 10 MB without sending them', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => respond({ documents: [] }))
    render(<XrayImages patientId="p1" />)
    await screen.findByText('No x-ray images yet.')

    const big = new File([new Uint8Array(1)], 'huge.png', { type: 'image/png' })
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 })
    fireEvent.change(screen.getByLabelText('Choose x-ray images'), { target: { files: [big] } })

    await waitFor(() => expect(toast).toHaveBeenCalled())
    expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit)?.method === 'POST')).toBe(
      false
    )
  })

  it('deletes an opened x-ray after confirmation', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => respond({ documents: [xray] }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<XrayImages patientId="p1" />)

    fireEvent.click(await screen.findByRole('button', { name: /open x-ray tooth 46/i }))
    fireEvent.click(await screen.findByRole('button', { name: /delete/i }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/patients/p1/documents/doc1', {
        method: 'DELETE',
      })
    )
  })
})
