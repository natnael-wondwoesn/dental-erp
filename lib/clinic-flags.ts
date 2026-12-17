/** btFana-only features are enabled by clinic name so every other clinic is unaffected. */
export function isBtfanaClinicName(name: string | null | undefined): boolean {
  return /btfana/i.test(name ?? '')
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
