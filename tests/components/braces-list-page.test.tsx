import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import BracesPage from '@/app/(dashboard)/braces/page'

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () =>
        url.startsWith('/api/braces')
          ? {
              cases: [
                {
                  id: 'c1',
                  patientId: 'p1',
                  bracesType: 'CERAMIC',
                  severity: null,
                  planStatus: 'DRAFT',
                  estimatedMonths: null,
                  removalDate: null,
                  patient: { patientId: 'P-1', firstName: 'Sara', lastName: 'K', phone: '091' },
                  visits: [],
                },
              ],
            }
          : {
              patients: [
                { id: 'p1', patientId: 'P-1', firstName: 'Sara', lastName: 'K', phone: '091' },
                { id: 'p2', patientId: 'P-2', firstName: 'Abel', lastName: 'T', phone: '092' },
              ],
            },
    }))
  )
})
afterEach(() => vi.unstubAllGlobals())

it('lists every patient before any search and gives each braces case a View button', async () => {
  render(<BracesPage />)
  expect(await screen.findByText('Abel T')).toBeInTheDocument()
  const view = await screen.findByLabelText('View braces details for Sara K')
  expect(view).toHaveAttribute('href', '/patients/p1/braces')
})
