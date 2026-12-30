import { describe, expect, it } from 'vitest'
import { dentalHistoryRows, parseDentalHistory, serializeDentalHistory } from '@/lib/dental-history'
import { parseAssessmentInput } from '@/lib/patient-assessment'

describe('dental history ticks', () => {
  it('stores only known boxes and options, and reads them back', () => {
    const stored = serializeDentalHistory({
      drugAllergy: true,
      giProblem: 'yes',
      mobileTeeth: ['2nd Degree', '9th Degree'],
      dentalCaries: ['III', 'I'],
      injected: 'x',
    })
    expect(stored).not.toContain('injected')
    expect(dentalHistoryRows(parseDentalHistory(stored)!)).toEqual([
      ['Medical History', 'Drug Allergy'],
      ['Mobile Teeth', '2nd Degree'],
      ['Dental Caries', 'Class I, Class III'],
    ])
  })

  it('is null when nothing is ticked, and ignores other cards', () => {
    expect(serializeDentalHistory({ drugAllergy: false })).toBeNull()
    expect(serializeDentalHistory(undefined)).toBeNull()
    expect(parseDentalHistory('{"kind":"other"}')).toBeNull()
    expect(parseDentalHistory('not json')).toBeNull()
  })

  it('lets an assessment be saved with ticks alone', () => {
    expect(parseAssessmentInput({}, true).ok).toBe(true)
    expect(parseAssessmentInput({}).ok).toBe(false)
  })
})
