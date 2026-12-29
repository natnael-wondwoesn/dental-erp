import type { PrismaClient } from '@prisma/client'
import { usesAbiyWorkflow } from '@/lib/clinic-flags'

/**
 * "Who did what": every successful change made by a signed-in clinic account is noted in AuditLog, from
 * one place (the Prisma client), so a new screen or route cannot forget to do it. Abiy only for now.
 */

/** Records the clinic's admin would recognise, and what to call them. */
export const ACTIVITY_NOUNS: Record<string, string> = {
  Patient: 'patient',
  Appointment: 'appointment',
  Invoice: 'bill',
  Payment: 'payment',
  Treatment: 'treatment',
  TreatmentPlan: 'treatment plan',
  PatientAssessment: 'assessment',
  DentalExamination: 'dental examination',
  DentalChartEntry: 'tooth chart',
  Prescription: 'prescription',
  BracesCase: 'orthodontic case',
  BracesVisit: 'orthodontic visit',
  BracesAssessment: 'orthodontic assessment',
  BracesMedia: 'X-ray or photo',
  Document: 'file',
  FormSubmission: 'form or certificate',
  Staff: 'staff member',
  User: 'login account',
  Procedure: 'procedure and price',
  Medication: 'medicine',
  InventoryItem: 'stock item',
  LabOrder: 'lab order',
}

export const ACTIVITY_ACTIONS: Record<string, string> = {
  create: 'ACTIVITY_ADDED',
  createMany: 'ACTIVITY_ADDED',
  update: 'ACTIVITY_CHANGED',
  updateMany: 'ACTIVITY_CHANGED',
  upsert: 'ACTIVITY_CHANGED',
  delete: 'ACTIVITY_REMOVED',
  deleteMany: 'ACTIVITY_REMOVED',
}

type Row = Record<string, unknown>

const tracked = new Map<string, boolean>()

async function isTracked(db: PrismaClient, hospitalId: string) {
  let known = tracked.get(hospitalId)
  if (known === undefined) {
    const clinic = await db.hospital.findUnique({
      where: { id: hospitalId },
      select: { name: true },
    })
    known = usesAbiyWorkflow(clinic?.name)
    tracked.set(hospitalId, known)
  }
  return known
}

/** The words that identify the record to a person: a name or a number, never clinical detail. */
async function subject(db: PrismaClient, row: Row) {
  const full = [row.firstName, row.lastName].filter(Boolean).join(' ')
  if (full) return full
  if (typeof row.patientId === 'string') {
    const patient = await db.patient.findUnique({
      where: { id: row.patientId },
      select: { firstName: true, lastName: true },
    })
    if (patient) return `${patient.firstName} ${patient.lastName}`.trim()
  }
  const label = row.invoiceNo ?? row.paymentNo ?? row.name
  return typeof label === 'string' ? label : ''
}

export async function recordActivity(
  db: PrismaClient,
  model: string,
  operation: string,
  result: unknown
) {
  const action = ACTIVITY_ACTIONS[operation]
  if (!action || !ACTIVITY_NOUNS[model]) return
  try {
    // Imported late: api-helpers itself reads through this Prisma client. It knows both kinds of sign-in
    // (the web app's own token cookie and NextAuth), which auth() alone does not.
    const { getAuthenticatedHospital } = await import('@/lib/api-helpers')
    const { user } = await getAuthenticatedHospital()
    if (!user?.id || !user.hospitalId || !(await isTracked(db, user.hospitalId))) return
    const row = (result ?? {}) as Row
    // A bulk change that matched nothing did nothing.
    if (row.count === 0) return
    await db.auditLog.create({
      data: {
        hospitalId: user.hospitalId,
        userId: user.id,
        action,
        entityType: model,
        entityId: typeof row.id === 'string' ? row.id : '-',
        newValues: await subject(db, row),
      },
    })
  } catch {
    // Outside a signed-in request (jobs, scripts) there is no one to name; never fail the real change.
  }
}
