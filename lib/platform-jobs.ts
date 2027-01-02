import { prisma } from '@/lib/prisma'

/** Short account and status jobs. They get their own worker lane, so a slow deploy never delays a password reset. */
export const fastJobActions = [
  'STATUS',
  'USER_LIST',
  'USER_CREATE',
  'USER_UPDATE',
  'USER_RESET_PASSWORD',
  'USER_DELETE',
]

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000)

/**
 * Close jobs the worker will never finish. An open job blocks every later job for that clinic,
 * so one lost report would otherwise lock the clinic's controls for good.
 */
export async function expireStaleJobs() {
  const fast = { in: fastJobActions }
  await prisma.platformOperation.updateMany({
    where: {
      OR: [
        { status: 'RUNNING', action: fast, startedAt: { lt: minutesAgo(5) } },
        // Never picked up. Running it later would apply a password nobody was shown.
        { status: 'PENDING', action: fast, createdAt: { lt: minutesAgo(15) } },
        {
          status: 'RUNNING',
          action: { notIn: fastJobActions },
          startedAt: { lt: minutesAgo(60) },
        },
      ],
    },
    data: {
      status: 'FAILED',
      completedAt: new Date(),
      error: 'Timed out: the worker did not report back. Check the clinic, then try again.',
    },
  })
}
