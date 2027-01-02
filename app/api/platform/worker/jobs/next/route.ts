import { NextRequest, NextResponse } from 'next/server'
import { ownerOperationActions } from '@/lib/platform-owner-operations'
import { prisma } from '@/lib/prisma'
import { isWorkerRequestAuthorized, normalizedFeatures } from '@/lib/platform-control'
import { expireStaleJobs, fastJobActions } from '@/lib/platform-jobs'

const CHECK_EVERY_MS = 300
const MAX_WAIT_SECONDS = 15

/** `lane` is absent for workers installed before lanes existed; they take every job. */
function findJob(lane: string | null) {
  return prisma.platformOperation.findFirst({
    where: {
      status: 'PENDING',
      installationId: { not: null },
      ...(lane === 'fast' ? { action: { in: fastJobActions } } : {}),
      ...(lane === 'slow' ? { action: { notIn: fastJobActions } } : {}),
      OR: [
        { installation: { managedByWorker: true } },
        { action: { in: [...ownerOperationActions] } },
      ],
    },
    include: { installation: { include: { product: true, customer: true } } },
    orderBy: { createdAt: 'asc' },
  })
}

export async function GET(request: NextRequest) {
  if (!isWorkerRequestAuthorized(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await expireStaleJobs()
  // Hold the request open until a job arrives, so the worker starts it at once.
  const lane = request.nextUrl.searchParams.get('lane')
  const wait = Math.min(Number(request.nextUrl.searchParams.get('wait')) || 0, MAX_WAIT_SECONDS)
  const deadline = Date.now() + wait * 1000
  let job = await findJob(lane)
  while (!job && Date.now() < deadline && !request.signal.aborted) {
    await new Promise((resolve) => setTimeout(resolve, CHECK_EVERY_MS))
    job = await findJob(lane)
  }
  // A worker that hung up must not claim a job it will never receive.
  if (!job || request.signal.aborted) return new NextResponse(null, { status: 204 })

  const claimed = await prisma.platformOperation.updateMany({
    where: { id: job.id, status: 'PENDING' },
    data: { status: 'RUNNING', startedAt: new Date() },
  })
  if (claimed.count !== 1)
    return NextResponse.json({ error: 'Job already claimed' }, { status: 409 })
  if (!job.installation) {
    await prisma.platformOperation.update({
      where: { id: job.id },
      data: { status: 'FAILED', completedAt: new Date(), error: 'Installation no longer exists' },
    })
    return NextResponse.json({ error: 'Installation no longer exists' }, { status: 409 })
  }

  return NextResponse.json({
    id: job.id,
    action: job.action,
    ...(ownerOperationActions.includes(job.action as (typeof ownerOperationActions)[number])
      ? { request: job.request, requestedById: job.requestedById }
      : {}),
    installation: {
      id: job.installation.id,
      slug: job.installation.slug,
      hostname: job.installation.hostname,
      composeProject: job.installation.composeProject,
      version: job.installation.version,
      productKey: job.installation.product.key,
      customerName: job.installation.customer.name,
      features: normalizedFeatures(job.installation.features),
    },
  })
}
