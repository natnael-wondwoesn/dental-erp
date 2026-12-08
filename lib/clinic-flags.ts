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

/** Good News reception may open the prescription pages (and /forms, which the role already has). */
export function isGoodNewsReceptionPath(
  role: string | undefined,
  clinicName: string | null | undefined,
  path: string
): boolean {
  return (
    role === 'RECEPTIONIST' &&
    isGoodNewsClinicName(clinicName) &&
    (path === '/prescriptions' || path.startsWith('/prescriptions/'))
  )
}

/** Melody-only printable forms (medical certificate, prescription paper), by clinic name. */
export function isMelodyClinicName(name: string | null | undefined): boolean {
  return /melody/i.test(name ?? '')
}
