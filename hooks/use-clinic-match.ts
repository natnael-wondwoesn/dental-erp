'use client'

import { useEffect, useState } from 'react'

/** null while loading, then whether the clinic's name satisfies `matches` (a stable function). */
export function useClinicMatch(matches: (name: string | null | undefined) => boolean) {
  const [value, setValue] = useState<boolean | null>(null)
  useEffect(() => {
    let active = true
    fetch('/api/tenant-branding', { cache: 'no-store' })
      .then((r) => r.json())
      .then((p) => active && setValue(matches(p?.name)))
      .catch(() => active && setValue(false))
    return () => {
      active = false
    }
  }, [matches])
  return value
}
