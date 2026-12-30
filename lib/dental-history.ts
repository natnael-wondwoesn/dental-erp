import { CARIES_CLASSES, MOBILE_DEGREES } from '@/lib/abiy-exam-card'

/** The "Medical History" and "Dental History" tick boxes, shared by the exam card and assessments. */
export type DentalHistory = {
  drugAllergy: boolean
  giProblem: boolean
  missedTeeth: boolean
  mobileTeeth: string[]
  dentalCaries: string[]
  fillingTeeth: boolean
  rctDone: boolean
  prosthesis: boolean
}

export const EMPTY_DENTAL_HISTORY: DentalHistory = {
  drugAllergy: false,
  giProblem: false,
  missedTeeth: false,
  mobileTeeth: [],
  dentalCaries: [],
  fillingTeeth: false,
  rctDone: false,
  prosthesis: false,
}

const KIND = 'dental-history'
const FLAGS = [
  'drugAllergy',
  'giProblem',
  'missedTeeth',
  'fillingTeeth',
  'rctDone',
  'prosthesis',
] as const

/** Keep only known boxes and options. */
function clean(input: unknown): DentalHistory {
  const raw = (input ?? {}) as Record<string, unknown>
  const picked = (value: unknown, allowed: readonly string[]) =>
    Array.isArray(value) ? allowed.filter((option) => value.includes(option)) : []
  const history: DentalHistory = {
    ...EMPTY_DENTAL_HISTORY,
    mobileTeeth: picked(raw.mobileTeeth, MOBILE_DEGREES),
    dentalCaries: picked(raw.dentalCaries, CARIES_CLASSES),
  }
  for (const flag of FLAGS) history[flag] = raw[flag] === true
  return history
}

export function hasDentalHistory(history: DentalHistory): boolean {
  return (
    FLAGS.some((flag) => history[flag]) ||
    history.mobileTeeth.length > 0 ||
    history.dentalCaries.length > 0
  )
}

/** Stored in PatientAssessment.card; null when nothing is ticked. */
export function serializeDentalHistory(input: unknown): string | null {
  const history = clean(input)
  return hasDentalHistory(history) ? JSON.stringify({ kind: KIND, ...history }) : null
}

export function parseDentalHistory(stored: string | null | undefined): DentalHistory | null {
  if (!stored) return null
  try {
    const value = JSON.parse(stored)
    return value?.kind === KIND ? clean(value) : null
  } catch {
    return null
  }
}

/** Read-only rows, ticked items only. */
export function dentalHistoryRows(history: DentalHistory): [string, string][] {
  const named = (pairs: [boolean, string][]) =>
    pairs
      .filter(([on]) => on)
      .map(([, label]) => label)
      .join(', ')
  const rows: [string, string][] = [
    [
      'Medical History',
      named([
        [history.drugAllergy, 'Drug Allergy'],
        [history.giProblem, 'GI Problem'],
      ]),
    ],
    ['Missed Teeth', history.missedTeeth ? 'Yes' : ''],
    ['Mobile Teeth', history.mobileTeeth.join(', ')],
    ['Dental Caries', history.dentalCaries.map((c) => `Class ${c}`).join(', ')],
    [
      'Filling / RCT / Prosthesis',
      named([
        [history.fillingTeeth, 'Filling Teeth'],
        [history.rctDone, 'RCT Done'],
        [history.prosthesis, 'Prosthesis'],
      ]),
    ],
  ]
  return rows.filter(([, value]) => value)
}
