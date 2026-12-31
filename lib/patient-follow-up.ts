import { nextTreatmentNumber, treatmentNumberPrefix } from '@/lib/patient-assessment'

export const FOLLOW_UP_TEXT_MAX = 10_000

export type FollowUpInput = { visitNotes: string; appointmentId: string | null }

/** A return visit is one text box. The date is never accepted from the client. */
export function parseFollowUpInput(
  body: unknown
): { ok: true; value: FollowUpInput } | { ok: false; error: string } {
  const raw = (body ?? {}) as Record<string, unknown>
  const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const visitNotes = clean(raw.visitNotes)
  if (!visitNotes) return { ok: false, error: 'Write the visit notes before saving.' }
  if (visitNotes.length > FOLLOW_UP_TEXT_MAX) {
    return { ok: false, error: `Visit notes are limited to ${FOLLOW_UP_TEXT_MAX} characters.` }
  }
  return { ok: true, value: { visitNotes, appointmentId: clean(raw.appointmentId) || null } }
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

type Dated = { createdAt: Date }
type RecordSource = {
  id: string
  patientId: string
  firstName: string
  lastName: string
  phone: string
  /** Newest first; only the first entry is read. */
  assessments: Dated[]
  followUps: Dated[]
  _count: { assessments: number; followUps: number }
}

/** One row per patient that has a treatment record, most recently seen first. */
export function toTreatmentRecords(patients: RecordSource[]) {
  return patients
    .map((p) => {
      const last = Math.max(
        p.assessments[0]?.createdAt.getTime() ?? 0,
        p.followUps[0]?.createdAt.getTime() ?? 0
      )
      return {
        id: p.id,
        patientId: p.patientId,
        name: `${p.firstName} ${p.lastName}`.trim(),
        phone: p.phone,
        sessions: p._count.assessments + p._count.followUps,
        /** '' when the patient has no record yet. */
        lastVisit: last ? new Date(last).toISOString() : '',
      }
    })
    .sort((a, b) => b.lastVisit.localeCompare(a.lastVisit))
}
