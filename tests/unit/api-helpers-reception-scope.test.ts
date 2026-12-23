import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ path: '', clinicName: 'Dr Addis Speciality Clinic' }))

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-sunny-smile-request-path': state.path }),
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock('@/lib/auth', () => ({
  auth: async () => ({
    user: { id: 'u1', role: 'RECEPTIONIST', hospitalId: 'h1', email: 'r@addis.clinic' },
  }),
}))
vi.mock('@/lib/licensing/api-gate', () => ({ evaluateApiLicenseGate: async () => null }))
vi.mock('@/lib/prisma', () => ({
  prisma: { hospital: { findUnique: async () => ({ name: state.clinicName }) } },
}))

import { requireAuthAndRole } from '@/lib/api-helpers'

describe('requireAuthAndRole for a Dr Addis receptionist', () => {
  beforeEach(() => {
    state.path = ''
    state.clinicName = 'Dr Addis Speciality Clinic'
  })

  it('refuses the API of a module she has no screen for', async () => {
    state.path = '/api/crm/leads'
    const result = await requireAuthAndRole(['ADMIN', 'RECEPTIONIST'])
    expect(result.error?.status).toBe(403)
    expect(result.user).toBeNull()
  })

  it('still serves the modules she was given', async () => {
    for (const path of ['/api/patients', '/api/appointments', '/api/invoices/1/payments']) {
      state.path = path
      const result = await requireAuthAndRole(['ADMIN', 'RECEPTIONIST'])
      expect(result.error).toBeNull()
    }
  })

  it('does not limit a receptionist at another clinic', async () => {
    state.path = '/api/crm/leads'
    state.clinicName = 'Dr Berhanu Belta Dental Clinic'
    const result = await requireAuthAndRole(['ADMIN', 'RECEPTIONIST'])
    expect(result.error).toBeNull()
  })
})
