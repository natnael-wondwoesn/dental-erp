import { describe, expect, it } from 'vitest'

import {
  EMPTY_ABIY_EXAM_CARD,
  isAbiyClinic,
  normalizeAbiyExamCard,
  parseAbiyExamCard,
  serializeAbiyExamCard,
} from '@/lib/abiy-exam-card'

describe('Abiy examination card', () => {
  it('an empty card is not saved and nothing is ticked by default', () => {
    expect(serializeAbiyExamCard(EMPTY_ABIY_EXAM_CARD)).toBeNull()
    expect(EMPTY_ABIY_EXAM_CARD.drugAllergy).toBe(false)
    expect(EMPTY_ABIY_EXAM_CARD.mobileTeeth).toEqual([])
    expect(EMPTY_ABIY_EXAM_CARD.dentalCaries).toEqual([])
  })

  it('keeps only the card fields and valid options, and round-trips', () => {
    const saved = serializeAbiyExamCard({
      patientName: ' Sara ',
      sex: 'Female',
      drugAllergy: true,
      giProblem: false,
      mobileTeeth: ['2nd Degree', 'bogus'],
      dentalCaries: ['III', 'VI', 'VII'],
      appointedDate: '2026-12-05',
      extraField: 'dropped',
      diagnosis: 'Pulpitis',
    })
    const card = parseAbiyExamCard(saved)!
    expect(card.patientName).toBe('Sara')
    expect(card.sex).toBe('Female')
    expect(card.drugAllergy).toBe(true)
    expect(card.giProblem).toBe(false)
    expect(card.mobileTeeth).toEqual(['2nd Degree'])
    expect(card.dentalCaries).toEqual(['III', 'VI'])
    expect(card.appointedDate).toBe('2026-12-05')
    expect('extraField' in card).toBe(false)
  })

  it('rejects malformed dates and sex values', () => {
    const card = normalizeAbiyExamCard({ date: '05/12/2026', sex: 'X', diagnosis: 'a' })!
    expect(card.date).toBe('')
    expect(card.sex).toBe('')
  })

  it('recognises Abiy by address or name only', () => {
    expect(isAbiyClinic('abiy.dental.clinic-cms.cc', '')).toBe(true)
    expect(isAbiyClinic('x.example', 'D/R Abiy Special Dental Clinic')).toBe(true)
    expect(isAbiyClinic('drberhanubelta.dental.clinic-cms.cc', 'Dr Berhanu Belta')).toBe(false)
  })
})
