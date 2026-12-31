import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import {
  followUpNumberPrefix,
  nextFollowUpNumber,
  parseFollowUpInput,
} from '@/lib/patient-follow-up'
import { findRelatedAppointment } from '@/lib/patient-follow-up-context'

const include = {
  doctor: { select: { id: true, firstName: true, lastName: true } },
  appointment: {
    select: { id: true, appointmentNo: true, scheduledDate: true, scheduledTime: true },
  },
}

// GET /api/patients/[id]/follow-ups - visit history, newest first
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId } = await requireAuthAndRole()
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { id } = await params
    const patient = await prisma.patient.findFirst({ where: { id, hospitalId } })
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    const followUps = await prisma.patientFollowUp.findMany({
      where: { hospitalId, patientId: id },
      orderBy: { createdAt: 'desc' },
      include,
    })
    return NextResponse.json({ followUps })
  } catch (cause) {
    console.error('Error loading follow-ups:', cause)
    return NextResponse.json({ error: 'Failed to load follow-up notes' }, { status: 500 })
  }
}

// POST /api/patients/[id]/follow-ups - save a NEW follow-up note. Append-only: there is no edit or
// delete. The date is set by the database, the doctor is the signed-in user, and the appointment
// is the patient's related one unless the caller names another of the same patient's.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId, session } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId || !session) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { id } = await params
    const parsed = parseFollowUpInput(await req.json().catch(() => null))
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
    const input = parsed.value

    const staffId = session.user.staffId
    if (!staffId) {
      return NextResponse.json(
        { error: 'Your account is not linked to a staff record.' },
        { status: 403 }
      )
    }
    const [patient, doctor, hospital] = await Promise.all([
      prisma.patient.findFirst({ where: { id, hospitalId } }),
      prisma.staff.findFirst({ where: { id: staffId, hospitalId } }),
      prisma.hospital.findUnique({ where: { id: hospitalId }, select: { timezone: true } }),
    ])
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    if (!doctor) return NextResponse.json({ error: 'Staff record not found' }, { status: 403 })

    let appointmentId: string | null = null
    if (input.appointmentId) {
      const own = await prisma.appointment.findFirst({
        where: { id: input.appointmentId, hospitalId, patientId: id },
        select: { id: true },
      })
      if (!own) return NextResponse.json({ error: 'Appointment not found' }, { status: 400 })
      appointmentId = own.id
    } else {
      appointmentId = (await findRelatedAppointment(hospitalId, id, hospital?.timezone))?.id ?? null
    }

    const prefix = followUpNumberPrefix(new Date(), hospital?.timezone)
    for (let attempt = 0; attempt < 5; attempt++) {
      const last = await prisma.patientFollowUp.findFirst({
        where: { hospitalId, followUpNo: { startsWith: prefix } },
        orderBy: { followUpNo: 'desc' },
        select: { followUpNo: true },
      })
      try {
        const followUp = await prisma.patientFollowUp.create({
          data: {
            hospitalId,
            followUpNo: nextFollowUpNumber(prefix, last?.followUpNo),
            patientId: id,
            doctorId: doctor.id,
            appointmentId,
            // One box per return visit. The two older columns stay empty (no schema change).
            clinicalNotes: '',
            progressNotes: input.visitNotes,
            signature: '',
          },
          include,
        })
        return NextResponse.json({ followUp }, { status: 201 })
      } catch (cause: any) {
        if (cause?.code !== 'P2002') throw cause
      }
    }
    return NextResponse.json({ error: 'Could not allocate a follow-up number' }, { status: 409 })
  } catch (cause) {
    console.error('Error saving follow-up:', cause)
    return NextResponse.json({ error: 'Failed to save follow-up note' }, { status: 500 })
  }
}
