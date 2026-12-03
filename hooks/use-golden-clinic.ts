'use client'

import { isGoldenClinicName } from '@/lib/clinic-flags'
import { useClinicMatch } from '@/hooks/use-clinic-match'

/** null while loading, then true only for Golden. Other clinics keep their normal UI. */
export function useGoldenClinic(): boolean | null {
  return useClinicMatch(isGoldenClinicName)
}
