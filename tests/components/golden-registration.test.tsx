import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import NewPatientPage from '@/app/(dashboard)/patients/new/page'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ name: 'Golden Speciality Dental Clinic' }),
    }))
  )
})

it('asks Golden for name, age, gender, phone and address only', async () => {
  render(<NewPatientPage />)
  await waitFor(() => expect(screen.getByLabelText('First Name *')).toBeInTheDocument())
  for (const label of ['Last Name *', 'Age *', 'Gender *', 'Phone *', 'Address']) {
    expect(screen.getByLabelText(label)).toBeInTheDocument()
  }
  for (const gone of [
    'Date of Birth',
    'Blood Group',
    'Alternate Phone',
    'Email',
    'City',
    'Region',
    'Postal Code',
    'National ID',
    'Contact Name',
  ]) {
    expect(screen.queryByText(gone)).toBeNull()
  }
})
