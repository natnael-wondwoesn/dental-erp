/**
 * Golden Speciality Dental Clinic's "Orthodontic Examination Card" (Patient Record). It mirrors the
 * clinic's paper card field for field. Nothing is ticked or filled in automatically except the
 * patient's registration details (name, ID, age, sex, address, phone) and the doctor's name, and the
 * date, which is the day the record is saved.
 *
 * One spec drives the form, the validation and the tests: a radio group stores one of its options
 * (or ''), a multi group stores the ticked options, a text field stores a trimmed string.
 */
export const UPPER_TEETH = [
  '18',
  '17',
  '16',
  '15',
  '14',
  '13',
  '12',
  '11',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
  '27',
  '28',
] as const
export const LOWER_TEETH = [
  '48',
  '47',
  '46',
  '45',
  '44',
  '43',
  '42',
  '41',
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '38',
] as const

const YES_NO = ['Yes', 'No'] as const
const NORMAL_ABNORMAL = ['Normal', 'Abnormal'] as const
const NORMAL_DEEP_FLAT = ['Normal', 'Deep', 'Flat'] as const
const CLASSES = ['Class I', 'Class II', 'Class III'] as const

export const RADIO_FIELDS = {
  sex: ['M', 'F'],
  medicalConditions: ['None', 'Yes, specify'],
  medications: ['None', 'Yes, specify'],
  allergies: ['None', 'Yes, specify'],
  ankylosesSuspected: YES_NO,
  tmjSymptoms: YES_NO,
  traumaHistory: YES_NO,
  profile: ['Straight', 'Convex', 'Concave'],
  lipCompetence: ['Competent', 'Incompetent'],
  smileLine: ['High', 'Average', 'Low'],
  mentolabialSulcus: ['Normal', 'Deep', 'Flat'],
  molarRight: CLASSES,
  molarLeft: CLASSES,
  canineRight: CLASSES,
  canineLeft: CLASSES,
  deviation: ['Upper', 'Lower', 'None'],
  pegLaterals: YES_NO,
  oralMucosa: NORMAL_ABNORMAL,
  tongue: NORMAL_ABNORMAL,
  frenum: NORMAL_ABNORMAL,
  tonsils: ['Normal', 'Enlarged', 'Removed'],
  oralHygiene: ['Good', 'Fair', 'Poor'],
  cariesActivity: ['Low', 'Moderate', 'High'],
  gingiva: ['Healthy', 'Inflamed', 'Bleeding'],
  occlusalPlane: ['Normal', 'Cant'],
  curveOfSpee: NORMAL_DEEP_FLAT,
  curveOfWilson: NORMAL_DEEP_FLAT,
  occlusalCant: ['Present', 'Absent'],
  posteriorInterference: YES_NO,
  anteriorInterference: YES_NO,
  tmjPain: YES_NO,
  tmjClicking: YES_NO,
  tmjLimitation: YES_NO,
} as const satisfies Record<string, readonly string[]>

export const MULTI_FIELDS = {
  habits: ['Thumb sucking', 'Tongue thrust', 'Mouth breathing', 'Nail biting', 'Other'],
  crossbite: ['Anterior', 'Posterior', 'None'],
  teethPresentUpper: UPPER_TEETH,
  teethPresentLower: LOWER_TEETH,
  radiographs: [
    'OPG',
    'Lateral Cephalogram',
    'PA Cephalogram',
    'Study Models',
    'Intraoral Periapicals',
    'CBCT',
    'Photos',
    'Other',
  ],
} as const satisfies Record<string, readonly string[]>

