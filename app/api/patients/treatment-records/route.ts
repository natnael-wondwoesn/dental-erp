import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { toTreatmentRecords } from '@/lib/patient-follow-up'

// GET /api/patients/treatment-records?search= - patients who have an assessment or a visit note.
export async function GET(req: NextRequest) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const search = new URL(req.url).searchParams.get('search')?.trim() ?? ''
  // Every word has to match somewhere, so "first last" finds the patient.
  const words = search.split(/\s+/).filter(Boolean)
  const latest = { orderBy: { createdAt: 'desc' as const }, take: 1, select: { createdAt: true } }
  try {
    const patients = await prisma.patient.findMany({
      where: {
        hospitalId,
        OR: [{ assessments: { some: {} } }, { followUps: { some: {} } }],
        AND: words.map((w) => ({
          OR: [
            { firstName: { contains: w } },
            { lastName: { contains: w } },
            { phone: { contains: w } },
            { patientId: { contains: w } },
          ],
        })),
      },
      select: {
        id: true,
        patientId: true,
        firstName: true,
        lastName: true,
        phone: true,
        assessments: latest,
        followUps: latest,
        _count: { select: { assessments: true, followUps: true } },
      },
    })
    return NextResponse.json({ records: toTreatmentRecords(patients).slice(0, 100) })
  } catch (cause) {
    console.error('Error loading treatment records:', cause)
    return NextResponse.json({ error: 'Failed to load treatment records' }, { status: 500 })
  }
}
