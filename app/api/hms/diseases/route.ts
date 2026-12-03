import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { parseDiseaseInput } from '@/lib/hms/diseases'

// GET /api/hms/diseases - the disease lines of the clinic's OPD disease form
export async function GET() {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const diseases = await prisma.hmsDisease.findMany({
    where: { hospitalId },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ diseases })
}

// POST /api/hms/diseases - add a disease line (name and code as on the clinic's paper form)
export async function POST(req: NextRequest) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const parsed = parseDiseaseInput(await req.json().catch(() => null), true)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  try {
    const disease = await prisma.hmsDisease.create({
      data: { hospitalId, code: parsed.value.code ?? '', name: parsed.value.name! },
    })
    return NextResponse.json({ disease }, { status: 201 })
  } catch (cause: any) {
    if (cause?.code === 'P2002') {
      return NextResponse.json({ error: 'That disease is already in the list.' }, { status: 409 })
    }
    console.error('Error adding HMS disease:', cause)
    return NextResponse.json({ error: 'Failed to add the disease' }, { status: 500 })
  }
}
