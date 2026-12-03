import { NextRequest, NextResponse } from 'next/server'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { loadHmsReport, parsePeriod } from '@/lib/hms/load'

// GET /api/hms/report?from=YYYY-MM-DD&to=YYYY-MM-DD - both Ministry reports for the period,
// calculated from the clinic's own records.
export async function GET(req: NextRequest) {
  const { error, hospitalId } = await requireAuthAndRole(['ADMIN', 'DOCTOR'])
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(req.url)
  const period = parsePeriod(searchParams.get('from'), searchParams.get('to'))
  if (!period.ok) return NextResponse.json({ error: period.error }, { status: 400 })
  try {
    return NextResponse.json({ report: await loadHmsReport(hospitalId, period.from, period.to) })
  } catch (cause) {
    console.error('Error building HMS report:', cause)
    return NextResponse.json({ error: 'Failed to build the report' }, { status: 500 })
  }
}
