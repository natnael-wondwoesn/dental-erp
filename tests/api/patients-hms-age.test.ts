// @ts-nocheck
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/prisma', () => ({
  prisma: {
    patient: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), count: vi.fn() },
    hospital: { findUnique: vi.fn() },
  },
}))
vi.mock('@/lib/api-helpers', () => ({
  requireAuthAndRole: vi.fn(),
  checkPatientLimit: vi.fn(),
}))
vi.mock('@/lib/saas/server', () => ({ hospitalHasModule: vi.fn() }))

import { POST } from '@/app/api/patients/route'
import { requireAuthAndRole, checkPatientLimit } from '@/lib/api-helpers'
import { hospitalHasModule } from '@/lib/saas/server'
import { prisma } from '@/lib/prisma'

const post = (body: object) =>
  POST(
    new NextRequest('http://localhost:3000/api/patients', {
      method: 'POST',
      body: JSON.stringify({ firstName: 'A', lastName: 'B', phone: '0911000000', ...body }),
    })
  )

describe('patient registration: age and sex are mandatory for clinics with the HMS module', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(requireAuthAndRole).mockResolvedValue({
      error: null,
      hospitalId: 'h1',
      session: { user: { id: 'u1' } },
    })
    vi.mocked(checkPatientLimit).mockResolvedValue({ allowed: true, current: 1, max: 100 })
    vi.mocked(prisma.patient.findFirst).mockResolvedValue(null)
    vi.mocked(prisma.patient.create).mockResolvedValue({ id: 'p1' })
  })

  it('refuses a registration with no age', async () => {
    vi.mocked(hospitalHasModule).mockResolvedValue(true)
    const res = await post({})
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/age/i)
    expect(prisma.patient.create).not.toHaveBeenCalled()
  })

  it('refuses a registration with no Male/Female sex', async () => {
    vi.mocked(hospitalHasModule).mockResolvedValue(true)
    expect((await post({ age: 30 })).status).toBe(400)
    expect((await post({ age: 30, gender: 'OTHER' })).status).toBe(400)
    expect(prisma.patient.create).not.toHaveBeenCalled()
  })

  it('refuses an age that is not a whole number from 0 to 150', async () => {
    vi.mocked(hospitalHasModule).mockResolvedValue(true)
    expect((await post({ age: 200, gender: 'MALE' })).status).toBe(400)
    expect((await post({ age: '3.5', gender: 'MALE' })).status).toBe(400)
  })

  it('saves the age', async () => {
    vi.mocked(hospitalHasModule).mockResolvedValue(true)
    expect((await post({ age: '34', gender: 'FEMALE' })).status).toBe(201)
    expect(prisma.patient.create.mock.calls[0][0].data.age).toBe(34)
  })

  it('leaves every other clinic unchanged: age stays optional', async () => {
    vi.mocked(hospitalHasModule).mockResolvedValue(false)
    expect((await post({})).status).toBe(201)
  })
})
