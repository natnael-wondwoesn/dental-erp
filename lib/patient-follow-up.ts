import { nextTreatmentNumber, treatmentNumberPrefix } from '@/lib/patient-assessment'

export const FOLLOW_UP_TEXT_MAX = 10_000
/** A drawn signature is a small PNG; anything bigger is refused. */
export const SIGNATURE_MAX_LENGTH = 400_000
const PNG_DATA_URL = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/

export type FollowUpInput = {
  clinicalNotes: string
  progressNotes: string
  signature: string
  appointmentId: string | null
}

/** Both text boxes and the doctor's signature are required; the date is never accepted from the client. */
export function parseFollowUpInput(
  body: unknown
): { ok: true; value: FollowUpInput } | { ok: false; error: string } {
  const raw = (body ?? {}) as Record<string, unknown>
  const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const clinicalNotes = clean(raw.clinicalNotes)
  const progressNotes = clean(raw.progressNotes)
  const signature = clean(raw.signature)
  const appointmentId = clean(raw.appointmentId)

  if (!clinicalNotes) return { ok: false, error: 'Enter the clinical notes / patient updates.' }
  if (!progressNotes) return { ok: false, error: 'Enter the treatment / progress notes.' }
  if (clinicalNotes.length > FOLLOW_UP_TEXT_MAX || progressNotes.length > FOLLOW_UP_TEXT_MAX) {
    return { ok: false, error: `Each box is limited to ${FOLLOW_UP_TEXT_MAX} characters.` }
  }
  if (!signature) return { ok: false, error: "The doctor's signature is required." }
  if (signature.length > SIGNATURE_MAX_LENGTH || !PNG_DATA_URL.test(signature)) {
    return { ok: false, error: 'The signature must be a drawn image.' }
  }
  return {
    ok: true,
    value: { clinicalNotes, progressNotes, signature, appointmentId: appointmentId || null },
  }
}

type AppointmentLike = { id: string; scheduledDate: Date; status: string }

/**
 * The appointment a follow-up belongs to: the patient's appointment on the visit day if there is
 * one, otherwise the most recent earlier one. Cancelled / no-show appointments are never chosen.
 */
export function pickRelatedAppointment<T extends AppointmentLike>(
  appointments: T[],
  visitDay: string,
  dayOf: (d: Date) => string
): T | null {
  const usable = appointments.filter(
    (a) => !['CANCELLED', 'NO_SHOW', 'RESCHEDULED'].includes(a.status)
  )
  const today = usable.find((a) => dayOf(a.scheduledDate) === visitDay)
  if (today) return today
  const earlier = usable
    .filter((a) => dayOf(a.scheduledDate) < visitDay)
    .sort((a, b) => b.scheduledDate.getTime() - a.scheduledDate.getTime())
  return earlier[0] ?? null
}

/** "FUP" + yyyymmdd in the clinic's timezone, e.g. FUP20261208. */
export function followUpNumberPrefix(date: Date, timeZone?: string): string {
  return treatmentNumberPrefix(date, timeZone).replace(/^TRT/, 'FUP')
}

/** Same 4-digit daily sequence as treatment numbers, e.g. FUP202612080001. */
export const nextFollowUpNumber = nextTreatmentNumber
