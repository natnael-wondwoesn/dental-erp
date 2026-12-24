import { Prisma } from '@prisma/client'

type Tx = Prisma.TransactionClient

/** Invoices and their money records, children first so no foreign key is left pointing at them. */
export async function purgeInvoices(tx: Tx, invoiceIds: string[]) {
  if (invoiceIds.length === 0) return
  const where = { invoiceId: { in: invoiceIds } }
  await tx.paymentPlan.deleteMany({ where })
  await tx.paymentLink.deleteMany({ where })
  await tx.paymentOrder.deleteMany({ where })
  await tx.payment.deleteMany({ where })
  await tx.invoiceItem.deleteMany({ where })
  await tx.invoice.deleteMany({ where: { id: { in: invoiceIds } } })
}

/**
 * Removes a patient and everything recorded against them. Permanent.
 * The caller must already have checked that the patient belongs to the clinic.
 * Returns the storage keys of the patient's files, to delete once the transaction commits.
 */
export async function purgePatient(tx: Tx, hospitalId: string, patientId: string) {
  const own = { hospitalId, patientId }

  const invoices = await tx.invoice.findMany({ where: own, select: { id: true } })
  await purgeInvoices(
    tx,
    invoices.map((invoice) => invoice.id)
  )
  await tx.paymentPlan.deleteMany({ where: own })

  const documents = await tx.document.findMany({ where: own, select: { filePath: true } })
  const treatments = await tx.treatment.findMany({ where: own, select: { id: true } })
  // Another patient's invoice line may name one of these treatments; keep the line, drop the link.
  await tx.invoiceItem.updateMany({
    where: { treatmentId: { in: treatments.map((treatment) => treatment.id) } },
    data: { treatmentId: null },
  })

  await tx.preAuthorization.deleteMany({ where: own })
  await tx.insuranceClaim.deleteMany({ where: own })
  await tx.patientInsurance.deleteMany({ where: own })

  await tx.document.deleteMany({ where: own })
  await tx.clinicalInkNote.deleteMany({ where: own })
  await tx.patientRecall.deleteMany({ where: own })
  await tx.videoConsultation.deleteMany({ where: own })
  await tx.patientFollowUp.deleteMany({ where: own })
  await tx.treatment.deleteMany({ where: own })
  await tx.treatmentPlan.deleteMany({ where: own })
  await tx.appointment.deleteMany({ where: own })

  await tx.medicalHistory.deleteMany({ where: { patientId } })
  await tx.patientAssessment.deleteMany({ where: own })
  await tx.hmsDiagnosis.deleteMany({ where: own })
  await tx.dentalChartEntry.deleteMany({ where: own })
  await tx.dentalExamination.deleteMany({ where: own })
  await tx.bracesCase.deleteMany({ where: own })
  await tx.prescription.deleteMany({ where: own })
  await tx.labOrder.deleteMany({ where: own })
  await tx.patientRiskScore.deleteMany({ where: own })
  await tx.patientMembership.deleteMany({ where: own })

  // These carry the patient's id without a database relation.
  await tx.sMSLog.deleteMany({ where: own })
  await tx.emailLog.deleteMany({ where: own })
  await tx.patientCommunicationPreference.deleteMany({ where: { patientId } })
  await tx.surveyResponse.deleteMany({ where: { patientId } })
  await tx.formSubmission.deleteMany({ where: own })
  await tx.loyaltyTransaction.deleteMany({ where: own })
  await tx.waitlist.deleteMany({ where: own })
  await tx.referral.deleteMany({ where: { hospitalId, referrerPatientId: patientId } })
  await tx.referral.updateMany({
    where: { hospitalId, referredPatientId: patientId },
    data: { referredPatientId: null },
  })

  await tx.patient.delete({ where: { id: patientId } })

  return documents.map((document) => document.filePath)
}
