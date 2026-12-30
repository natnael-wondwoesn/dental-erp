import { describe, expect, it } from 'vitest'
import { getNavigationForRole, isPathAllowedForRole } from '@/config/nav'
import { usesSimpleAssessment } from '@/lib/clinic-flags'

const MEGENAGNA = 'Megenagna Speciality Dental Clinic P.L.C.'
const hrefs = (role: string, clinic: string) =>
  getNavigationForRole(role, false, false, undefined, clinic).flatMap((section) =>
    section.items.map((item) => item.href)
  )

describe('simple assessment clinics', () => {
  it('covers btFana and Megenagna only', () => {
    expect(usesSimpleAssessment(MEGENAGNA)).toBe(true)
    // The name exactly as the live clinic record spells it.
    expect(usesSimpleAssessment('Megnagna speciality dental clinic')).toBe(true)
    expect(usesSimpleAssessment('btFana Speciality Dental Clinic')).toBe(true)
    expect(usesSimpleAssessment('D/R Abiy Special Dental Clinic')).toBe(false)
  })

  it.each(['ADMIN', 'DOCTOR'])('removes Assessment & Treatment for Megenagna %s', (role) => {
    expect(hrefs(role, MEGENAGNA)).not.toContain('/treatments')
    expect(isPathAllowedForRole(role, '/treatments/new', MEGENAGNA)).toBe(false)
    expect(isPathAllowedForRole(role, '/prescriptions', MEGENAGNA)).toBe(true)
    expect(isPathAllowedForRole(role, '/patients/abc', MEGENAGNA)).toBe(true)
  })

  it('leaves other clinics alone', () => {
    expect(hrefs('DOCTOR', 'Some Dental Clinic')).toContain('/treatments')
    expect(isPathAllowedForRole('DOCTOR', '/treatments', 'Some Dental Clinic')).toBe(true)
  })
})
