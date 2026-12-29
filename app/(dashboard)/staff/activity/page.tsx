import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ACTIVITY_NOUNS } from '@/lib/activity'
import { getAuthenticatedHospital } from '@/lib/api-helpers'
import { isAbiyClinicName } from '@/lib/clinic-flags'
import { prisma } from '@/lib/prisma'

const VERBS: Record<string, { word: string; style: string }> = {
  ACTIVITY_ADDED: { word: 'added', style: 'bg-green-100 text-green-800' },
  ACTIVITY_CHANGED: { word: 'changed', style: 'bg-amber-100 text-amber-800' },
  ACTIVITY_REMOVED: { word: 'removed', style: 'bg-red-100 text-red-800' },
}
const PAGE = 50
const ZONE = 'Africa/Addis_Ababa'
const day = (date: Date) =>
  date.toLocaleDateString('en-GB', {
    timeZone: ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
const time = (date: Date) =>
  date.toLocaleTimeString('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' })

/** For the clinic's admin: plain sentences saying which account did what, newest first. */
export default async function StaffActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ person?: string; show?: string }>
}) {
  const { user } = await getAuthenticatedHospital()
  if (!user?.hospitalId || user.role !== 'ADMIN') notFound()
  const hospitalId = user.hospitalId
  const clinic = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  if (!isAbiyClinicName(clinic?.name)) notFound()

  const { person, show } = await searchParams
  const take = Math.min(Math.max(Number(show) || PAGE, PAGE), 1000)
  const [people, found] = await Promise.all([
    prisma.user.findMany({
      where: { hospitalId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.auditLog.findMany({
      where: { hospitalId, action: { in: Object.keys(VERBS) }, ...(person && { userId: person }) },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: take + 1,
    }),
  ])
  const entries = found.slice(0, take)
  const days = [...new Set(entries.map((entry) => day(entry.createdAt)))]

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Who did what</h1>
          <p className="text-muted-foreground">Tap a name to see only that person.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/staff">Back to staff</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ id: '', name: 'Everyone' }, ...people].map((item) => (
          <Button
            key={item.id}
            asChild
            size="lg"
            variant={(person || '') === item.id ? 'default' : 'outline'}
          >
            <Link href={item.id ? `/staff/activity?person=${item.id}` : '/staff/activity'}>
              {item.name}
            </Link>
          </Button>
        ))}
      </div>

      {entries.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-lg">Nothing recorded yet.</CardContent>
        </Card>
      )}

      {days.map((label) => (
        <section key={label} className="space-y-2">
          <h2 className="text-lg font-semibold">{label}</h2>
          <Card>
            <CardContent className="divide-y p-0">
              {entries
                .filter((entry) => day(entry.createdAt) === label)
                .map((entry) => (
                  <div key={entry.id} className="flex items-start gap-3 p-4 text-base">
                    <span className="text-muted-foreground w-20 shrink-0">
                      {time(entry.createdAt)}
                    </span>
                    <p>
                      <strong>{entry.user?.name ?? 'Someone'}</strong>{' '}
                      <span
                        className={`rounded px-2 py-0.5 font-medium ${VERBS[entry.action].style}`}
                      >
                        {VERBS[entry.action].word}
                      </span>{' '}
                      {ACTIVITY_NOUNS[entry.entityType] ?? entry.entityType}
                      {entry.newValues ? <strong> — {entry.newValues}</strong> : null}
                    </p>
                  </div>
                ))}
            </CardContent>
          </Card>
        </section>
      ))}

      {found.length > take && (
        <Button asChild variant="outline" className="w-full">
          <Link
            href={`/staff/activity?show=${take + PAGE}${person ? `&person=${person}` : ''}`}
            scroll={false}
          >
            Show older
          </Link>
        </Button>
      )}
    </div>
  )
}
