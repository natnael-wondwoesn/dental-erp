export const ASSESSMENT_MAX_LENGTH = 10_000
export const PROCEDURE_MAX_LENGTH = 191
export const COST_MAX = 99_999_999.99

export type AssessmentInput = {
  vitalSigns: string | null
  others: string | null
  /** Typed-in procedure name ("Other"); ignored when a catalogue procedure is chosen. */
  procedure: string | null
  /** Catalogue procedure chosen from the dropdown. */
  procedureId: string | null
  cost: number | null
}

/**
 * Trim the text boxes and validate the cost (ETB, optional, 0 or more, at most 2 decimals).
 * At least one of vital signs, others, a procedure or a ticked history box must be filled in.
 */
export function parseAssessmentInput(
  body: unknown,
  hasTicks = false
): { ok: true; value: AssessmentInput } | { ok: false; error: string } {
  const raw = (body ?? {}) as Record<string, unknown>
  const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const vitalSigns = clean(raw.vitalSigns)
  const others = clean(raw.others)
  const procedure = clean(raw.procedure)
  const procedureId = clean(raw.procedureId)

  if (!vitalSigns && !others && !procedure && !procedureId && !hasTicks) {
    return { ok: false, error: 'Tick a history box, or enter notes or a procedure before saving.' }
  }
  if (vitalSigns.length > ASSESSMENT_MAX_LENGTH || others.length > ASSESSMENT_MAX_LENGTH) {
    return { ok: false, error: `Each box is limited to ${ASSESSMENT_MAX_LENGTH} characters.` }
  }
  if (procedure.length > PROCEDURE_MAX_LENGTH) {
    return { ok: false, error: `Procedure is limited to ${PROCEDURE_MAX_LENGTH} characters.` }
  }

  let cost: number | null = null
  const rawCost = raw.cost
  if (rawCost !== undefined && rawCost !== null && String(rawCost).trim() !== '') {
    const text = String(rawCost).trim()
    const value = Number(text)
    if (!/^\d+(\.\d{1,2})?$/.test(text) || !Number.isFinite(value) || value > COST_MAX) {
      return {
        ok: false,
        error: 'Treatment cost must be an amount in ETB with at most 2 decimals.',
      }
    }
    cost = value
  }

  return {
    ok: true,
    value: {
      vitalSigns: vitalSigns || null,
      others: others || null,
      procedure: procedure || null,
      procedureId: procedureId || null,
      cost,
    },
  }
}

/** "TRT" + yyyymmdd in the clinic's timezone, e.g. TRT20261128. */
export function treatmentNumberPrefix(date: Date, timeZone = 'Africa/Addis_Ababa'): string {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date)
  } catch {
    return treatmentNumberPrefix(date)
  }
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `TRT${get('year')}${get('month')}${get('day')}`
}

/** Next record number for the day, given the last one already used with the same prefix. */
export function nextTreatmentNumber(prefix: string, lastNumber?: string | null): string {
  const last = lastNumber && lastNumber.startsWith(prefix) ? parseInt(lastNumber.slice(-4), 10) : 0
  return `${prefix}${String((Number.isFinite(last) ? last : 0) + 1).padStart(4, '0')}`
}
