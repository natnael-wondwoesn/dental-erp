import { prisma } from '@/lib/prisma'
import { isGoodNewsClinicName, isReceptionFormsClinicName } from '@/lib/clinic-flags'

/** Good News receptionists may use only the medical certificate and prescription forms. */
export async function isGoodNewsReception(role: string | undefined, hospitalId: string) {
  if (role !== 'RECEPTIONIST') return false
  const clinic = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  return isGoodNewsClinicName(clinic?.name)
}

/** Reception may create these documents at Good News and Melody only; every other clinic keeps ADMIN/DOCTOR. */
export async function receptionMayPrepareForms(role: string | undefined, hospitalId: string) {
  if (role !== 'RECEPTIONIST') return true
  const clinic = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  return isReceptionFormsClinicName(clinic?.name)
}
