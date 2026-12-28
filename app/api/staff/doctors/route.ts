import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { isAbiyClinicName } from '@/lib/clinic-flags'

// GET - List doctors only (for appointments)
export async function GET(request: NextRequest) {
  const { error, hospitalId, session } = await requireAuthAndRole()
  if (error || !hospitalId) {
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const select = {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      specialization: true,
      phone: true,
      email: true,
    }

    const clinic = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: { name: true },
    })
    // Dr Abiy owns the clinic and also treats patients, so his admin account is listed with the doctors.
    const treating = isAbiyClinicName(clinic?.name)
      ? {
          OR: [
            { user: { role: 'DOCTOR' as const, isActive: true } },
            { specialization: { not: null }, user: { role: 'ADMIN' as const, isActive: true } },
          ],
        }
      : { user: { role: 'DOCTOR' as const, isActive: true } }

    let doctors = await prisma.staff.findMany({
      where: { hospitalId, isActive: true, ...treating },
      select,
      orderBy: { firstName: 'asc' },
    })

    // Clinics where the treating dentist is the admin/owner account have no DOCTOR users
    if (doctors.length === 0) {
      doctors = await prisma.staff.findMany({
        where: { hospitalId, isActive: true, user: { role: 'ADMIN', isActive: true } },
        select,
        orderBy: { firstName: 'asc' },
      })
    }

    return NextResponse.json({ doctors })
  } catch (error) {
    console.error('Error fetching doctors:', error)
    return NextResponse.json({ error: 'Failed to fetch doctors' }, { status: 500 })
  }
}
