import { describe, expect, it } from 'vitest'
import { parseDiseaseInput } from '@/lib/hms/diseases'
import { STANDARD_DISEASES } from '@/lib/hms/standard-diseases'

describe('standard disease list', () => {
  it('has no duplicate names or codes (a code may be empty)', () => {
    const names = STANDARD_DISEASES.map((d) => d.name)
    expect(new Set(names).size).toBe(names.length)
    const codes = STANDARD_DISEASES.map((d) => d.code).filter(Boolean)
    expect(new Set(codes).size).toBe(codes.length)
  })
  it("starts with the clinic's own paper lines, in the order supplied", () => {
    const paper = STANDARD_DISEASES.filter((d) => d.group === 'paper')
    expect(paper).toHaveLength(11)
    expect(paper[0]).toMatchObject({ code: 'DA09.0', name: 'Pulpitis' })
    expect(paper[10]).toMatchObject({ code: '', name: 'Infected root stumps' })
    expect(STANDARD_DISEASES.slice(0, 11).every((d) => d.group === 'paper')).toBe(true)
  })
  it('every entry is valid for the add-disease API', () => {
    for (const d of STANDARD_DISEASES) {
      expect(parseDiseaseInput({ name: d.name, code: d.code }, true).ok).toBe(true)
    }
  })
})
