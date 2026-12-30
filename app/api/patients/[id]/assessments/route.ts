import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { serializeDentalHistory } from '@/lib/dental-history'
import {
  nextTreatmentNumber,
  parseAssessmentInput,
  treatmentNumberPrefix,
} from '@/lib/patient-assessment'
import { serializeGoldenOrthoCard } from '@/lib/golden-ortho-card'
import { isGoldenClinicName, isMegenagnaClinicName } from '@/lib/clinic-flags'

const include = {
  doctor: { select: { id: true, firstName: true, lastName: true } },
  patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
}

// GET /api/patients/[id]/assessments - treatment history, newest first
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId } = await requireAuthAndRole()
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const patient = await prisma.patient.findFirst({ where: { id, hospitalId } })
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })

    const assessments = await prisma.patientAssessment.findMany({
      where: { hospitalId, patientId: id },
      orderBy: { createdAt: 'desc' },
      include,
    })
    return NextResponse.json({ assessments })
  } catch (cause) {
    console.error('Error loading assessments:', cause)
    return NextResponse.json({ error: 'Failed to load assessments' }, { status: 500 })
  }
}

// POST /api/patients/[id]/assessments - save a NEW clinical assessment (never overwrites an
// earlier one; there is no edit or delete). The doctor is the signed-in user's staff record,
// the patient is the one whose profile is open, and the timestamp is set by the database.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId, session } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId || !session) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await req.json().catch(() => null)
    // Golden's orthodontic examination card: stored whole, and only accepted for Golden.
    const card = serializeGoldenOrthoCard((body as { card?: unknown } | null)?.card)
    // Medical and dental history ticks, kept in the same card column.
    const history = serializeDentalHistory((body as { history?: unknown } | null)?.history)
    const parsed = card
      ? ({
          ok: true,
          value: { vitalSigns: null, others: null, procedure: null, procedureId: null, cost: null },
        } as const)
      : parseAssessmentInput(body, history !== null)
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
      prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { timezone: true, name: true },
      }),
    ])
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    if (!doctor) return NextResponse.json({ error: 'Staff record not found' }, { status: 403 })
    if (history && !isMegenagnaClinicName(hospital?.name)) {
      return NextResponse.json({ error: 'History tick boxes are not enabled' }, { status: 403 })
    }
    if (card && !isGoldenClinicName(hospital?.name)) {
      return NextResponse.json({ error: 'Examination card is not enabled' }, { status: 403 })
    }

    // A catalogue procedure supplies the name, category and the default (adjustable) cost.
    let procedureName = input.procedure
    let procedureCategory: string | null = null
    let cost = input.cost
    if (input.procedureId) {
      const procedure = await prisma.procedure.findFirst({
        where: { id: input.procedureId, hospitalId, isActive: true },
      })
      if (!procedure) {
        return NextResponse.json({ error: 'Procedure not found' }, { status: 400 })
      }
      procedureName = procedure.name
      procedureCategory = procedure.category
      if (cost === null) cost = Number(procedure.basePrice)
    }

    // Diseases ticked on the card are also counted on the HMS report (saved with the assessment).
    const rawIds = (body as { hmsDiseaseIds?: unknown } | null)?.hmsDiseaseIds
    const diseaseIds = Array.isArray(rawIds)
      ? [...new Set(rawIds.filter((v): v is string => typeof v === 'string' && v !== ''))]
      : []
    if (diseaseIds.length > 30) {
      return NextResponse.json({ error: 'Too many diseases selected' }, { status: 400 })
    }
    if (diseaseIds.length > 0) {
      const known = await prisma.hmsDisease.count({
        where: { id: { in: diseaseIds }, hospitalId, isActive: true },
      })
      if (known !== diseaseIds.length) {
        return NextResponse.json({ error: 'Disease not found' }, { status: 400 })
      }
    }

    const prefix = treatmentNumberPrefix(new Date(), hospital?.timezone)
    for (let attempt = 0; attempt < 5; attempt++) {
      const last = await prisma.patientAssessment.findFirst({
        where: { hospitalId, treatmentNo: { startsWith: prefix } },
        orderBy: { treatmentNo: 'desc' },
        select: { treatmentNo: true },
      })
      try {
        const treatment = await prisma.$transaction(async (tx) => {
          const created = await tx.patientAssessment.create({
            data: {
              hospitalId,
              treatmentNo: nextTreatmentNumber(prefix, last?.treatmentNo),
              patientId: id,
              doctorId: doctor.id,
              vitalSigns: input.vitalSigns,
              others: input.others,
              procedure: procedureName,
              procedureId: input.procedureId,
              procedureCategory,
              cost,
              card: card ?? history,
            },
            include,
          })
          if (diseaseIds.length > 0) {
            await tx.hmsDiagnosis.createMany({
              data: diseaseIds.map((diseaseId) => ({
                hospitalId,
                patientId: id,
                diseaseId,
                doctorId: doctor.id,
              })),
            })
          }
          return created
        })
        return NextResponse.json({ assessment: treatment }, { status: 201 })
      } catch (cause: any) {
        // Two saves racing for the same number: take the next one.
        if (cause?.code !== 'P2002') throw cause
      }
    }
    return NextResponse.json({ error: 'Could not allocate a treatment number' }, { status: 409 })
  } catch (cause) {
    console.error('Error saving assessment:', cause)
    return NextResponse.json({ error: 'Failed to save treatment' }, { status: 500 })
  }
}
