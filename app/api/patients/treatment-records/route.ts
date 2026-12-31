import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { toTreatmentRecords } from '@/lib/patient-follow-up'

// GET /api/patients/treatment-records?search= - patients who have an assessment or a visit note.
// With ?cards=1 (Orthodontics): patients who have an examination card, counting cards only; a
// search also finds patients with none yet, so their first card can be started.
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams
  const cards = params.get('cards') === '1'
  const { error, hospitalId } = await requireAuthAndRole(
    cards ? ['ADMIN', 'DOCTOR', 'RECEPTIONIST'] : ['ADMIN', 'DOCTOR']
  )
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const search = params.get('search')?.trim() ?? ''
  // Every word has to match somewhere, so "first last" finds the patient.
  const words = search.split(/\s+/).filter(Boolean)
  const latest = { orderBy: { createdAt: 'desc' as const }, take: 1, select: { createdAt: true } }
  const card = { card: { not: null } }
  const withRecord = cards
    ? search
      ? {}
      : { assessments: { some: card } }
    : { OR: [{ assessments: { some: {} } }, { followUps: { some: {} } }] }
  try {
    const patients = await prisma.patient.findMany({
      where: {
        hospitalId,
        ...withRecord,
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
        assessments: cards ? { ...latest, where: card } : latest,
        followUps: cards ? { ...latest, take: 0 } : latest,
        _count: {
          select: {
            assessments: cards ? { where: card } : true,
            // Visit notes do not count as examination cards.
            followUps: cards ? { where: { id: '' } } : true,
          },
        },
      },
    })
    return NextResponse.json({ records: toTreatmentRecords(patients).slice(0, 100) })
  } catch (cause) {
    console.error('Error loading treatment records:', cause)
    return NextResponse.json({ error: 'Failed to load treatment records' }, { status: 500 })
  }
}
