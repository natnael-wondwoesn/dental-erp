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

// POST /api/hms/diseases - add one disease line { name, code } or several { diseases: [...] }
// (name and code as on the clinic's paper form). Lines already in the list are skipped.
export async function POST(req: NextRequest) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const many = Array.isArray(body?.diseases)
  const inputs = many ? (body!.diseases as unknown[]) : [body]
  if (inputs.length === 0 || inputs.length > 100) {
    return NextResponse.json({ error: 'Add between 1 and 100 lines at a time.' }, { status: 400 })
  }
  const lines: { name: string; code: string }[] = []
  for (const input of inputs) {
    const parsed = parseDiseaseInput(input, true)
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
    lines.push({ name: parsed.value.name!, code: parsed.value.code ?? '' })
  }
  try {
    // Staggered timestamps keep the lines in the order given (the report lists them oldest first).
    const base = Date.now()
    const result = await prisma.hmsDisease.createMany({
      data: lines.map((l, i) => ({ hospitalId, ...l, createdAt: new Date(base + i) })),
      skipDuplicates: true,
    })
    if (!many && result.count === 0) {
      return NextResponse.json({ error: 'That disease is already in the list.' }, { status: 409 })
    }
    return NextResponse.json({ added: result.count }, { status: 201 })
  } catch (cause) {
    console.error('Error adding HMS diseases:', cause)
    return NextResponse.json({ error: 'Failed to add the disease' }, { status: 500 })
  }
}
