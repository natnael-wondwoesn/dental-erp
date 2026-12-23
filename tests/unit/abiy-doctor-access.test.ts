import { describe, expect, it } from 'vitest'
import { getNavigationForRole, isPathAllowedForRole } from '@/config/nav'
import { isAbiyReceptionApiPath, isRestrictedDoctorApiPath } from '@/lib/clinic-flags'

const ABIY = 'D/R Abiy Special Dental Clinic'
const menu = (role: string, clinic: string) =>
  getNavigationForRole(role, false, false, undefined, clinic).flatMap((section) =>
    section.items.flatMap((item) => [item.href, ...(item.subItems ?? []).map((sub) => sub.href)])
  )

describe('Abiy doctor access', () => {
  it('shows only patients, assessment and treatment, orthodontics and forms', () => {
    expect([...new Set(menu('DOCTOR', ABIY))].sort()).toEqual([
      '/braces',
      '/doctor/dashboard',
      '/forms',
      '/forms/medical-certificates',
      '/patients',
      '/treatments',
    ])
    expect(isPathAllowedForRole('DOCTOR', '/billing', ABIY)).toBe(false)
    expect(isPathAllowedForRole('DOCTOR', '/patients/x/assessment/new', ABIY)).toBe(true)
  })

  it('leaves admins and other clinics unchanged', () => {
    expect(menu('ADMIN', ABIY)).toContain('/billing')
    expect(menu('DOCTOR', 'Melody Special Dental Clinic')).toContain('/prescriptions')
  })

  it('closes other modules and keeps what the allowed screens call', () => {
    expect(isRestrictedDoctorApiPath('/api/invoices')).toBe(true)
    expect(isRestrictedDoctorApiPath('/api/treatments')).toBe(false)
    expect(isRestrictedDoctorApiPath('/api/patients/x/braces')).toBe(false)
  })
})

describe('Abiy reception access', () => {
  it('drops orthodontics, CRM and communications and keeps the desk work', () => {
    const items = menu('RECEPTIONIST', ABIY)
    for (const gone of ['/braces', '/crm', '/communications'])
      expect(items.some((href) => href.startsWith(gone))).toBe(false)
    for (const kept of ['/patients', '/appointments', '/forms', '/billing'])
      expect(items).toContain(kept)
    expect(isPathAllowedForRole('RECEPTIONIST', '/crm/loyalty', ABIY)).toBe(false)
    expect(isAbiyReceptionApiPath('/api/patients/x/braces')).toBe(true)
    expect(isAbiyReceptionApiPath('/api/appointments')).toBe(false)
    expect(menu('RECEPTIONIST', 'Melody Special Dental Clinic')).toContain('/crm')
  })
})
