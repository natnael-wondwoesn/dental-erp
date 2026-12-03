import { toEthiopian } from '@/lib/hms/ethiopian-calendar'

/**
 * Pure calculation of the two Ministry paper reports a clinic fills in by hand every month:
 *  - the Patient/Client Attendance Tally Sheet (OPD attendance by age band and sex), and
 *  - the OPD Disease Classification form (diagnoses by age band and sex).
 * Nothing here touches the database; lib/hms/load.ts gathers the inputs.
 */
export type Band = { key: string; label: string; min: number; max: number | null }
export type SexKey = 'male' | 'female'

/** Age bands printed on the OPD Disease Classification form (columns: Male then Female). */
export const DISEASE_BANDS: Band[] = [
  { key: 'u1', label: '<1 yrs', min: 0, max: 0 },
  { key: '1-4', label: '1-4 yrs', min: 1, max: 4 },
  { key: '5-14', label: '5-14 yrs', min: 5, max: 14 },
  { key: '15-29', label: '15-29 yrs', min: 15, max: 29 },
  { key: '30-64', label: '30-64 yrs', min: 30, max: 64 },
  { key: '65+', label: '>65 yrs', min: 65, max: null },
]

/** Age bands printed on the Patient/Client Attendance Tally Sheet. */
export const TALLY_BANDS: Band[] = [
  { key: 'u5', label: '<5 Years', min: 0, max: 4 },
  { key: '5-10', label: '5 - 10 Years', min: 5, max: 10 },
  { key: '11-19', label: '11 - 19 Years', min: 11, max: 19 },
  { key: '20-29', label: '20 - 29 Years', min: 20, max: 29 },
  { key: '30-45', label: '30 - 45 Years', min: 30, max: 45 },
  { key: '46-65', label: '46 - 65 Years', min: 46, max: 65 },
  { key: '66+', label: '>= 66 Years', min: 66, max: null },
]

export type PatientFacts = {
  id: string
  dateOfBirth: string | null // YYYY-MM-DD
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null
  /** Age typed at registration, used only when there is no birth date. */
  age?: number | null
  /** Day (YYYY-MM-DD) the patient was registered; the typed age was true on that day. */
  registeredOn?: string
}

/** Completed years on `day` (both YYYY-MM-DD); null when the birth date is missing or in the future. */
export function ageOn(dateOfBirth: string | null, day: string): number | null {
  if (!dateOfBirth) return null
  const [by, bm, bd] = dateOfBirth.split('-').map(Number)
  const [y, m, d] = day.split('-').map(Number)
  let age = y - by
  if (m < bm || (m === bm && d < bd)) age -= 1
  return age >= 0 ? age : null
}

/**
 * The patient's age on `day`. From the birth date when there is one; otherwise the age typed at
 * registration plus the whole years since the registration day.
 */
export function patientAgeOn(p: PatientFacts, day: string): number | null {
  if (p.dateOfBirth) return ageOn(p.dateOfBirth, day)
  if (p.age === null || p.age === undefined) return null
  const since = p.registeredOn ? ageOn(p.registeredOn, day) : 0
  return p.age + (since ?? 0)
}

export function bandOf(bands: Band[], age: number): Band | undefined {
  return bands.find((b) => age >= b.min && (b.max === null || age <= b.max))
}

type Cells = Record<string, { male: number; female: number }>
const emptyCells = (bands: Band[]): Cells =>
  Object.fromEntries(bands.map((b) => [b.key, { male: 0, female: 0 }]))

/** Adds one person-event to `cells`; returns false when age or sex cannot be classified. */
function place(cells: Cells, bands: Band[], p: PatientFacts | undefined, day: string): boolean {
  const age = p ? patientAgeOn(p, day) : null
  const band = age === null ? undefined : bandOf(bands, age)
  const sex: SexKey | null =
    p?.gender === 'MALE' ? 'male' : p?.gender === 'FEMALE' ? 'female' : null
  if (!band || !sex) return false
  cells[band.key][sex] += 1
  return true
}

const totals = (cells: Cells) =>
  Object.values(cells).reduce((t, c) => ({ male: t.male + c.male, female: t.female + c.female }), {
    male: 0,
    female: 0,
  })

export type AttendanceEvent = { patientId: string; day: string }

export function buildAttendance(events: AttendanceEvent[], patients: Map<string, PatientFacts>) {
  const seen = new Set<string>()
  const cells = emptyCells(TALLY_BANDS)
  let unclassified = 0
  for (const e of events) {
    const key = `${e.patientId}|${e.day}`
    if (seen.has(key)) continue
    seen.add(key)
    if (!place(cells, TALLY_BANDS, patients.get(e.patientId), e.day)) unclassified += 1
  }
  const t = totals(cells)
  return {
    bands: TALLY_BANDS,
    cells,
    totals: { ...t, all: t.male + t.female },
    unclassified,
    visits: seen.size,
  }
}

export type DiseaseRef = { id: string; code: string; name: string }
export type DiagnosisEvent = { patientId: string; diseaseId: string; day: string }

export function buildDiseaseReport(
  events: DiagnosisEvent[],
  diseases: DiseaseRef[],
  patients: Map<string, PatientFacts>
) {
  const rows = diseases.map((d) => ({ ...d, cells: emptyCells(DISEASE_BANDS) }))
  const byId = new Map(rows.map((r) => [r.id, r]))
  const seen = new Set<string>()
  let unclassified = 0
  for (const e of events) {
    const row = byId.get(e.diseaseId)
    if (!row) continue
    const key = `${e.patientId}|${e.diseaseId}|${e.day}`
    if (seen.has(key)) continue
    seen.add(key)
    if (!place(row.cells, DISEASE_BANDS, patients.get(e.patientId), e.day)) unclassified += 1
  }
  const grand = { male: 0, female: 0 }
  const out = rows.map((r) => {
    const t = totals(r.cells)
    grand.male += t.male
    grand.female += t.female
    return { ...r, totals: { ...t, all: t.male + t.female } }
  })
  return {
    bands: DISEASE_BANDS,
    rows: out,
    totals: { ...grand, all: grand.male + grand.female },
    unclassified,
  }
}

export type HmsReport = ReturnType<typeof assembleHmsReport>

/** Both reports for the period, plus the Ethiopian dates the paper forms print. */
export function assembleHmsReport(input: {
  from: string
  to: string
  attendance: AttendanceEvent[]
  diagnoses: DiagnosisEvent[]
  diseases: DiseaseRef[]
  patients: PatientFacts[]
}) {
  const patients = new Map(input.patients.map((p) => [p.id, p]))
  return {
    period: {
      from: input.from,
      to: input.to,
      ethFrom: toEthiopian(input.from),
      ethTo: toEthiopian(input.to),
    },
    attendance: buildAttendance(input.attendance, patients),
    diseases: buildDiseaseReport(input.diagnoses, input.diseases, patients),
  }
}
