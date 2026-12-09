import { describe, expect, it } from 'vitest'

import { isSharedDatabase, sharedDatabasePeers } from '@/lib/platform-validation'

describe('shared database marker', () => {
  it('is set only by an explicit boolean feature', () => {
    expect(isSharedDatabase({ sharedDatabase: true })).toBe(true)
    expect(isSharedDatabase({ sharedDatabase: 'true' })).toBe(false)
    expect(isSharedDatabase({ handwrittenDiagnosis: true })).toBe(false)
    expect(isSharedDatabase(null)).toBe(false)
  })

  it('lists only the other shared installations of the same product', () => {
    const a = { id: 'a', productId: 'physio' }
    const b = { id: 'b', productId: 'physio' }
    const other = { id: 'c', productId: 'dental' }
    expect(sharedDatabasePeers([a, b, other], a)).toEqual([b])
  })
})
