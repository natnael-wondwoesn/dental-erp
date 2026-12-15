import { render, screen, waitFor } from '@testing-library/react'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import NewAppointmentPage from '@/app/(dashboard)/appointments/new/page'
import BillingPage from '@/app/(dashboard)/billing/page'
import { LanguageProvider } from '@/lib/i18n'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

// The dashboard strip on the billing page loads its own data and is not under test here.
vi.mock('@/components/dashboard/erp-overview', () => ({ ErpModuleOverview: () => null }))

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const zero = { amount: 0, count: 0 }
const billingReport = {
  summary: {
    totalBilled: 0,
    totalDiscounts: 0,
    invoiceCount: 0,
    totalCollected: 0,
    paymentCount: 0,
    totalOutstanding: 0,
    outstandingInvoices: 0,
    insuranceClaimed: 0,
    insuranceSettled: 0,
    insuranceClaimCount: 0,
  },
  breakdowns: { byPaymentMethod: [], byInvoiceStatus: [] },
  aging: { current: zero, days1_30: zero, days31_60: zero, days61_90: zero, over90: zero },
  totals: { totalOutstanding: 0, invoiceCount: 0 },
}

/** Answers the endpoints these two pages load with empty but well-shaped data. */
function clinicNamed(name: string) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input)
    const body = url.includes('/api/tenant-branding')
      ? { name }
      : url.includes('/api/billing/reports')
        ? billingReport
        : url.includes('/api/patients')
          ? { patients: [] }
          : url.includes('/api/staff/doctors')
            ? { doctors: [] }
            : {}
    return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response)
  })
}

const ui = (node: React.ReactNode) => <LanguageProvider>{node}</LanguageProvider>

describe('Melody screens', () => {
  beforeAll(() => {
    global.IntersectionObserver = StubObserver as unknown as typeof IntersectionObserver
    global.ResizeObserver = StubObserver as unknown as typeof ResizeObserver
  })
  afterAll(() => vi.restoreAllMocks())
  beforeEach(() => vi.restoreAllMocks())

  it('billing quick actions drop insurance for Melody only', async () => {
    clinicNamed('Melody Special Dental Clinic')
    const melody = render(ui(<BillingPage />))
    expect(await screen.findByRole('link', { name: /receipts/i })).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Insurance Providers' })).not.toBeInTheDocument()
    )
    expect(screen.queryByRole('link', { name: 'Pre-Authorizations' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Insurance Claims' })).not.toBeInTheDocument()
    melody.unmount()

    clinicNamed('D/R Abiy Special Dental Clinic')
    render(ui(<BillingPage />))
    expect(await screen.findByRole('link', { name: 'Insurance Providers' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pre-Authorizations' })).toBeInTheDocument()
  })

  it('appointment form drops priority, chair and chief complaint for Melody only', async () => {
    clinicNamed('Melody Special Dental Clinic')
    const melody = render(ui(<NewAppointmentPage />))
    expect(await screen.findByText('Appointment Type')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Priority')).not.toBeInTheDocument())
    expect(screen.queryByText('Chair Number')).not.toBeInTheDocument()
    expect(screen.queryByText('Chief Complaint')).not.toBeInTheDocument()
    expect(screen.getByText('Notes')).toBeInTheDocument()
    melody.unmount()

    clinicNamed('D/R Abiy Special Dental Clinic')
    render(ui(<NewAppointmentPage />))
    expect(await screen.findByText('Priority')).toBeInTheDocument()
    expect(screen.getByText('Chair Number')).toBeInTheDocument()
    expect(screen.getByText('Chief Complaint')).toBeInTheDocument()
  })
})
