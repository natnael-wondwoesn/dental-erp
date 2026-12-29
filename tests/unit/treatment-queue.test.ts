import { beforeEach, describe, expect, it, vi } from 'vitest'

const { auth, db } = vi.hoisted(() => ({
  auth: vi.fn(),
  db: {
    hospital: { findUnique: vi.fn() },
    staff: { findFirst: vi.fn() },
    treatment: { findMany: vi.fn(), update: vi.fn() },
  },
}))
vi.mock('@/lib/api-helpers', () => ({ requireAuthAndRole: auth }))
vi.mock('@/lib/prisma', () => ({ prisma: db }))

import { GET, PATCH, POST } from '@/app/api/treatment-queue/route'

const as = (role: string) =>
  auth.mockResolvedValue({ error: null, hospitalId: 'h', session: { user: { id: 'u', role } } })
const send = (method: string, body: unknown) =>
  new Request('http://localhost/api/treatment-queue', {
    method,
    body: JSON.stringify(body),
  }) as never

describe('treatment queue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.hospital.findUnique.mockResolvedValue({ name: 'D/R Abiy Special Dental Clinic' })
    db.staff.findFirst.mockResolvedValue({ id: 'iman' })
    db.treatment.findMany.mockResolvedValue([])
  })

  it('shows a doctor only their own patients, and the others every doctor', async () => {
    as('DOCTOR')
    await GET()
    expect(db.treatment.findMany.mock.calls[0][0].where.doctorId).toBe('iman')
    as('RECEPTIONIST')
    await GET()
    expect(db.treatment.findMany.mock.calls[1][0].where.doctorId).toBeUndefined()
  })

  it('does not let a doctor assign, remove or move a colleague’s patient', async () => {
    as('DOCTOR')
    expect((await POST(send('POST', {}))).status).toBe(403)
    expect((await PATCH(send('PATCH', { ids: ['t'], action: 'cancel' }))).status).toBe(403)
    expect((await PATCH(send('PATCH', { ids: ['t'], action: 'done' }))).status).toBe(409)
    expect(db.treatment.findMany.mock.calls[0][0].where.doctorId).toBe('iman')
    expect(db.treatment.update).not.toHaveBeenCalled()
  })

  it('does not exist for other clinics', async () => {
    as('ADMIN')
    db.hospital.findUnique.mockResolvedValue({ name: 'Dr Berhanu Belta Dental Clinic' })
    expect((await GET()).status).toBe(404)
  })
})
