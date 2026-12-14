import { prisma } from '@/lib/prisma'
import { publicBookingUserWhere } from '@/lib/public-booking'

/**
 * The doctor an online booking is for. A visitor may name one; a clinic with exactly one
 * bookable doctor does not make them choose, so the sole doctor is used when none is named.
 * Returns null when the named doctor is not bookable, or none was named and the choice is ambiguous.
 */
export async function resolveBookingDoctor(hospitalId: string, doctorId?: string | null) {
  const doctors = await prisma.staff.findMany({
    where: {
      hospitalId,
      isActive: true,
      user: publicBookingUserWhere(),
      ...(doctorId ? { id: doctorId } : {}),
    },
    select: { id: true, firstName: true, lastName: true },
    take: 2,
  })
  return doctors.length === 1 ? doctors[0] : null
}
