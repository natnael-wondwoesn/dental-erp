import { describe, expect, it } from 'vitest'
import { normalizeAbiyExamCard } from '@/lib/abiy-exam-card'
import { parseDentalHistory, serializeDentalHistory } from '@/lib/dental-history'

describe('history ticks kept in a treatment card column', () => {
  it('are told apart from an examination card before it is read', () => {
    const stored = serializeDentalHistory({ rctDone: true })!
    expect(parseDentalHistory(stored)?.rctDone).toBe(true)
    // The exam card reader would also accept these fields, so screens must check ticks first.
    expect(normalizeAbiyExamCard(JSON.parse(stored))).not.toBeNull()
  })
})
