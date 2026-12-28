import { isAbiyClinicName } from '@/lib/clinic-flags'
import { toEthiopian } from '@/lib/hms/ethiopian-calendar'
import { prisma } from '@/lib/prisma'

/** The last card number in Abiy's paper register before the system took over. */
const LAST_PAPER_NUMBER = 7470

/**
 * Abiy continues the card numbers of its paper register: `02/<running number>/<Ethiopian year>`.
 * Null for every other clinic, which keeps its own numbering.
 */
export async function nextCardNumber(hospitalId: string, now = new Date()): Promise<string | null> {
  const hospital = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  if (!isAbiyClinicName(hospital?.name)) return null

  const cards = await prisma.patient.findMany({
    where: { hospitalId, patientId: { startsWith: '02/' } },
    select: { patientId: true },
  })
  const last = cards.reduce(
    (max, { patientId }) => Math.max(max, Number(patientId.split('/')[1]) || 0),
    LAST_PAPER_NUMBER
  )
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Addis_Ababa' }).format(now)
  return `02/${last + 1}/${String(toEthiopian(today).year % 100).padStart(2, '0')}`
}
