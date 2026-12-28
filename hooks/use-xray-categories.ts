'use client'

import { useClinicMatch } from '@/hooks/use-clinic-match'
import { XRAY_CATEGORIES } from '@/lib/braces/schema'
import { isAbiyClinicName } from '@/lib/clinic-flags'

/** Abiy takes periapical (IOPA), OPG and CBCT images only. */
const ABIY_XRAYS = XRAY_CATEGORIES.filter((c) => ['PERIAPICAL', 'OPG', 'CBCT'].includes(c))

/** The radiograph types this clinic may choose when adding or re-labelling an image. */
export function useXrayCategories(): readonly (typeof XRAY_CATEGORIES)[number][] {
  return useClinicMatch(isAbiyClinicName) ? ABIY_XRAYS : XRAY_CATEGORIES
}
