import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuthAndRole } from '@/lib/api-helpers'
import { usesAbiyWorkflow } from '@/lib/clinic-flags'
import { prisma } from '@/lib/prisma'
import { generateTreatmentNo } from '@/lib/treatment-number'

/**
 * Abiy's queue: reception gives a patient's treatments to a doctor, and the doctor works through them. A
 * queued item is an ordinary Treatment (PLANNED, then IN_PROGRESS, then COMPLETED), so it shows in the
 * patient's history and billing with nothing copied across.
 */
async function context() {
  const auth = await requireAuthAndRole(['ADMIN', 'DOCTOR', 'RECEPTIONIST'])
  if (auth.error || !auth.hospitalId) {
    return { error: auth.error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  const hospitalId = auth.hospitalId
  const clinic = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  if (!usesAbiyWorkflow(clinic?.name)) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) }
  }
  const role = auth.session.user.role as string
  // A doctor is limited to their own patients. Admin and reception see every doctor.
  let ownDoctorId: string | null = null
  if (role === 'DOCTOR') {
    const staff = await prisma.staff.findFirst({
      where: { userId: auth.session.user.id, hospitalId },
      select: { id: true },
    })
    ownDoctorId = staff?.id ?? 'no-staff-record'
  }
  return { error: null, hospitalId, role, ownDoctorId }
}

/** Midnight today in Addis Ababa (UTC+3, no daylight saving). */
function startOfToday() {
  const offset = 3 * 60 * 60 * 1000
  const day = 24 * 60 * 60 * 1000
  return new Date(Math.floor((Date.now() + offset) / day) * day - offset)
}

export async function GET() {
  const { error, hospitalId, role, ownDoctorId } = await context()
  if (error) return error

  const items = await prisma.treatment.findMany({
    where: {
      hospitalId,
      ...(ownDoctorId && { doctorId: ownDoctorId }),
      OR: [
        { status: { in: ['PLANNED', 'IN_PROGRESS'] } },
        { status: 'COMPLETED', endTime: { gte: startOfToday() } },
      ],
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
      procedure: { select: { name: true } },
      patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
      doctor: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ items, canAssign: role !== 'DOCTOR' })
}

const assignment = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  procedureIds: z.array(z.string().min(1)).min(1).max(20),
})

export async function POST(request: NextRequest) {
  const { error, hospitalId, role } = await context()
  if (error) return error
  if (role === 'DOCTOR') {
    return NextResponse.json({ error: 'Only reception or admin can assign' }, { status: 403 })
  }
  const input = assignment.safeParse(await request.json().catch(() => null))
  if (!input.success) {
    return NextResponse.json(
      { error: 'Choose a patient, a doctor and a treatment' },
      { status: 400 }
    )
  }
  const { patientId, doctorId, procedureIds } = input.data

  const [patient, doctor, procedures] = await Promise.all([
    prisma.patient.findFirst({ where: { id: patientId, hospitalId }, select: { id: true } }),
    prisma.staff.findFirst({
      where: { id: doctorId, hospitalId, isActive: true },
      select: { id: true },
    }),
    prisma.procedure.findMany({
      where: { id: { in: procedureIds }, hospitalId },
      select: { id: true, basePrice: true },
    }),
  ])
  if (!patient || !doctor || procedures.length !== new Set(procedureIds).size) {
    return NextResponse.json({ error: 'Patient, doctor or treatment not found' }, { status: 404 })
  }

  // One at a time: each number follows the one before it.
  for (const procedure of procedures) {
    await prisma.treatment.create({
      data: {
        hospitalId,
        treatmentNo: await generateTreatmentNo(hospitalId),
        patientId,
        doctorId,
        procedureId: procedure.id,
        cost: procedure.basePrice,
        status: 'PLANNED',
      },
    })
  }
  return NextResponse.json({ added: procedures.length }, { status: 201 })
}

const STEPS = {
  start: { from: ['PLANNED'], to: 'IN_PROGRESS', stamp: 'startTime' },
  done: { from: ['PLANNED', 'IN_PROGRESS'], to: 'COMPLETED', stamp: 'endTime' },
  cancel: { from: ['PLANNED'], to: 'CANCELLED', stamp: null },
} as const

const step = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
  action: z.enum(['start', 'done', 'cancel']),
})

export async function PATCH(request: NextRequest) {
  const { error, hospitalId, role, ownDoctorId } = await context()
  if (error) return error
  const input = step.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { ids, action } = input.data
  if (action === 'cancel' && role === 'DOCTOR') {
    return NextResponse.json({ error: 'Only reception or admin can remove' }, { status: 403 })
  }

  const { from, to, stamp } = STEPS[action]
  const found = await prisma.treatment.findMany({
    where: {
      id: { in: ids },
      hospitalId,
      status: { in: [...from] },
      ...(ownDoctorId && { doctorId: ownDoctorId }),
    },
    select: { id: true },
  })
  if (found.length === 0) {
    return NextResponse.json({ error: 'This patient has already moved on' }, { status: 409 })
  }
  for (const { id } of found) {
    await prisma.treatment.update({
      where: { id },
      data: { status: to, ...(stamp && { [stamp]: new Date() }) },
    })
  }
  return NextResponse.json({ changed: found.length })
}
