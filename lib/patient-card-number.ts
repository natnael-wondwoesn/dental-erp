import { isAbiyClinicName } from '@/lib/clinic-flags'
import { toEthiopian } from '@/lib/hms/ethiopian-calendar'
import { prisma } from '@/lib/prisma'

/** The last card number in Abiy's paper register before the system took over. */
const LAST_PAPER_NUMBER = 7470

/** Where Abiy's separate run of brace patient numbers begins. */
const FIRST_BRACE_NUMBER = 1002

/**
 * Abiy continues the card numbers of its paper register: `02/<running number>/<Ethiopian year>`.
 * Brace patients count on their own from 1002, below the paper register, so the two runs never mix.
 * Null for every other clinic, which keeps its own numbering.
 */
export async function nextCardNumber(
  hospitalId: string,
  { brace = false, now = new Date() } = {}
): Promise<string | null> {
  const hospital = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  if (!isAbiyClinicName(hospital?.name)) return null

  const cards = await prisma.patient.findMany({
    where: { hospitalId, patientId: { startsWith: '02/' } },
    select: { patientId: true },
  })
  const numbers = cards.map(({ patientId }) => Number(patientId.split('/')[1]) || 0)
  const last = brace
    ? Math.max(FIRST_BRACE_NUMBER - 1, ...numbers.filter((n) => n < LAST_PAPER_NUMBER))
    : Math.max(LAST_PAPER_NUMBER, ...numbers)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Addis_Ababa' }).format(now)
  return `02/${last + 1}/${String(toEthiopian(today).year % 100).padStart(2, '0')}`
}
