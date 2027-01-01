import { todayIn } from '@/lib/patient-follow-up-context'

export function currentBerhanuInvoiceDay(limitedBilling?: boolean, now = new Date()) {
  if (!limitedBilling) return undefined

  const start = new Date(`${todayIn('Africa/Addis_Ababa', now)}T00:00:00+03:00`)
  return { gte: start, lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) }
}
