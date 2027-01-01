/** btFana-only features are enabled by clinic name so every other clinic is unaffected. */
export function isBtfanaClinicName(name: string | null | undefined): boolean {
  return /btfana/i.test(name ?? '')
}

/** Megenagna, by clinic name. Its own record spells it "Megnagna", so accept both. */
export function isMegenagnaClinicName(name: string | null | undefined): boolean {
  return /mege?nagna/i.test(name ?? '')
}

/** Clinics whose patient page uses "New Assessment" and its history table. */
export function usesSimpleAssessment(name: string | null | undefined): boolean {
  return isBtfanaClinicName(name) || isMegenagnaClinicName(name)
}

/** Golden-only features (follow-up notes, orthodontic examination card), by clinic name. */
export function isGoldenClinicName(name: string | null | undefined): boolean {
  return /golden/i.test(name ?? '')
}

/** Good News-only registration form (no alternate phone, email, region, postal code), by clinic name. */
export function isGoodNewsClinicName(name: string | null | undefined): boolean {
  return /good\s*news/i.test(name ?? '')
}

/** Reception at these clinics may open the prescription pages (and /forms, which the role already has). */
export function isReceptionFormsPath(
  role: string | undefined,
  clinicName: string | null | undefined,
  path: string
): boolean {
  return (
    role === 'RECEPTIONIST' &&
    isReceptionFormsClinicName(clinicName) &&
    (path === '/prescriptions' || path.startsWith('/prescriptions/'))
  )
}

/** Melody-only printable forms (medical certificate, prescription paper), by clinic name. */
export function isMelodyClinicName(name: string | null | undefined): boolean {
  return /melody/i.test(name ?? '')
}

/** Clinics whose receptionists prepare and email medical certificates and prescriptions (Good News, Melody, Dr Addis). */
export function isReceptionFormsClinicName(name: string | null | undefined): boolean {
  return isGoodNewsClinicName(name) || isMelodyClinicName(name) || isDrAddisClinicName(name)
}

/** Dr Addis-only printable forms (consult form, medical certificate), by clinic name. */
export function isDrAddisClinicName(name: string | null | undefined): boolean {
  return /\bd\/?r\.?\s+addis\b/i.test(name ?? '')
}

/** Dr Addis reception works with patients, appointments, forms and billing only. */
export function isRestrictedReception(
  role: string | undefined,
  clinicName: string | null | undefined
): boolean {
  return role === 'RECEPTIONIST' && isDrAddisClinicName(clinicName)
}

/** First path segments a restricted receptionist may open (the sidebar shows exactly these, plus the shared pages). */
export const RESTRICTED_RECEPTION_SEGMENTS: ReadonlySet<string> = new Set([
  'dashboard',
  'patients',
  'appointments',
  'forms',
  'billing',
  'notifications',
  'search',
])

/**
 * API areas a restricted receptionist must not call: the modules she has no screen for. A deny-list on
 * purpose, so everything the allowed screens call behind the scenes (staff lists, procedures, uploads) keeps
 * working.
 */
const RESTRICTED_RECEPTION_API =
  /^\/api\/(?:braces|crm|communications|loyalty|referrals|memberships|video|ai|data-import|staff-invites|lab-orders|lab-vendors|inventory|sterilization|devices|finance|reports)(?:\/|$)|^\/api\/patients\/[^/]+\/(?:braces|clinical-chart)(?:\/|$)/

export function isRestrictedReceptionApiPath(path: string): boolean {
  return RESTRICTED_RECEPTION_API.test(path.split('?')[0])
}

/** Abiy's own branding (printed forms, paper card numbers, hidden admin areas), by clinic name. */
export function isAbiyClinicName(name: string | null | undefined): boolean {
  return /\babiy\b/i.test(name ?? '')
}

/**
 * Which of Abiy's two card runs a number belongs to. Brace numbers count up from 1002, below the
 * last paper number (7470); everything else is a standard patient.
 */
export function abiyPatientType(cardNumber: string): 'Brace' | 'Standard' {
  const running = /^02\/(\d+)\//.exec(cardNumber)?.[1]
  return running && Number(running) < 7470 ? 'Brace' : 'Standard'
}

/** Abiy's way of working: Abiy itself and the sales demo, which shows it without Abiy's branding. */
export function usesAbiyWorkflow(name: string | null | undefined): boolean {
  return isAbiyClinicName(name) || /\bdemo\b/i.test(name ?? '')
}

/** Abiy books by day only: no time slot, so two visits may share a time. */
export async function booksWithoutTimeSlot(
  findName: () => Promise<{ name: string } | null | undefined>
): Promise<boolean> {
  return usesAbiyWorkflow((await findName())?.name)
}

/** Abiy doctors work with assessment and treatment, orthodontics, forms and prescriptions only. */
export function isRestrictedDoctor(
  role: string | undefined,
  clinicName: string | null | undefined
): boolean {
  return role === 'DOCTOR' && usesAbiyWorkflow(clinicName)
}

