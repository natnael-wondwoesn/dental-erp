import { render, screen } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import NewAppointmentPage from '@/app/(dashboard)/appointments/new/page'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

function clinicNamed(name: string) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const body = String(input).includes('/api/tenant-branding')
      ? { name }
      : { patients: [], doctors: [] }
    return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response)
  })
}

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('booking form by clinic', () => {
  beforeAll(() => {
    global.IntersectionObserver = StubObserver as unknown as typeof IntersectionObserver
    global.ResizeObserver = StubObserver as unknown as typeof ResizeObserver
  })
  beforeEach(() => vi.restoreAllMocks())

  const extras = ['Duration', 'Time Slot *', 'Priority', 'Chair Number', 'Chief Complaint']

  it('Abiy books without a time slot or the extra details', async () => {
    clinicNamed('D/R Abiy Special Dental Clinic')
    render(<NewAppointmentPage />)
    expect(await screen.findByText('Select doctor and date')).toBeInTheDocument()
    for (const label of extras) expect(screen.queryByText(label)).not.toBeInTheDocument()
    expect(screen.getByText('Appointment Type')).toBeInTheDocument()
  })

  it('other clinics keep them', async () => {
    clinicNamed('Dr Berhanu Belta Dental Clinic')
    render(<NewAppointmentPage />)
    for (const label of extras) expect(await screen.findByText(label)).toBeInTheDocument()
  })
})
