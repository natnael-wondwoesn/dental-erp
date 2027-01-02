// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
const mock = vi.hoisted(() => ({ find: vi.fn(), updateMany: vi.fn() }))
vi.mock('@/lib/platform-control', () => ({
  isWorkerRequestAuthorized: () => true,
  normalizedFeatures: () => ({}),
}))
vi.mock('@/lib/prisma', () => ({
  prisma: { platformOperation: { findFirst: mock.find, updateMany: mock.updateMany } },
}))
import { GET } from '@/app/api/platform/worker/jobs/next/route'

const url = 'https://control.example.com/api/platform/worker/jobs/next'
const job = {
  id: 'job-a',
  action: 'USER_RESET_PASSWORD',
  request: {},
  requestedById: 'owner-a',
  installation: { id: 'install-a', product: { key: 'dental-erp' }, customer: { name: 'A' } },
}
beforeEach(() => {
  vi.resetAllMocks()
  mock.updateMany.mockResolvedValue({ count: 1 })
  mock.find.mockResolvedValue(null)
})

it('hands over a job that arrives while the worker is waiting', async () => {
  mock.find.mockResolvedValueOnce(null).mockResolvedValueOnce(job)
  const response = await GET(new NextRequest(`${url}?lane=fast&wait=5`))
  expect((await response.json()).id).toBe('job-a')
  expect(mock.find).toHaveBeenCalledTimes(2)
})

it('keeps account jobs and slow jobs in separate lanes', async () => {
  await GET(new NextRequest(`${url}?lane=fast`))
  await GET(new NextRequest(`${url}?lane=slow`))
  await GET(new NextRequest(url))
  const [fast, slow, old] = mock.find.mock.calls.map(([query]) => query.where.action)
  expect(fast.in).toContain('USER_RESET_PASSWORD')
  expect(fast.in).not.toContain('DEPLOY')
  expect(slow.notIn).toEqual(fast.in)
  expect(old).toBeUndefined()
})

it('does not claim a job for a worker that hung up', async () => {
  const aborted = AbortSignal.abort()
  mock.find.mockResolvedValue(job)
  const response = await GET(new NextRequest(`${url}?lane=fast&wait=5`, { signal: aborted }))
  expect(response.status).toBe(204)
  expect(mock.updateMany).toHaveBeenCalledTimes(1) // only the stale-job sweep
})

it('closes stuck jobs before looking for work', async () => {
  await GET(new NextRequest(url))
  const sweep = mock.updateMany.mock.calls[0][0]
  expect(sweep.data.status).toBe('FAILED')
  const running = sweep.where.OR[0]
  expect(running.action.in).toContain('USER_LIST')
  expect(Date.now() - running.startedAt.lt.getTime()).toBeGreaterThanOrEqual(5 * 60_000)
})
