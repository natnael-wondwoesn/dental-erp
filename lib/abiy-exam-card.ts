import { usesAbiyWorkflow } from '@/lib/clinic-flags'

/**
 * The Examination Card used at D/R Abiy Special Dental Clinic. It mirrors the clinic's paper card
 * field for field: nothing is added, renamed or removed without the clinic's approval, and nothing
 * is ticked or filled in automatically.
 */
export const MOBILE_DEGREES = ['1st Degree', '2nd Degree', '3rd Degree'] as const
export const CARIES_CLASSES = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const

export interface AbiyExamCard {
  // 1. Patient information
  patientName: string
  cardNo: string
  sex: '' | 'Male' | 'Female'
  age: string
  address: string
  tel: string
  date: string
  remarks: string
  // 2. Examination and treatment
  temperature: string
  bloodPressure: string
  diabetic: string
  chiefComplaint: string
  extraOral: string
  intraOral: string
  // Medical history (only these two options)
  drugAllergy: boolean
  giProblem: boolean
  // 3. Dental history
  missedTeeth: boolean
  mobileTeeth: string[]
  dentalCaries: string[]
  fillingTeeth: boolean
  rctDone: boolean
  prosthesis: boolean
  // 4. Diagnosis and treatment
  with: string
  diagnosis: string
  treatmentPlane: string
  treatmentDone: string
  appointedDate: string
  appointedDetails: string
}

export const EMPTY_ABIY_EXAM_CARD: AbiyExamCard = {
  patientName: '',
  cardNo: '',
  sex: '',
  age: '',
  address: '',
  tel: '',
  date: '',
  remarks: '',
  temperature: '',
  bloodPressure: '',
  diabetic: '',
  chiefComplaint: '',
  extraOral: '',
  intraOral: '',
  drugAllergy: false,
  giProblem: false,
  missedTeeth: false,
  mobileTeeth: [],
  dentalCaries: [],
  fillingTeeth: false,
  rctDone: false,
  prosthesis: false,
  with: '',
  diagnosis: '',
  treatmentPlane: '',
  treatmentDone: '',
  appointedDate: '',
  appointedDetails: '',
}

const TEXT_LIMITS = {
  patientName: 190,
  cardNo: 60,
  age: 6,
  address: 500,
  tel: 30,
  remarks: 4000,
  temperature: 8,
  bloodPressure: 20,
  diabetic: 8,
  chiefComplaint: 4000,
  extraOral: 4000,
  intraOral: 4000,
  with: 190,
  diagnosis: 4000,
  treatmentPlane: 4000,
  treatmentDone: 4000,
  appointedDetails: 191,
} as const
const BOOLEANS = [
  'drugAllergy',
  'giProblem',
  'missedTeeth',
  'fillingTeeth',
  'rctDone',
  'prosthesis',
] as const
const DATES = ['date', 'appointedDate'] as const

const pick = (value: unknown, allowed: readonly string[]) =>
  Array.isArray(value) ? allowed.filter((option) => value.includes(option)) : []

/** Keeps only the card's own fields, trimmed and size-limited. Returns null for an empty card. */
export function normalizeAbiyExamCard(value: unknown): AbiyExamCard | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const source = value as Record<string, unknown>
  const card: AbiyExamCard = { ...EMPTY_ABIY_EXAM_CARD, mobileTeeth: [], dentalCaries: [] }
  for (const [key, limit] of Object.entries(TEXT_LIMITS)) {
    const raw = source[key]
    if (typeof raw === 'string' || typeof raw === 'number')
      (card as unknown as Record<string, unknown>)[key] = String(raw).trim().slice(0, limit)
  }
  for (const key of DATES) {
    const raw = source[key]
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) card[key] = raw
  }
  for (const key of BOOLEANS) card[key] = source[key] === true
  if (source.sex === 'Male' || source.sex === 'Female') card.sex = source.sex
  card.mobileTeeth = pick(source.mobileTeeth, MOBILE_DEGREES)
  card.dentalCaries = pick(source.dentalCaries, CARIES_CLASSES)
  const filled = Object.entries(card).some(([, v]) =>
    Array.isArray(v) ? v.length > 0 : v !== '' && v !== false
  )
  return filled ? card : null
}

export function serializeAbiyExamCard(value: unknown): string | null {
  const card = normalizeAbiyExamCard(value)
  return card ? JSON.stringify(card) : null
}

export function parseAbiyExamCard(value: unknown): AbiyExamCard | null {
  if (!value) return null
  try {
    return normalizeAbiyExamCard(typeof value === 'string' ? JSON.parse(value) : value)
  } catch {
    return null
  }
}

/** True where the Examination Card is used: D/R Abiy (by address or name) and the sales demo. */
export function isAbiyClinic(hostname: string, clinicName: string) {
  return /^abiy\./i.test(hostname) || usesAbiyWorkflow(clinicName)
}
