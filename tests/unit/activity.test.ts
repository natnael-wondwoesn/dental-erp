import { beforeEach, describe, expect, it, vi } from 'vitest'

const { signedIn } = vi.hoisted(() => ({ signedIn: vi.fn() }))
vi.mock('@/lib/api-helpers', () => ({ getAuthenticatedHospital: signedIn }))

import { recordActivity } from '@/lib/activity'

const create = vi.fn()
const db = (clinic: string) =>
  ({
    hospital: { findUnique: vi.fn().mockResolvedValue({ name: clinic }) },
    patient: { findUnique: vi.fn().mockResolvedValue({ firstName: 'Kas', lastName: 'Hailu' }) },
    auditLog: { create },
  }) as never

describe('who did what', () => {
  beforeEach(() => {
    create.mockReset()
    signedIn.mockResolvedValue({ user: { id: 'u1', hospitalId: 'abiy' } })
  })

  it('names the account, the action and the patient', async () => {
    await recordActivity(db('D/R Abiy Special Dental Clinic'), 'Appointment', 'create', {
      id: 'a1',
      patientId: 'p1',
    })
    expect(create.mock.calls[0][0].data).toMatchObject({
      userId: 'u1',
      action: 'ACTIVITY_ADDED',
      entityType: 'Appointment',
      newValues: 'Kas Hailu',
    })
  })

  it('ignores reading, unlisted records, signed-out changes and other clinics', async () => {
    const abiy = db('D/R Abiy Special Dental Clinic')
    await recordActivity(abiy, 'Patient', 'findMany', [])
    await recordActivity(abiy, 'Session', 'create', {})
    signedIn.mockResolvedValue({ user: { id: 'u2', hospitalId: 'other' } })
    await recordActivity(db('Dr Berhanu Belta Dental Clinic'), 'Patient', 'create', {})
    signedIn.mockResolvedValue({ user: null })
    await recordActivity(abiy, 'Patient', 'create', {})
    expect(create).not.toHaveBeenCalled()
  })
})
