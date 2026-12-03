// @ts-nocheck
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import {
  ASSESSMENT_MAX_LENGTH,
  nextTreatmentNumber,
  parseAssessmentInput,
  treatmentNumberPrefix,
} from '@/lib/patient-assessment'

const mocks = vi.hoisted(() => ({
  prisma: {
    patient: { findFirst: vi.fn() },
    staff: { findFirst: vi.fn() },
    hospital: { findUnique: vi.fn() },
    procedure: { findFirst: vi.fn(), findMany: vi.fn() },
    patientAssessment: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
    hmsDisease: { count: vi.fn() },
    hmsDiagnosis: { createMany: vi.fn() },
    $transaction: undefined as any,
  },
  requireAuthAndRole: vi.fn(),
}))
mocks.prisma.$transaction = (fn: any) => fn(mocks.prisma)
vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }))
vi.mock('@/lib/api-helpers', () => ({ requireAuthAndRole: mocks.requireAuthAndRole }))

import { GET, POST } from '@/app/api/patients/[id]/assessments/route'
import { GET as listProcedures } from '@/app/api/patients/[id]/assessments/procedures/route'

const ctx = { params: Promise.resolve({ id: 'p1' }) }
const post = (body: unknown) =>
  POST(
    new NextRequest('https://clinic.test/api/patients/p1/assessments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
    ctx
  )
const signedIn = (staffId: string | null = 's1') =>
  mocks.requireAuthAndRole.mockResolvedValue({
    error: null,
    hospitalId: 'h1',
    session: { user: { id: 'u1', staffId } },
  })
const created = () => mocks.prisma.patientAssessment.create.mock.calls.at(-1)[0].data

describe('parseAssessmentInput', () => {
  it('trims and keeps empty boxes as null', () => {
    expect(parseAssessmentInput({ vitalSigns: '  BP 120/80 ', others: '' })).toEqual({
      ok: true,
      value: {
        vitalSigns: 'BP 120/80',
        others: null,
        procedure: null,
        procedureId: null,
        cost: null,
      },
    })
  })
  it('rejects when every field is empty', () => {
    expect(parseAssessmentInput({ vitalSigns: ' ', others: '', cost: '50' }).ok).toBe(false)
    expect(parseAssessmentInput(null).ok).toBe(false)
  })
  it('accepts a catalogue procedure or a typed one, with an optional cost', () => {
    expect(parseAssessmentInput({ procedureId: 'pr1' }).ok).toBe(true)
    expect(parseAssessmentInput({ procedure: ' Scaling ', cost: '1200.5' })).toEqual({
      ok: true,
      value: {
        vitalSigns: null,
        others: null,
        procedure: 'Scaling',
        procedureId: null,
        cost: 1200.5,
      },
    })
  })
  it('rejects negative, non-numeric or over-precise costs and overly long text', () => {
    for (const cost of ['-5', 'abc', '10.123', '1e3', '100000000']) {
      expect(parseAssessmentInput({ procedure: 'x', cost }).ok).toBe(false)
    }
    expect(parseAssessmentInput({ others: 'x'.repeat(ASSESSMENT_MAX_LENGTH + 1) }).ok).toBe(false)
  })
})

describe('treatment numbers', () => {
  it('uses the clinic date, not UTC', () => {
    expect(treatmentNumberPrefix(new Date('2026-11-28T21:30:00Z'), 'Africa/Addis_Ababa')).toBe(
      'TRT20261129'
    )
    expect(treatmentNumberPrefix(new Date('2026-11-28T09:00:00Z'))).toBe('TRT20261128')
  })
  it('counts up within the day', () => {
    expect(nextTreatmentNumber('TRT20261128')).toBe('TRT202611280001')
    expect(nextTreatmentNumber('TRT20261128', 'TRT202611280007')).toBe('TRT202611280008')
    expect(nextTreatmentNumber('TRT20261129', 'TRT202611280007')).toBe('TRT202611290001')
  })
})

describe('assessments API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.prisma.patient.findFirst.mockResolvedValue({ id: 'p1', hospitalId: 'h1' })
    mocks.prisma.staff.findFirst.mockResolvedValue({ id: 's1', hospitalId: 'h1' })
    mocks.prisma.hospital.findUnique.mockResolvedValue({ timezone: 'Africa/Addis_Ababa' })
    mocks.prisma.patientAssessment.findFirst.mockResolvedValue(null)
    mocks.prisma.patientAssessment.create.mockImplementation(async ({ data }) => ({
      id: 'a1',
      ...data,
    }))
  })

  it('creates a NEW record for the existing patient with the signed-in doctor and a number', async () => {
    signedIn()
    const res = await post({
      vitalSigns: 'BP 120/80',
      others: 'Caries on 36',
      procedure: 'Filling',
      cost: '800',
    })
    expect(res.status).toBe(201)
    expect(created()).toMatchObject({
      hospitalId: 'h1',
      patientId: 'p1',
      doctorId: 's1',
      vitalSigns: 'BP 120/80',
      others: 'Caries on 36',
      procedure: 'Filling',
      cost: 800,
    })
    expect(created().treatmentNo).toMatch(/^TRT\d{8}0001$/)
    await post({ others: 'Follow-up' })
    expect(mocks.prisma.patientAssessment.create).toHaveBeenCalledTimes(2)
  })

  it('takes the name, category and default cost from a catalogue procedure, cost stays adjustable', async () => {
    signedIn()
    mocks.prisma.procedure.findFirst.mockResolvedValue({
      id: 'pr1',
      name: 'Scaling',
      category: 'PREVENTIVE',
      basePrice: '1500.00',
    })
    await post({ procedureId: 'pr1' })
    expect(created()).toMatchObject({
      procedure: 'Scaling',
      procedureId: 'pr1',
      procedureCategory: 'PREVENTIVE',
      cost: 1500,
    })
    await post({ procedureId: 'pr1', cost: '1200' })
    expect(created().cost).toBe(1200)
  })

  it('rejects an unknown procedure, an empty form and an account without staff record', async () => {
    signedIn()
    mocks.prisma.procedure.findFirst.mockResolvedValue(null)
    expect((await post({ procedureId: 'nope' })).status).toBe(400)
    expect((await post({ vitalSigns: '', others: '' })).status).toBe(400)
    signedIn(null)
    expect((await post({ others: 'x' })).status).toBe(403)
    expect(mocks.prisma.patientAssessment.create).not.toHaveBeenCalled()
  })

  it('retries with the next number when two saves race', async () => {
    signedIn()
    mocks.prisma.patientAssessment.create
      .mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 'P2002' }))
      .mockImplementation(async ({ data }) => ({ id: 'a2', ...data }))
    expect((await post({ others: 'x' })).status).toBe(201)
    expect(mocks.prisma.patientAssessment.create).toHaveBeenCalledTimes(2)
  })

  it('returns 404 for a patient from another clinic', async () => {
    signedIn()
    mocks.prisma.patient.findFirst.mockResolvedValue(null)
    expect((await post({ others: 'x' })).status).toBe(404)
  })

  it('lists history newest first for the clinic with patient and doctor', async () => {
    signedIn()
    mocks.prisma.patientAssessment.findMany.mockResolvedValue([{ id: 'a2' }, { id: 'a1' }])
    const res = await GET(new NextRequest('https://clinic.test/api/patients/p1/assessments'), ctx)
    expect((await res.json()).assessments).toHaveLength(2)
    const args = mocks.prisma.patientAssessment.findMany.mock.calls[0][0]
    expect(args).toMatchObject({
      where: { hospitalId: 'h1', patientId: 'p1' },
      orderBy: { createdAt: 'desc' },
    })
    expect(args.include).toHaveProperty('doctor')
    expect(args.include).toHaveProperty('patient')
  })

  it("lists only the clinic's active procedures for the dropdown", async () => {
    signedIn()
    mocks.prisma.procedure.findMany.mockResolvedValue([{ id: 'pr1' }])
    const res = await listProcedures(new NextRequest('https://clinic.test/x'), ctx)
    expect((await res.json()).procedures).toHaveLength(1)
    expect(mocks.prisma.procedure.findMany.mock.calls[0][0].where).toEqual({
      hospitalId: 'h1',
      isActive: true,
    })
  })
})

