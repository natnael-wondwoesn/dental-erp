import { describe, expect, it } from 'vitest'
import { isBerhanuReception, isBerhanuRestrictedBillingApi } from '@/lib/clinic-flags'
import { isPathAllowedForRole } from '@/config/nav'

describe('Berhanu reception billing', () => {
  it('limits only Berhanu reception accounts', () => {
    expect(isBerhanuReception('RECEPTIONIST', 'Dr Berhanu Belta Dental Clinic')).toBe(true)
    expect(isBerhanuReception('ADMIN', 'Dr Berhanu Belta Dental Clinic')).toBe(false)
    expect(isBerhanuReception('RECEPTIONIST', 'Golden Dental Clinic')).toBe(false)
  })

  it('keeps invoice workflows open and blocks broader billing access', () => {
    const allowed = (path: string) =>
      isPathAllowedForRole('RECEPTIONIST', path, 'Dr Berhanu Belta Dental Clinic')

    expect(allowed('/billing/invoices/new')).toBe(true)
    expect(allowed('/billing/invoices/invoice-id/edit')).toBe(true)
    expect(allowed('/billing')).toBe(false)
    expect(allowed('/expenses')).toBe(false)
    expect(allowed('/billing/reports')).toBe(false)
    expect(allowed('/billing/payments')).toBe(false)
    expect(isBerhanuRestrictedBillingApi('/api/billing/patient-outstanding')).toBe(true)
    for (const path of ['/api/reports', '/api/finance', '/api/expenses', '/api/payments'])
      expect(isBerhanuRestrictedBillingApi(path)).toBe(true)
    expect(isBerhanuRestrictedBillingApi('/api/invoices')).toBe(false)
    expect(isBerhanuRestrictedBillingApi('/api/billing/unbilled-treatments')).toBe(false)
  })
})
