import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'

// POST /api/hms/diagnoses { patientId, diseaseId } - record a diagnosis to be counted on the HMS
// disease report. Append-only; the date is set by the database and the doctor is the signed-in user.
export async function POST(req: NextRequest) {
  const { error, hospitalId, session } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId || !session) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const patientId = typeof body?.patientId === 'string' ? body.patientId : ''
  const diseaseId = typeof body?.diseaseId === 'string' ? body.diseaseId : ''
  if (!patientId || !diseaseId) {
    return NextResponse.json({ error: 'Choose a patient and a disease.' }, { status: 400 })
  }
  const staffId = session.user.staffId
  if (!staffId) {
    return NextResponse.json(
      { error: 'Your account is not linked to a staff record.' },
      { status: 403 }
    )
  }
  try {
    const [patient, disease, doctor] = await Promise.all([
      prisma.patient.findFirst({ where: { id: patientId, hospitalId } }),
      prisma.hmsDisease.findFirst({ where: { id: diseaseId, hospitalId, isActive: true } }),
      prisma.staff.findFirst({ where: { id: staffId, hospitalId } }),
    ])
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    if (!disease) return NextResponse.json({ error: 'Disease not found' }, { status: 404 })
    if (!doctor) return NextResponse.json({ error: 'Staff record not found' }, { status: 403 })
    const diagnosis = await prisma.hmsDiagnosis.create({
      data: { hospitalId, patientId, diseaseId, doctorId: doctor.id },
    })
    return NextResponse.json({ diagnosis }, { status: 201 })
  } catch (cause) {
    console.error('Error recording HMS diagnosis:', cause)
    return NextResponse.json({ error: 'Failed to record the diagnosis' }, { status: 500 })
  }
}
