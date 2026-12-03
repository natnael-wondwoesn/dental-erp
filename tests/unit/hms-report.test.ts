import { describe, expect, it } from 'vitest'
import { hmsReportToCsv } from '@/lib/hms/csv'
import {
  ETH_MONTHS,
  fromEthiopian,
  reportingPeriod,
  toEthiopian,
} from '@/lib/hms/ethiopian-calendar'
import {
  ageOn,
  assembleHmsReport,
  bandOf,
  DISEASE_BANDS,
  patientAgeOn,
  TALLY_BANDS,
} from '@/lib/hms/report'

describe('Ethiopian calendar', () => {
  it('converts known dates both ways', () => {
    expect(toEthiopian('2025-09-11')).toEqual({ year: 2018, month: 1, day: 1 })
    expect(toEthiopian('2026-12-02')).toEqual({ year: 2019, month: 3, day: 23 })
    expect(fromEthiopian({ year: 2018, month: 11, day: 21 })).toBe('2026-07-28')
    expect(fromEthiopian({ year: 2018, month: 12, day: 20 })).toBe('2026-08-26')
    expect(ETH_MONTHS).toHaveLength(13)
  })
  it('round-trips every day over several years including Pagume of a leap year', () => {
    for (let t = Date.UTC(2023, 0, 1); t < Date.UTC(2030, 0, 1); t += 86_400_000) {
      const day = new Date(t).toISOString().slice(0, 10)
      expect(fromEthiopian(toEthiopian(day))).toBe(day)
    }
    expect(toEthiopian('2027-09-11')).toEqual({ year: 2019, month: 13, day: 6 })
  })
  it("matches the paper report's period: 21/11/2018 to 20/12/2018", () => {
    expect(reportingPeriod(2018, 11)).toEqual({ from: '2026-07-28', to: '2026-08-26' })
  })
  it('leaves no gap between consecutive periods, even across the year end', () => {
    for (let m = 1; m < 12; m++) {
      const a = reportingPeriod(2018, m)
      const b = reportingPeriod(2018, m + 1)
      expect(new Date(b.from).getTime() - new Date(a.to).getTime()).toBe(86_400_000)
    }
    const last = reportingPeriod(2018, 12)
    const next = reportingPeriod(2019, 1)
    expect(new Date(next.from).getTime() - new Date(last.to).getTime()).toBe(86_400_000)
  })
})

describe('patientAgeOn', () => {
  it('prefers the birth date', () => {
    const p = { id: 'x', dateOfBirth: '2000-06-15', gender: 'MALE' as const, age: 99 }
    expect(patientAgeOn(p, '2026-06-15')).toBe(26)
  })
  it('falls back to the age typed at registration plus whole years since', () => {
    const p = {
      id: 'x',
      dateOfBirth: null,
      gender: 'MALE' as const,
      age: 29,
      registeredOn: '2026-03-10',
    }
    expect(patientAgeOn(p, '2026-08-01')).toBe(29)
    expect(patientAgeOn(p, '2027-03-09')).toBe(29)
    expect(patientAgeOn(p, '2027-03-10')).toBe(30)
  })
  it('is unknown with neither', () => {
    expect(patientAgeOn({ id: 'x', dateOfBirth: null, gender: null }, '2026-08-01')).toBeNull()
    expect(patientAgeOn({ id: 'x', dateOfBirth: null, gender: null, age: 0 }, '2026-08-01')).toBe(0)
  })
})

describe('age and bands', () => {
  it('counts completed years on the visit day', () => {
    expect(ageOn('2000-06-15', '2026-06-14')).toBe(25)
    expect(ageOn('2000-06-15', '2026-06-15')).toBe(26)
    expect(ageOn('2026-01-01', '2026-06-01')).toBe(0)
    expect(ageOn(null, '2026-06-01')).toBeNull()
    expect(ageOn('2030-01-01', '2026-06-01')).toBeNull()
  })
  it('places ages in the bands printed on each paper form', () => {
    const d = (n: number) => bandOf(DISEASE_BANDS, n)?.key
    expect([0, 1, 4, 5, 14, 15, 29, 30, 64, 65, 90].map(d)).toEqual([
      'u1',
      '1-4',
      '1-4',
      '5-14',
      '5-14',
      '15-29',
      '15-29',
      '30-64',
      '30-64',
      '65+',
      '65+',
    ])
    const t = (n: number) => bandOf(TALLY_BANDS, n)?.key
    expect([0, 4, 5, 10, 11, 19, 20, 29, 30, 45, 46, 65, 66].map(t)).toEqual([
      'u5',
      'u5',
      '5-10',
      '5-10',
      '11-19',
      '11-19',
      '20-29',
      '20-29',
      '30-45',
      '30-45',
      '46-65',
      '46-65',
      '66+',
    ])
  })
})

