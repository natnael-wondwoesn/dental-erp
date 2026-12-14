import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ staff: { findMany: vi.fn() } }))
vi.mock('@/lib/prisma', () => ({ prisma: db, default: db }))

const { resolveBookingDoctor } = await import('@/lib/public-booking-doctor')
const doctor = { id: 'd1', firstName: 'Selam', lastName: 'Abebe' }

describe('resolveBookingDoctor', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uses the only bookable doctor when none is named', async () => {
    db.staff.findMany.mockResolvedValue([doctor])
    expect(await resolveBookingDoctor('h1')).toEqual(doctor)
    expect(db.staff.findMany.mock.calls[0][0].where).not.toHaveProperty('id')
  })

  it('needs a named doctor when there are several', async () => {
    db.staff.findMany.mockResolvedValue([doctor, { ...doctor, id: 'd2' }])
    expect(await resolveBookingDoctor('h1')).toBeNull()
    db.staff.findMany.mockResolvedValue([{ ...doctor, id: 'd2' }])
    expect(await resolveBookingDoctor('h1', 'd2')).toMatchObject({ id: 'd2' })
    expect(db.staff.findMany.mock.calls[1][0].where.id).toBe('d2')
  })

  it('finds nobody when no doctor is bookable', async () => {
    db.staff.findMany.mockResolvedValue([])
    expect(await resolveBookingDoctor('h1')).toBeNull()
  })
})
