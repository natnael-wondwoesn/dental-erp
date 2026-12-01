import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'

// GET /api/patients/[id]/assessments/procedures - the clinic's active procedures (name, code,
// category, base price in ETB) for the Clinical Assessment dropdown.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const patient = await prisma.patient.findFirst({ where: { id, hospitalId } })
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })

    const procedures = await prisma.procedure.findMany({
      where: { hospitalId, isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      select: { id: true, code: true, name: true, category: true, basePrice: true },
    })
    return NextResponse.json({ procedures })
  } catch (cause) {
    console.error('Error loading procedures:', cause)
    return NextResponse.json({ error: 'Failed to load procedures' }, { status: 500 })
  }
}
