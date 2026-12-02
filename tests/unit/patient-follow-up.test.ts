import { describe, expect, it } from 'vitest'
import {
  followUpNumberPrefix,
  nextFollowUpNumber,
  parseFollowUpInput,
  pickRelatedAppointment,
} from '@/lib/patient-follow-up'

const png = 'data:image/png;base64,iVBORw0KGgo='
const ok = { clinicalNotes: ' pain gone ', progressNotes: ' filling done ', signature: png }

describe('parseFollowUpInput', () => {
  it('trims both boxes and keeps the signature', () => {
    const r = parseFollowUpInput(ok)
    expect(r).toEqual({
      ok: true,
      value: {
        clinicalNotes: 'pain gone',
        progressNotes: 'filling done',
        signature: png,
        appointmentId: null,
      },
    })
  })
  it('requires both text boxes', () => {
    expect(parseFollowUpInput({ ...ok, clinicalNotes: '  ' }).ok).toBe(false)
    expect(parseFollowUpInput({ ...ok, progressNotes: '' }).ok).toBe(false)
  })
  it('requires a drawn PNG signature', () => {
    expect(parseFollowUpInput({ ...ok, signature: '' }).ok).toBe(false)
    expect(parseFollowUpInput({ ...ok, signature: 'data:text/html;base64,AAAA' }).ok).toBe(false)
    expect(parseFollowUpInput({ ...ok, signature: 'javascript:alert(1)' }).ok).toBe(false)
  })
  it('rejects oversized text and signatures', () => {
    expect(parseFollowUpInput({ ...ok, clinicalNotes: 'x'.repeat(10_001) }).ok).toBe(false)
    expect(
      parseFollowUpInput({ ...ok, signature: 'data:image/png;base64,' + 'A'.repeat(400_000) }).ok
    ).toBe(false)
  })
  it('never accepts a date from the client', () => {
    const r = parseFollowUpInput({ ...ok, createdAt: '2020-01-01', date: '2020-01-01' })
    expect(r.ok && Object.keys(r.value)).not.toContain('createdAt')
  })
})

describe('follow-up numbers', () => {
  it('uses the FUP prefix and a daily sequence', () => {
    const prefix = followUpNumberPrefix(new Date('2026-12-08T09:00:00Z'), 'Africa/Addis_Ababa')
    expect(prefix).toBe('FUP20261208')
    expect(nextFollowUpNumber(prefix, null)).toBe('FUP202612080001')
    expect(nextFollowUpNumber(prefix, 'FUP202612080001')).toBe('FUP202612080002')
  })
})

describe('pickRelatedAppointment', () => {
  const day = (d: Date) => d.toISOString().slice(0, 10)
  const a = (id: string, date: string, status = 'COMPLETED') => ({
    id,
    status,
    scheduledDate: new Date(date),
  })
  it('prefers the visit-day appointment', () => {
    const r = pickRelatedAppointment(
      [a('old', '2026-12-01'), a('today', '2026-12-08', 'CHECKED_IN')],
      '2026-12-08',
      day
    )
    expect(r?.id).toBe('today')
  })
  it('falls back to the most recent earlier one and skips cancelled', () => {
    const r = pickRelatedAppointment(
      [a('a', '2026-11-20'), a('b', '2026-12-05'), a('c', '2026-12-06', 'CANCELLED')],
      '2026-12-08',
      day
    )
    expect(r?.id).toBe('b')
  })
  it('returns null when there is none, and ignores future ones', () => {
    expect(pickRelatedAppointment([a('f', '2026-12-20')], '2026-12-08', day)).toBeNull()
  })
})
