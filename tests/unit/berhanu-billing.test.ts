import { describe, expect, it } from 'vitest'
import { currentBerhanuInvoiceDay } from '@/lib/berhanu-invoices'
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
    expect(allowed('/billing/reports')).toBe(false)
    expect(allowed('/billing/payments')).toBe(false)
    expect(isBerhanuRestrictedBillingApi('/api/billing/patient-outstanding')).toBe(true)
    expect(isBerhanuRestrictedBillingApi('/api/billing/unbilled-treatments')).toBe(false)
  })

  it('switches the invoice window at midnight in Addis Ababa', () => {
    const before = currentBerhanuInvoiceDay(true, new Date('2027-01-01T20:59:59Z'))
    const after = currentBerhanuInvoiceDay(true, new Date('2027-01-01T21:00:00Z'))

    expect(before?.lt).toEqual(new Date('2027-01-01T21:00:00Z'))
    expect(after?.gte).toEqual(before?.lt)
    expect(after?.lt).toEqual(new Date('2027-01-02T21:00:00Z'))
    expect(currentBerhanuInvoiceDay(false)).toBeUndefined()
  })
})