describe('Golden examination card and HMS diagnoses', () => {
  const golden = () =>
    mocks.prisma.hospital.findUnique.mockResolvedValue({
      timezone: 'Africa/Addis_Ababa',
      name: 'Golden Speciality Dental Clinic',
    })
  beforeEach(() => {
    vi.clearAllMocks()
    signedIn()
    mocks.prisma.patient.findFirst.mockResolvedValue({ id: 'p1', hospitalId: 'h1' })
    mocks.prisma.staff.findFirst.mockResolvedValue({ id: 's1', hospitalId: 'h1' })
    mocks.prisma.patientAssessment.findFirst.mockResolvedValue(null)
    mocks.prisma.patientAssessment.create.mockImplementation(async ({ data }) => ({
      id: 'a1',
      ...data,
    }))
  })

  it('saves the card as a new record without needing vitals or notes', async () => {
    golden()
    const res = await post({ card: { diagnosis: 'Class II', profile: 'Convex', junk: 'x' } })
    expect(res.status).toBe(201)
    const card = JSON.parse(created().card)
    expect(card.diagnosis).toBe('Class II')
    expect(card.profile).toBe('Convex')
    expect('junk' in card).toBe(false)
  })

  it('returns a saved Golden card with its original values when assessments reload', async () => {
    golden()
    const saved = await post({
      card: {
        diagnosis: 'Class II',
        profile: 'Convex',
        teethPresentUpper: ['11', '21'],
      },
    })
    expect(saved.status).toBe(201)
    mocks.prisma.patientAssessment.findMany.mockResolvedValue([
      await saved.json().then((body) => body.assessment),
    ])
    const response = await GET(
      new NextRequest('https://clinic.test/api/patients/p1/assessments'),
      ctx
    )
    const { assessments } = await response.json()
    expect(JSON.parse(assessments[0].card)).toMatchObject({
      diagnosis: 'Class II',
      profile: 'Convex',
      teethPresentUpper: ['11', '21'],
    })
  })

  it('refuses the card for any other clinic', async () => {
    mocks.prisma.hospital.findUnique.mockResolvedValue({
      timezone: 'Africa/Addis_Ababa',
      name: 'btFana Speciality Dental Clinic',
    })
    const res = await post({ card: { diagnosis: 'x' } })
    expect(res.status).toBe(403)
    expect(mocks.prisma.patientAssessment.create).not.toHaveBeenCalled()
  })

  it('also records the ticked diseases for the HMS report, in the same save', async () => {
    golden()
    mocks.prisma.hmsDisease.count.mockResolvedValue(2)
    const res = await post({ card: { diagnosis: 'x' }, hmsDiseaseIds: ['d1', 'd2', 'd1'] })
    expect(res.status).toBe(201)
    expect(mocks.prisma.hmsDiagnosis.createMany).toHaveBeenCalledWith({
      data: [
        { hospitalId: 'h1', patientId: 'p1', diseaseId: 'd1', doctorId: 's1' },
        { hospitalId: 'h1', patientId: 'p1', diseaseId: 'd2', doctorId: 's1' },
      ],
    })
  })

  it('refuses diseases that are not this clinic’s active lines, saving nothing', async () => {
    golden()
    mocks.prisma.hmsDisease.count.mockResolvedValue(1)
    const res = await post({ card: { diagnosis: 'x' }, hmsDiseaseIds: ['d1', 'other'] })
    expect(res.status).toBe(400)
    expect(mocks.prisma.patientAssessment.create).not.toHaveBeenCalled()
    expect(mocks.prisma.hmsDiagnosis.createMany).not.toHaveBeenCalled()
  })
})
