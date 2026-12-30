import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findUnique, findMany } = vi.hoisted(() => ({ findUnique: vi.fn(), findMany: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma: { hospital: { findUnique }, patient: { findMany } } }))

import { abiyPatientType } from '@/lib/clinic-flags'
import { nextCardNumber } from '@/lib/patient-card-number'

describe('nextCardNumber', () => {
  const today = new Date('2026-12-28T09:00:00Z')

  beforeEach(() => {
    findUnique.mockResolvedValue({ name: 'D/R Abiy Special Dental Clinic' })
    findMany.mockResolvedValue([])
  })

  it('starts after the paper register, in the Ethiopian year', async () => {
    expect(await nextCardNumber('h', { now: today })).toBe('02/7471/19')
  })

  it('follows the highest number, not the latest text order', async () => {
    findMany.mockResolvedValue([{ patientId: '02/9999/19' }, { patientId: '02/10000/19' }])
    expect(await nextCardNumber('h', { now: today })).toBe('02/10001/19')
  })

  it('numbers brace patients on their own, from 1002', async () => {
    const brace = { brace: true, now: today }
    findMany.mockResolvedValue([{ patientId: '02/7472/19' }])
    expect(await nextCardNumber('h', brace)).toBe('02/1002/19')
    findMany.mockResolvedValue([{ patientId: '02/7472/19' }, { patientId: '02/1002/19' }])
    expect(await nextCardNumber('h', brace)).toBe('02/1003/19')
    // and a brace number does not move the standard run
    expect(await nextCardNumber('h', { now: today })).toBe('02/7473/19')
  })

  it('leaves other clinics alone', async () => {
    findUnique.mockResolvedValue({ name: 'Dr Berhanu Belta' })
    expect(await nextCardNumber('h', { now: today })).toBeNull()
  })
})

describe('abiyPatientType', () => {
  it('reads the type from the card run', () => {
    expect(abiyPatientType('02/1002/19')).toBe('Brace')
    expect(abiyPatientType('02/7471/19')).toBe('Standard')
    expect(abiyPatientType('PAT-000001')).toBe('Standard')
  })
})
