import type { HmsReport } from '@/lib/hms/report'

const cell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const line = (cols: (string | number)[]) => cols.map(cell).join(',')

/** Both reports as one CSV (opens in Excel): the attendance tally, then the disease form. */
export function hmsReportToCsv(report: HmsReport): string {
  const { period, attendance, diseases } = report
  const out: string[] = []
  out.push(line(['HMS report', `${period.from} to ${period.to}`]))
  out.push('')
  out.push(line(['Patient/Client Attendance Tally Sheet']))
  out.push(line(['Data element', 'Male', 'Female', 'Total']))
  for (const b of attendance.bands) {
    const c = attendance.cells[b.key]
    out.push(line([b.label, c.male, c.female, c.male + c.female]))
  }
  out.push(line(['Total', attendance.totals.male, attendance.totals.female, attendance.totals.all]))
  out.push(line(['Attendances not placed (no birth date or sex)', attendance.unclassified]))
  out.push('')
  out.push(line(['OPD Disease Classification']))
  out.push(
    line([
      'NCoD code',
      'Disease',
      ...diseases.bands.map((b) => `Male ${b.label}`),
      ...diseases.bands.map((b) => `Female ${b.label}`),
      'Total',
    ])
  )
  for (const r of diseases.rows) {
    out.push(
      line([
        r.code,
        r.name,
        ...diseases.bands.map((b) => r.cells[b.key].male),
        ...diseases.bands.map((b) => r.cells[b.key].female),
        r.totals.all,
      ])
    )
  }
  out.push(line(['Diagnoses not placed (no birth date or sex)', diseases.unclassified]))
  return out.join('\r\n') + '\r\n'
}
