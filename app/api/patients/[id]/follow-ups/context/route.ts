import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { findRelatedAppointment, todayIn } from '@/lib/patient-follow-up-context'

// GET /api/patients/[id]/follow-ups/context - what the Add Follow-up Note page shows up front:
// the patient's name, today's date (server-side) and the related appointment.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { id } = await params
    const [patient, hospital] = await Promise.all([
      prisma.patient.findFirst({
        where: { id, hospitalId },
        select: { id: true, patientId: true, firstName: true, lastName: true },
      }),
      prisma.hospital.findUnique({ where: { id: hospitalId }, select: { timezone: true } }),
    ])
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    const appointment = await findRelatedAppointment(hospitalId, id, hospital?.timezone)
    return NextResponse.json({
      patient,
      date: todayIn(hospital?.timezone),
      appointment: appointment && {
        id: appointment.id,
        appointmentNo: appointment.appointmentNo,
        scheduledDate: appointment.scheduledDate.toISOString().slice(0, 10),
        scheduledTime: appointment.scheduledTime,
        appointmentType: appointment.appointmentType,
        status: appointment.status,
        doctor: appointment.doctor,
      },
    })
  } catch (cause) {
    console.error('Error loading follow-up context:', cause)
    return NextResponse.json({ error: 'Failed to load follow-up details' }, { status: 500 })
  }
}
