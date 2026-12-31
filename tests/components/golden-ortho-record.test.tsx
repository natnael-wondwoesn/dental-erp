import { render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { GoldenTreatmentRecords } from '@/components/patients/golden-treatment-records'

it('lists examination cards under Orthodontics and opens the patient orthodontic record', async () => {
  const fetchMock = vi.fn(async (_url: string) => ({
    ok: true,
    json: async () => ({
      records: [
        {
          id: 'p1',
          patientId: 'PAT1',
          name: 'A B',
          phone: '0900',
          sessions: 2,
          lastVisit: '2026-12-30T08:00:00.000Z',
        },
        { id: 'p2', patientId: 'PAT2', name: 'C D', phone: '0911', sessions: 0, lastVisit: '' },
      ],
    }),
  }))
  vi.stubGlobal('fetch', fetchMock)
  render(<GoldenTreatmentRecords orthodontic />)
  await waitFor(() => expect(screen.getByText('A B')).toBeInTheDocument())
  expect(fetchMock.mock.calls[0][0]).toContain('cards=1')
  expect(screen.getByText(/2 card\(s\)/)).toBeInTheDocument()
  expect(screen.getByText('No card yet')).toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: 'Open record' })[0]).toHaveAttribute(
    'href',
    '/patients/p1/braces'
  )
})
