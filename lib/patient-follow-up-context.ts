import { prisma } from '@/lib/prisma'
import { pickRelatedAppointment } from '@/lib/patient-follow-up'

const dayOf = (d: Date) => d.toISOString().slice(0, 10)

/** Today's date (yyyy-mm-dd) in the clinic's timezone. */
export function todayIn(timeZone = 'Africa/Addis_Ababa', now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
  } catch {
    return todayIn('Africa/Addis_Ababa', now)
  }
}

/** The patient's appointment a new follow-up note belongs to (see pickRelatedAppointment). */
export async function findRelatedAppointment(
  hospitalId: string,
  patientId: string,
  timeZone?: string
) {
  const visitDay = todayIn(timeZone)
  const appointments = await prisma.appointment.findMany({
    where: { hospitalId, patientId },
    orderBy: { scheduledDate: 'desc' },
    take: 50,
    include: { doctor: { select: { firstName: true, lastName: true } } },
  })
  return pickRelatedAppointment(appointments, visitDay, dayOf)
}
