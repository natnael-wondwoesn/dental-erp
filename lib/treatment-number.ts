import { prisma } from '@/lib/prisma'

export async function generateTreatmentNo(hospitalId: string): Promise<string> {
  const today = new Date()
  const prefix = `TRT${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`

  const lastTreatment = await prisma.treatment.findFirst({
    where: {
      hospitalId,
      treatmentNo: {
        startsWith: prefix,
      },
    },
    orderBy: {
      treatmentNo: 'desc',
    },
  })

  if (lastTreatment) {
    const lastNumber = parseInt(lastTreatment.treatmentNo.slice(-4))
    return `${prefix}${String(lastNumber + 1).padStart(4, '0')}`
  }

  return `${prefix}0001`
}
