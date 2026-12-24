'use client'

import { useEffect, useState } from 'react'
import { getCurrentUser } from '@/lib/api-client'
import { canPermanentlyDelete } from '@/lib/clinic-flags'

/** Whether the signed-in account may delete patients and invoices for good. */
export function useCanPermanentlyDelete() {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((user) => {
        if (active) setAllowed(canPermanentlyDelete(user?.roles[0], user?.clinicName))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  return allowed
}
