import { describe, expect, it } from 'vitest'
import catalog from '@/config/saas-modules.json'
import { modulesForPath, validateModules } from '@/lib/saas/catalog'
import { parseDiseaseInput } from '@/lib/hms/diseases'
import { parsePeriod } from '@/lib/hms/load'

describe('hms module registration', () => {
  it('is a module that needs patients, and is off unless granted', () => {
    expect(catalog.hms).toEqual(['patients'])
    expect(() => validateModules(['core', 'hms'])).toThrow('hms requires patients')
    expect(validateModules(['core', 'patients', 'hms'])).toContain('hms')
    // a clinic's existing grants stay valid without it
    expect(validateModules(['core', 'patients', 'appointments'])).not.toContain('hms')
  })
  it('blocks its pages and APIs for clinics without the module', () => {
    expect(modulesForPath('/hms')).toEqual(['hms'])
    expect(modulesForPath('/api/hms/report')).toEqual(['hms'])
    expect(modulesForPath('/api/hms/diseases/abc')).toEqual(['hms'])
    expect(modulesForPath('/api/hms/diagnoses')).toEqual(['hms'])
  })
})

describe('parsePeriod', () => {
  it('accepts an inclusive range and rejects bad ones', () => {
    expect(parsePeriod('2026-07-28', '2026-08-26')).toEqual({
      ok: true,
      from: '2026-07-28',
      to: '2026-08-26',
    })
    expect(parsePeriod('2026-08-26', '2026-07-28').ok).toBe(false)
    expect(parsePeriod('28/07/2026', '2026-08-26').ok).toBe(false)
    expect(parsePeriod(null, '2026-08-26').ok).toBe(false)
    expect(parsePeriod('2024-01-01', '2026-01-01').ok).toBe(false)
  })
})

describe('parseDiseaseInput', () => {
  it('requires a name when creating and trims', () => {
    expect(parseDiseaseInput({ name: ' Pulpitis ', code: ' K04 ' }, true)).toEqual({
      ok: true,
      value: { name: 'Pulpitis', code: 'K04' },
    })
    expect(parseDiseaseInput({ code: 'x' }, true).ok).toBe(false)
    expect(parseDiseaseInput({ name: '  ' }, true).ok).toBe(false)
  })
  it('updates only what is sent', () => {
    expect(parseDiseaseInput({ isActive: false }, false)).toEqual({
      ok: true,
      value: { isActive: false },
    })
    expect(parseDiseaseInput({}, false).ok).toBe(false)
    expect(parseDiseaseInput({ isActive: 'no' }, false).ok).toBe(false)
  })
})
