/** Ethiopian calendar conversion (13 months: twelve of 30 days, then Pagume of 5 or 6 days). */
const EPOCH = 1723856 // Julian day number of 1 Meskerem, year 1

export type EthDate = { year: number; month: number; day: number }

const gregorianToJdn = (y: number, m: number, d: number) => {
  const a = Math.floor((14 - m) / 12)
  const yy = y + 4800 - a
  const mm = m + 12 * a - 3
  return (
    d +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045
  )
}

const jdnToGregorian = (jdn: number) => {
  const a = jdn + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  const c = a - Math.floor((146097 * b) / 4)
  const d = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * d) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  return {
    year: 100 * b + d - 4800 + Math.floor(m / 10),
    month: m + 3 - 12 * Math.floor(m / 10),
    day: e - Math.floor((153 * m + 2) / 5) + 1,
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (g: { year: number; month: number; day: number }) =>
  `${String(g.year).padStart(4, '0')}-${pad(g.month)}-${pad(g.day)}`

export function daysInEthMonth(year: number, month: number): number {
  return month < 13 ? 30 : year % 4 === 3 ? 6 : 5
}

/** 'YYYY-MM-DD' (Gregorian) -> Ethiopian date. */
export function toEthiopian(isoDate: string): EthDate {
  const [y, m, d] = isoDate.split('-').map(Number)
  const r = (gregorianToJdn(y, m, d) - EPOCH) % 1461
  const n = (r % 365) + 365 * Math.floor(r / 1460)
  return {
    year:
      4 * Math.floor((gregorianToJdn(y, m, d) - EPOCH) / 1461) +
      Math.floor(r / 365) -
      Math.floor(r / 1460),
    month: Math.floor(n / 30) + 1,
    day: (n % 30) + 1,
  }
}

/** Ethiopian date -> 'YYYY-MM-DD' (Gregorian). */
export function fromEthiopian({ year, month, day }: EthDate): string {
  return iso(jdnToGregorian(EPOCH + 365 * year + Math.floor(year / 4) + 30 * month + day - 31))
}

export const ETH_MONTHS = [
  'Meskerem',
  'Tikimt',
  'Hidar',
  'Tahsas',
  'Tir',
  'Yekatit',
  'Megabit',
  'Miazia',
  'Ginbot',
  'Sene',
  'Hamle',
  'Nehase',
  'Pagume',
] as const

/**
 * The paper reports run from the 21st of one Ethiopian month to the 20th of the next
 * (e.g. 21/11/2018 - 20/12/2018). Month 12 runs on to the 20th of Meskerem of the following year,
 * so consecutive periods leave no gap. Months 1-12 only.
 */
export function reportingPeriod(year: number, month: number): { from: string; to: string } {
  const to: EthDate =
    month < 12 ? { year, month: month + 1, day: 20 } : { year: year + 1, month: 1, day: 20 }
  return { from: fromEthiopian({ year, month, day: 21 }), to: fromEthiopian(to) }
}