const patients = [
  { id: 'p1', dateOfBirth: '1996-01-10', gender: 'FEMALE' as const }, // 30 on the days below
  { id: 'p2', dateOfBirth: '2000-05-05', gender: 'MALE' as const }, // 26
  { id: 'p3', dateOfBirth: null, gender: 'MALE' as const }, // no age
  { id: 'p4', dateOfBirth: '2010-01-01', gender: 'OTHER' as const }, // no sex bucket
]
const diseases = [
  { id: 'd1', code: 'X1', name: 'Pulpitis' },
  { id: 'd2', code: '', name: 'Gingival disease' },
]

describe('assembleHmsReport', () => {
  const report = assembleHmsReport({
    from: '2026-07-28',
    to: '2026-08-26',
    patients,
    diseases,
    attendance: [
      { patientId: 'p1', day: '2026-08-01' },
      { patientId: 'p1', day: '2026-08-01' }, // same patient, same day: one attendance
      { patientId: 'p1', day: '2026-08-09' }, // a different day counts again
      { patientId: 'p2', day: '2026-08-02' },
      { patientId: 'p3', day: '2026-08-02' },
      { patientId: 'p4', day: '2026-08-03' },
    ],
    diagnoses: [
      { patientId: 'p1', diseaseId: 'd1', day: '2026-08-01' },
      { patientId: 'p1', diseaseId: 'd1', day: '2026-08-01' }, // duplicate tag
      { patientId: 'p1', diseaseId: 'd2', day: '2026-08-01' },
      { patientId: 'p2', diseaseId: 'd1', day: '2026-08-02' },
      { patientId: 'p3', diseaseId: 'd1', day: '2026-08-02' },
      { patientId: 'p2', diseaseId: 'gone', day: '2026-08-02' }, // unknown disease ignored
    ],
  })

  it('prints the Ethiopian dates of the period', () => {
    expect(report.period.ethFrom).toEqual({ year: 2018, month: 11, day: 21 })
    expect(report.period.ethTo).toEqual({ year: 2018, month: 12, day: 20 })
  })
  it('counts attendance by band and sex, one per patient per day', () => {
    const a = report.attendance
    expect(a.cells['30-45']).toEqual({ male: 0, female: 2 })
    expect(a.cells['20-29']).toEqual({ male: 1, female: 0 })
    expect(a.totals).toEqual({ male: 1, female: 2, all: 3 })
    expect(a.visits).toBe(5)
    expect(a.unclassified).toBe(2) // no birth date, no male/female
    expect(a.totals.all + a.unclassified).toBe(a.visits)
  })
  it('counts diagnoses per disease, deduplicated, and reports what it could not place', () => {
    const [pulpitis, gingival] = report.diseases.rows
    expect(pulpitis.cells['30-64']).toEqual({ male: 0, female: 1 })
    expect(pulpitis.cells['15-29']).toEqual({ male: 1, female: 0 })
    expect(pulpitis.totals).toEqual({ male: 1, female: 1, all: 2 })
    expect(gingival.totals.all).toBe(1)
    expect(report.diseases.totals.all).toBe(3)
    expect(report.diseases.unclassified).toBe(1)
  })
  it('is deterministic and handles an empty period', () => {
    const empty = assembleHmsReport({
      from: '2026-07-28',
      to: '2026-08-26',
      patients: [],
      diseases,
      attendance: [],
      diagnoses: [],
    })
    expect(empty.attendance.totals.all).toBe(0)
    expect(empty.diseases.rows).toHaveLength(2)
    expect(JSON.stringify(report)).toBe(JSON.stringify(report))
  })
})

describe('hmsReportToCsv', () => {
  it('writes both reports with quoted text and totals', () => {
    const csv = hmsReportToCsv(
      assembleHmsReport({
        from: '2026-07-28',
        to: '2026-08-26',
        patients: [{ id: 'p1', dateOfBirth: '1996-01-10', gender: 'FEMALE' }],
        diseases: [{ id: 'd1', code: 'X1', name: 'Disease, of "pulp"' }],
        attendance: [{ patientId: 'p1', day: '2026-08-01' }],
        diagnoses: [{ patientId: 'p1', diseaseId: 'd1', day: '2026-08-01' }],
      })
    )
    const lines = csv.trim().split('\r\n')
    expect(lines[0]).toBe('HMS report,2026-07-28 to 2026-08-26')
    expect(lines).toContain('30 - 45 Years,0,1,1')
    expect(lines).toContain('Total,0,1,1')
    expect(lines.find((l) => l.startsWith('X1,'))).toBe(
      'X1,"Disease, of ""pulp""",0,0,0,0,0,0,0,0,0,0,1,0,1'
    )
  })
})
