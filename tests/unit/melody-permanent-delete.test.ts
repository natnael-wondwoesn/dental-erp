import { describe, expect, it } from 'vitest'
import { canPermanentlyDelete } from '@/lib/clinic-flags'

describe('permanent delete permission', () => {
  it('belongs to the Melody admin only', () => {
    expect(canPermanentlyDelete('ADMIN', 'Melody Special Dental Clinic')).toBe(true)
    for (const role of ['RECEPTIONIST', 'DOCTOR', 'ACCOUNTANT', undefined]) {
      expect(canPermanentlyDelete(role, 'Melody Special Dental Clinic')).toBe(false)
    }
  })

  it('does not change other clinics', () => {
    expect(canPermanentlyDelete('ADMIN', 'D/R Abiy Dental Clinic')).toBe(false)
    expect(canPermanentlyDelete('ADMIN', null)).toBe(false)
  })
})
