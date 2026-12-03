import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { parseDiseaseInput } from '@/lib/hms/diseases'

// PATCH /api/hms/diseases/[id] - rename, recode or hide a disease line. Never deletes: past
// diagnoses keep pointing at it.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const parsed = parseDiseaseInput(await req.json().catch(() => null), false)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const existing = await prisma.hmsDisease.findFirst({ where: { id, hospitalId } })
  if (!existing) return NextResponse.json({ error: 'Disease not found' }, { status: 404 })
  try {
    const disease = await prisma.hmsDisease.update({ where: { id }, data: parsed.value })
    return NextResponse.json({ disease })
  } catch (cause: any) {
    if (cause?.code === 'P2002') {
      return NextResponse.json({ error: 'That disease is already in the list.' }, { status: 409 })
    }
    console.error('Error updating HMS disease:', cause)
    return NextResponse.json({ error: 'Failed to update the disease' }, { status: 500 })
  }
}
