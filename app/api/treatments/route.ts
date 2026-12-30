import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateTreatmentNo } from '@/lib/treatment-number'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { parseClinicalInkDocument } from '@/lib/clinical-ink'
import { isFeatureEnabled } from '@/lib/features'
import { serializeAbiyExamCard } from '@/lib/abiy-exam-card'
import { serializeDentalHistory } from '@/lib/dental-history'
import { isMegenagnaClinicName } from '@/lib/clinic-flags'
import { serializeTreatmentClinicalSheet } from '@/lib/treatment-clinical-sheet'

// Generate unique treatment number
// GET - List treatments with filters
export async function GET(request: NextRequest) {
  const { error, hospitalId } = await requireAuthAndRole()
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const patientId = searchParams.get('patientId') || ''
    const doctorId = searchParams.get('doctorId') || ''
    const procedureId = searchParams.get('procedureId') || ''
    const dateFrom = searchParams.get('dateFrom') || ''
    const dateTo = searchParams.get('dateTo') || ''
    const followUpRequired = searchParams.get('followUpRequired')

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = { hospitalId }

    if (search) {
      where.OR = [
        { treatmentNo: { contains: search } },
        { chiefComplaint: { contains: search } },
        { diagnosis: { contains: search } },
        { patient: { firstName: { contains: search } } },
        { patient: { lastName: { contains: search } } },
        { patient: { patientId: { contains: search } } },
      ]
    }

    if (status) {
      where.status = status
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (doctorId) {
      where.doctorId = doctorId
    }

    if (procedureId) {
      where.procedureId = procedureId
    }

    if (followUpRequired === 'true') {
      where.followUpRequired = true
    }

    if (dateFrom || dateTo) {
      where.createdAt = {}
      if (dateFrom) {
        where.createdAt.gte = new Date(dateFrom)
      }
      if (dateTo) {
        const endDate = new Date(dateTo)
        endDate.setHours(23, 59, 59, 999)
        where.createdAt.lte = endDate
      }
    }

    const [treatments, total] = await Promise.all([
      prisma.treatment.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              patientId: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              specialization: true,
            },
          },
          procedure: {
            select: {
              id: true,
              code: true,
              name: true,
              category: true,
            },
          },
          appointment: {
            select: {
              id: true,
              appointmentNo: true,
              scheduledDate: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.treatment.count({ where }),
    ])

    return NextResponse.json({
      treatments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching treatments:', error)
    return NextResponse.json({ error: 'Failed to fetch treatments' }, { status: 500 })
  }
}

// POST - Create new treatment
export async function POST(request: NextRequest) {
  const { error, hospitalId, session } = await requireAuthAndRole()
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Check if user has permission
    if (!['ADMIN', 'DOCTOR'].includes(session.user.role)) {
      return NextResponse.json(
        { error: "You don't have permission to create treatments" },
        { status: 403 }
      )
    }

    const body = await request.json()
    const {
      patientId,
      appointmentId,
      procedureId,
      doctorId,
      toothNumbers,
      chiefComplaint,
      diagnosis,
      clinicalSheet,
      examCard,
      findings,
      procedureNotes,
      materialsUsed,
      complications,
      followUpRequired = false,
      followUpDate,
      followUpNotes,
      cost,
      diagnosisInk,
      diagnosisInkDevice,
    } = body

    let inkDocument = null
    if (diagnosisInk) {
      if (!isFeatureEnabled('handwrittenDiagnosis')) {
        return NextResponse.json(
          { error: 'Handwritten diagnosis is not enabled for this clinic' },
          { status: 403 }
        )
      }
      inkDocument = parseClinicalInkDocument(diagnosisInk)
    }

    // Validate required fields
    if (!patientId || !procedureId || !doctorId) {
      return NextResponse.json(
        { error: 'Patient, procedure, and doctor are required' },
        { status: 400 }
      )
    }

    // Check if patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId, hospitalId },
    })
    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    }

    // Check if doctor exists
    const doctor = await prisma.staff.findUnique({
      where: { id: doctorId, hospitalId },
    })
    if (!doctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 })
    }

    // Check if procedure exists
    const procedure = await prisma.procedure.findUnique({
      where: { id: procedureId, hospitalId },
    })
    if (!procedure) {
      return NextResponse.json({ error: 'Procedure not found' }, { status: 404 })
    }

    // Check if appointment exists (if provided)
    if (appointmentId) {
      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId, hospitalId },
      })
      if (!appointment) {
        return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
      }
    }

    // Megenagna's history tick boxes are kept in the card column.
    if (body.history !== undefined) {
      const hospital = await prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { name: true },
      })
      if (!isMegenagnaClinicName(hospital?.name)) {
        return NextResponse.json({ error: 'History tick boxes are not enabled' }, { status: 403 })
      }
    }

    // Generate treatment number
    const treatmentNo = await generateTreatmentNo(hospitalId)

    // Create treatment
    const treatment = await prisma.treatment.create({
      data: {
        hospitalId,
        treatmentNo,
        patientId,
        appointmentId: appointmentId || null,
        procedureId,
        doctorId,
        toothNumbers: toothNumbers || null,
        chiefComplaint,
        diagnosis,
        clinicalSheet: serializeTreatmentClinicalSheet(clinicalSheet),
        examCard:
          body.history !== undefined
            ? serializeDentalHistory(body.history)
            : serializeAbiyExamCard(examCard),
        findings,
        procedureNotes,
        materialsUsed,
        complications,
        followUpRequired,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        followUpNotes: typeof followUpNotes === 'string' ? followUpNotes.slice(0, 191) : null,
        cost: cost || procedure.basePrice,
        status: 'PLANNED',
        clinicalInkNotes: inkDocument
          ? {
              create: {
                hospitalId,
                patientId,
                createdById: session.user.id,
                kind: 'DIAGNOSIS',
                inkVersion: inkDocument.version,
                document: inkDocument,
                strokeCount: inkDocument.strokes.length,
                canvasWidth: inkDocument.width,
                canvasHeight: inkDocument.height,
                deviceType:
                  typeof diagnosisInkDevice === 'string' ? diagnosisInkDevice.slice(0, 191) : null,
              },
            }
          : undefined,
      },
      include: {
        clinicalInkNotes: true,
        patient: {
          select: {
            id: true,
            patientId: true,
            firstName: true,
            lastName: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        procedure: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
          },
        },
      },
    })

    return NextResponse.json(treatment, { status: 201 })
  } catch (error) {
    console.error('Error creating treatment:', error)
    return NextResponse.json({ error: 'Failed to create treatment' }, { status: 500 })
  }
}