const SHORT = 190
const LONG = 4000
export const TEXT_FIELDS = {
  // Patient information (the date is not here: it is the day the record is saved)
  patientId: SHORT,
  age: 6,
  caseNo: 60,
  patientName: SHORT,
  address: 500,
  tel: 30,
  // Medical history
  medicalConditionsDetails: SHORT,
  medicationsDetails: SHORT,
  allergiesDetails: SHORT,
  habitsOther: SHORT,
  traumaDetails: SHORT,
  // Facial analysis
  facialForm: SHORT,
  nasolabialAngle: 8,
  facialOtherObservations: LONG,
  // Extra-oral & intra-oral examination
  overjet: 8,
  overbite: 8,
  midlineMaxillary: 8,
  midlineMandibular: 8,
  missingTeeth: SHORT,
  supernumeraryTeeth: SHORT,
  impactedTeeth: SHORT,
  teethShapeAnomaly: SHORT,
  examOther: SHORT,
  // Intra-oral examination
  oralMucosaDetails: SHORT,
  tongueDetails: SHORT,
  frenumDetails: SHORT,
  intraOralOtherFindings: LONG,
  // Occlusal analysis
  occlusalOther: LONG,
  // Periodontal status (score, remarks)
  plaqueIndexScore: 20,
  plaqueIndexRemarks: SHORT,
  gingivalIndexScore: 20,
  gingivalIndexRemarks: SHORT,
  bleedingOnProbingScore: 20,
  bleedingOnProbingRemarks: SHORT,
  calculusScore: 20,
  calculusRemarks: SHORT,
  pocketDepthScore: 20,
  pocketDepthRemarks: SHORT,
  // TMJ evaluation
  tmjOthers: SHORT,
  // Radiographic examination
  radiographsOther: SHORT,
  // Diagnosis and treatment plan
  diagnosis: LONG,
  treatmentObjectives: LONG,
  proposedTreatment: LONG,
  appliances: LONG,
  treatmentDuration: SHORT,
  retentionPlan: LONG,
  // Progress and next appointment
  treatmentDone: LONG,
  nextAppointmentTime: 20,
  // Signatures
  doctorName: SHORT,
} as const satisfies Record<string, number>

export const DATE_FIELDS = ['nextAppointmentDate'] as const
/** Drawn signatures (PNG data URLs). */
export const SIGNATURE_FIELDS = ['doctorSignature', 'patientSignature'] as const
export const goldenAssessmentDate = (value: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Addis_Ababa' }).format(new Date(value))
const SIGNATURE_MAX = 200_000
const PNG_DATA_URL = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/

type Radio = keyof typeof RADIO_FIELDS
type Multi = keyof typeof MULTI_FIELDS
export type GoldenOrthoCard = { [K in keyof typeof TEXT_FIELDS]: string } & {
  [K in Radio]: '' | (typeof RADIO_FIELDS)[K][number]
} & { [K in Multi]: string[] } & { [K in (typeof DATE_FIELDS)[number]]: string } & {
  [K in (typeof SIGNATURE_FIELDS)[number]]: string
}

export function emptyGoldenOrthoCard(): GoldenOrthoCard {
  const card: Record<string, unknown> = {}
  for (const k of Object.keys(TEXT_FIELDS)) card[k] = ''
  for (const k of Object.keys(RADIO_FIELDS)) card[k] = ''
  for (const k of Object.keys(MULTI_FIELDS)) card[k] = []
  for (const k of DATE_FIELDS) card[k] = ''
  for (const k of SIGNATURE_FIELDS) card[k] = ''
  return card as GoldenOrthoCard
}

/** Keeps only the card's own fields, trimmed and limited. Returns null when nothing is filled in. */
export function normalizeGoldenOrthoCard(value: unknown): GoldenOrthoCard | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const src = value as Record<string, unknown>
  const card = emptyGoldenOrthoCard() as unknown as Record<string, unknown>
  for (const [k, limit] of Object.entries(TEXT_FIELDS)) {
    const raw = src[k]
    if (typeof raw === 'string' || typeof raw === 'number')
      card[k] = String(raw).trim().slice(0, limit)
  }
  for (const [k, options] of Object.entries(RADIO_FIELDS) as [string, readonly string[]][]) {
    if (typeof src[k] === 'string' && options.includes(src[k] as string)) card[k] = src[k]
  }
  for (const [k, options] of Object.entries(MULTI_FIELDS) as [string, readonly string[]][]) {
    if (Array.isArray(src[k])) card[k] = options.filter((o) => (src[k] as unknown[]).includes(o))
  }
  for (const k of DATE_FIELDS) {
    if (typeof src[k] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src[k] as string)) card[k] = src[k]
  }
  for (const k of SIGNATURE_FIELDS) {
    const raw = src[k]
    if (typeof raw === 'string' && raw.length <= SIGNATURE_MAX && PNG_DATA_URL.test(raw))
      card[k] = raw
  }
  const filled = Object.values(card).some((v) => (Array.isArray(v) ? v.length > 0 : v !== ''))
  return filled ? (card as unknown as GoldenOrthoCard) : null
}

export function serializeGoldenOrthoCard(value: unknown): string | null {
  const card = normalizeGoldenOrthoCard(value)
  return card ? JSON.stringify(card) : null
}

export function parseGoldenOrthoCard(value: unknown): GoldenOrthoCard | null {
  if (!value) return null
  try {
    return normalizeGoldenOrthoCard(typeof value === 'string' ? JSON.parse(value) : value)
  } catch {
    return null
  }
}
