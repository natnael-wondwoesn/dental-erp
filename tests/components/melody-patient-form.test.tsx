import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import EditPatientPage from '@/app/(dashboard)/patients/[id]/edit/page'
import NewPatientPage from '@/app/(dashboard)/patients/new/page'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useParams: () => ({ id: 'p1' }),
}))

function clinicNamed(name: string) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input)
    const body = url.includes('/api/tenant-branding')
      ? { name }
      : url.includes('/api/patients/')
        ? { firstName: 'Abel', lastName: 'Tesfaye', phone: '0911234567' }
        : {}
    return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response)
  })
}

// jsdom has neither observer; Next's links and Radix controls use them.
class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('patient forms by clinic', () => {
  beforeAll(() => {
    global.IntersectionObserver = StubObserver as unknown as typeof IntersectionObserver
    global.ResizeObserver = StubObserver as unknown as typeof ResizeObserver
  })
  beforeEach(() => vi.restoreAllMocks())
  afterEach(() => vi.restoreAllMocks())

  it('Melody registers age and gender but not birth date or blood group', async () => {
    clinicNamed('Melody Special Dental Clinic')
    render(<NewPatientPage />)
    expect(await screen.findByLabelText(/^Age/)).toBeInTheDocument()
    expect(screen.getByText(/^Gender/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Date of Birth')).not.toBeInTheDocument()
    expect(screen.queryByText('Blood Group')).not.toBeInTheDocument()
  })

  it('other clinics keep birth date and blood group', async () => {
    clinicNamed('Dr Berhanu Belta Dental Clinic')
    render(<NewPatientPage />)
    expect(await screen.findByLabelText('Date of Birth')).toBeInTheDocument()
    expect(screen.getByText('Additional Details')).toBeInTheDocument()
    expect(screen.getByText('Blood Group')).toBeInTheDocument()
  })

  it('Melody edit form leaves them out too, and others keep them', async () => {
    clinicNamed('Melody Special Dental Clinic')
    const melody = render(<EditPatientPage />)
    expect(await screen.findByLabelText(/^Age/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Date of Birth')).not.toBeInTheDocument()
    expect(screen.queryByText('Blood Group')).not.toBeInTheDocument()
    melody.unmount()

    clinicNamed('Dr Berhanu Belta Dental Clinic')
    render(<EditPatientPage />)
    await waitFor(() => expect(screen.getByLabelText('Date of Birth')).toBeInTheDocument())
    expect(screen.getByText('Blood Group')).toBeInTheDocument()
  })

  const hidden = [
    'Alternate Phone',
    'Email',
    'City',
    'Region',
    'Postal Code',
    'Emergency Contact',
    'Additional Details',
    'National ID',
    'Aadhar Number',
    'Occupation',
    'Date of Birth',
    'Blood Group',
  ]

  it('Melody registers with phone and address only, and no emergency contact', async () => {
    clinicNamed('Melody Special Dental Clinic')
    render(<NewPatientPage />)
    expect(await screen.findByLabelText('Phone *')).toBeInTheDocument()
    expect(screen.getByLabelText('Address')).toBeInTheDocument()
    for (const label of hidden) expect(screen.queryByText(label)).not.toBeInTheDocument()
  })

  it('Melody edit form drops the same contact fields and the emergency card', async () => {
    clinicNamed('Melody Special Dental Clinic')
    render(<EditPatientPage />)
    expect(await screen.findByLabelText('Phone *')).toBeInTheDocument()
    expect(screen.getByLabelText('Address')).toBeInTheDocument()
    for (const label of [...hidden, 'State', 'Pincode'])
      expect(screen.queryByText(label)).not.toBeInTheDocument()
  })

  it('Abiy registers name, age, phone and address with sub-city and woreda only', async () => {
    clinicNamed('D/R Abiy Special Dental Clinic')
    render(<NewPatientPage />)
    // the choice between the two kinds of patient comes before the form
    ;(await screen.findByRole('button', { name: /Brace Patient/ })).click()
    for (const label of ['First Name *', 'Last Name *', 'Age *', 'Phone *', 'Address *'])
      expect(await screen.findByLabelText(label)).toBeRequired()
    expect(screen.getByLabelText('Sub-city')).toBeInTheDocument()
    expect(screen.getByLabelText('Woreda')).toBeInTheDocument()
    expect(screen.getByLabelText('Gender *')).toBeInTheDocument()
    for (const label of hidden) expect(screen.queryByText(label)).not.toBeInTheDocument()
  })

  it('only Abiy gets sub-city and woreda', async () => {
    clinicNamed('Dr Berhanu Belta Dental Clinic')
    render(<NewPatientPage />)
    expect(await screen.findByLabelText('Date of Birth')).toBeInTheDocument()
    expect(screen.queryByLabelText('Sub-city')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Woreda')).not.toBeInTheDocument()
  })
})
