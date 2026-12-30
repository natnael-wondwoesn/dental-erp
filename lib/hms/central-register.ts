/**
 * The Ministry of Health "Central Register": one line for each day a patient attends, in the
 * columns of the paper register. Codes are the ones printed on that form.
 */
import { toEthiopian } from '@/lib/hms/ethiopian-calendar'
import { ageOn, patientAgeOn, type AttendanceEvent, type PatientFacts } from '@/lib/hms/report'

export const DISABILITY_OPTIONS = [
  { code: '1', label: 'Vision loss' },
  { code: '2', label: 'Hearing loss' },
  { code: '3', label: 'Mobility impairment' },
  { code: '4', label: 'No disability' },
] as const

export const PAYMENT_OPTIONS = [
  { code: '1', label: 'CBHI', total: 'Number of CBHI' },
  { code: '2', label: 'Credit', total: 'Number of credit' },
  { code: '3', label: 'Cash', total: 'Number of Cash payer' },
  { code: '4', label: 'Exempted', total: 'Number of exempted' },
  { code: '5', label: 'Fee waiver', total: 'Number of fee waiver' },
] as const

export const isPaymentCode = (v: unknown) => PAYMENT_OPTIONS.some((o) => o.code === v)

/**
 * The answers as stored. Only a known payment code is kept; disability may be typed text ("other").
 * A field that was not sent is left alone; an empty one is cleared.
 */
export function centralRegisterAnswers(disabilityStatus: unknown, paymentType: unknown) {
  return {
    ...(typeof disabilityStatus === 'string'
      ? { disabilityStatus: disabilityStatus.trim().slice(0, 100) || null }
      : {}),
    ...(typeof paymentType === 'string'
      ? { paymentType: isPaymentCode(paymentType) ? paymentType : null }
      : {}),
  }
}

export type RegisterPatient = PatientFacts & {
  mrn: string
  name: string
  disabilityStatus: string | null
  paymentType: string | null
}

/** Years; months followed by M under one year, days followed by D under one month. */
function registerAge(p: RegisterPatient, day: string): string {
  const years = patientAgeOn(p, day)
  if (years !== 0 || !p.dateOfBirth || ageOn(p.dateOfBirth, day) === null) {
    return years === null ? '' : String(years)
  }
  const [by, bm, bd] = p.dateOfBirth.split('-').map(Number)
  const [y, m, d] = day.split('-').map(Number)
  const months = (y - by) * 12 + (m - bm) - (d < bd ? 1 : 0)
  if (months > 0) return `${months}M`
  return `${Math.round((Date.parse(day) - Date.parse(p.dateOfBirth)) / 86_400_000)}D`
}

/** DD/MM/YY in the Ethiopian calendar, as the register asks. */
function registerDate(day: string) {
  const { year, month, day: d } = toEthiopian(day)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d)}/${pad(month)}/${pad(year % 100)}`
}

export function buildCentralRegister(events: AttendanceEvent[], patients: RegisterPatient[]) {
  const byId = new Map(patients.map((p) => [p.id, p]))
  const visits = [...new Map(events.map((e) => [`${e.day}|${e.patientId}`, e])).values()]
    .filter((e) => byId.has(e.patientId))
    .sort((a, b) => a.day.localeCompare(b.day) || a.patientId.localeCompare(b.patientId))

  const rows = visits.map((e, i) => {
    const p = byId.get(e.patientId)!
    return {
      key: `${e.day}|${e.patientId}`,
      sn: i + 1,
      date: registerDate(e.day),
      mrn: p.mrn,
      name: p.name,
      age: registerAge(p, e.day),
      sex: p.gender === 'MALE' ? 'M' : p.gender === 'FEMALE' ? 'F' : '',
      disability: p.disabilityStatus ?? '',
      payment: p.paymentType ?? '',
    }
  })

  return {
    rows,
    totals: PAYMENT_OPTIONS.map((o) => ({
      label: o.total,
      count: rows.filter((r) => r.payment === o.code).length,
    })),
    noPayment: rows.filter((r) => !isPaymentCode(r.payment)).length,
  }
}

export type CentralRegister = ReturnType<typeof buildCentralRegister>
