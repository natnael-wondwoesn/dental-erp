import { describe, expect, it } from 'vitest'
import {
  followUpNumberPrefix,
  nextFollowUpNumber,
  parseFollowUpInput,
  pickRelatedAppointment,
  toTreatmentRecords,
} from '@/lib/patient-follow-up'

describe('parseFollowUpInput', () => {
  it('takes one trimmed box and no signature', () => {
    expect(parseFollowUpInput({ visitNotes: ' archwire adjusted ' })).toEqual({
      ok: true,
      value: { visitNotes: 'archwire adjusted', appointmentId: null },
    })
  })
  it('refuses a blank or oversized box', () => {
    expect(parseFollowUpInput({ visitNotes: '  ' }).ok).toBe(false)
    expect(parseFollowUpInput(null).ok).toBe(false)
    expect(parseFollowUpInput({ visitNotes: 'x'.repeat(10_001) }).ok).toBe(false)
  })
  it('never accepts a date from the client', () => {
    const r = parseFollowUpInput({ visitNotes: 'n', createdAt: '2020-01-01' })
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

describe('toTreatmentRecords', () => {
  const p = (id: string, assessment?: string, visit?: string) => ({
    id,
    patientId: id.toUpperCase(),
    firstName: 'A',
    lastName: id,
    phone: '0900000000',
    assessments: assessment ? [{ createdAt: new Date(assessment) }] : [],
    followUps: visit ? [{ createdAt: new Date(visit) }] : [],
    _count: { assessments: assessment ? 1 : 0, followUps: visit ? 2 : 0 },
  })
  it('counts every session and puts the most recently seen patient first', () => {
    const rows = toTreatmentRecords([
      p('old', '2026-11-01T08:00:00Z'),
      p('back', '2026-10-01T08:00:00Z', '2026-12-20T08:00:00Z'),
    ])
    expect(rows.map((r) => r.id)).toEqual(['back', 'old'])
    expect(rows[0]).toMatchObject({ sessions: 3, lastVisit: '2026-12-20T08:00:00.000Z' })
  })
})
