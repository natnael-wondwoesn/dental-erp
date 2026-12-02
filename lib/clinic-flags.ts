/** btFana-only features are enabled by clinic name so every other clinic is unaffected. */
export function isBtfanaClinicName(name: string | null | undefined): boolean {
  return /btfana/i.test(name ?? '')
}

/** Golden-only features (follow-up notes, orthodontic examination card), by clinic name. */
export function isGoldenClinicName(name: string | null | undefined): boolean {
  return /golden/i.test(name ?? '')
}