/** `patients` stays open because assessments and orthodontic cards are opened from the patient. */
const RESTRICTED_DOCTOR_SEGMENTS: ReadonlySet<string> = new Set([
  'dashboard',
  'treatment-queue',
  'doctor',
  'patients',
  'treatments',
  'treatment',
  'braces',
  'forms',
  'prescriptions',
  'notifications',
  'search',
])

/** Money, stock, messaging and the other areas a restricted doctor has no screen for. */
const RESTRICTED_DOCTOR_API =
  /^\/api\/(?:billing|invoices|payments|payment-plans|insurance-claims|insurance-providers|pre-authorizations|finance|reports|crm|communications|loyalty|referrals|memberships|video|ai|data-import|staff-invites|lab-orders|lab-vendors|inventory|sterilization|devices|hms)(?:\/|$)/

export function isRestrictedDoctorApiPath(path: string): boolean {
  return RESTRICTED_DOCTOR_API.test(path.split('?')[0])
}

/** Abiy reception has no orthodontics, CRM or communications. */
export function isAbiyReception(
  role: string | undefined,
  clinicName: string | null | undefined
): boolean {
  return role === 'RECEPTIONIST' && usesAbiyWorkflow(clinicName)
}

const ABIY_RECEPTION_SEGMENTS: ReadonlySet<string> = new Set([
  'dashboard',
  'treatment-queue',
  'patients',
  'appointments',
  'imaging',
  'forms',
  'billing',
  'notifications',
  'search',
])

const ABIY_RECEPTION_API =
  /^\/api\/(?:braces|crm|communications|loyalty|referrals|memberships)(?:\/|$)|^\/api\/patients\/[^/]+\/braces(?:\/|$)/

export function isAbiyReceptionApiPath(path: string): boolean {
  return ABIY_RECEPTION_API.test(path.split('?')[0])
}

/** Abiy does not use CRM, communications, sterilization or devices, so its admins do not see them. */
export function isAbiyAdmin(
  role: string | undefined,
  clinicName: string | null | undefined
): boolean {
  return role === 'ADMIN' && isAbiyClinicName(clinicName)
}

const ABIY_ADMIN_HIDDEN_SEGMENTS: ReadonlySet<string> = new Set([
  'communications',
  'crm',
  'sterilization',
  'devices',
])

/** `loyalty`, `referrals` and `memberships` are the CRM screens' APIs. */
const ABIY_ADMIN_API =
  /^\/api\/(?:communications|crm|loyalty|referrals|memberships|sterilization|devices)(?:\/|$)/

export function isAbiyAdminApiPath(path: string): boolean {
  return ABIY_ADMIN_API.test(path.split('?')[0])
}

/** Areas removed from an account that otherwise keeps its full menu. */
export function isHiddenSegment(
  role: string | undefined,
  clinicName: string | null | undefined,
  segment: string
): boolean {
  return isAbiyAdmin(role, clinicName) && ABIY_ADMIN_HIDDEN_SEGMENTS.has(segment)
}

/** The only areas this account may open, or null when its role's usual menu applies. */
export function restrictedSegments(
  role: string | undefined,
  clinicName: string | null | undefined
): ReadonlySet<string> | null {
  if (isRestrictedReception(role, clinicName)) return RESTRICTED_RECEPTION_SEGMENTS
  if (isRestrictedDoctor(role, clinicName)) return RESTRICTED_DOCTOR_SEGMENTS
  if (isAbiyReception(role, clinicName)) return ABIY_RECEPTION_SEGMENTS
  return null
}

/** Melody admins delete patients and invoices for good; no other Melody role may delete them. */
export function canPermanentlyDelete(
  role: string | undefined,
  clinicName: string | null | undefined
): boolean {
  return role === 'ADMIN' && isMelodyClinicName(clinicName)
}

export function isBerhanuReception(role?: string | null, clinicName?: string | null): boolean {
  return role === 'RECEPTIONIST' && /berhanu\s+belta/i.test(clinicName || '')
}

export function isBerhanuBillingPage(path: string): boolean {
  return (
    /^\/(?:billing|finance|reports|expenses)(?:\/|$)/.test(path) ||
    /^\/settings\/billing(?:\/|$)/.test(path)
  )
}

export function isBerhanuInvoicePage(path: string): boolean {
  return /^\/billing\/invoices(?:\/[^/]+(?:\/edit)?)?\/?$/.test(path)
}

export function isBerhanuRestrictedBillingApi(path: string): boolean {
  if (/^\/api\/billing\/unbilled-treatments\/?$/.test(path)) return false
  return /^\/api\/(?:billing|payments|payment-plans|insurance[^/]*|reports|finance|expenses|ai|settings\/(?:billing|backup))(?:\/|$)/.test(
    path
  )
}
