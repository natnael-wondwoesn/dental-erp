import { describe, expect, it } from 'vitest'
import {
  emptyGoldenOrthoCard,
  goldenAssessmentDate,
  LOWER_TEETH,
  MULTI_FIELDS,
  normalizeGoldenOrthoCard,
  parseGoldenOrthoCard,
  RADIO_FIELDS,
  serializeGoldenOrthoCard,
  UPPER_TEETH,
} from '@/lib/golden-ortho-card'

const png = 'data:image/png;base64,iVBORw0KGgo='

describe('Golden orthodontic examination card', () => {
  it('starts empty: nothing is ticked or filled in for the doctor', () => {
    const card = emptyGoldenOrthoCard()
    expect(Object.values(card).every((v) => (Array.isArray(v) ? v.length === 0 : v === ''))).toBe(
      true
    )
    expect(normalizeGoldenOrthoCard(card)).toBeNull()
    expect(serializeGoldenOrthoCard({})).toBeNull()
  })

  it('has the paper card tooth rows: 18-11 | 21-28 above, 48-41 | 31-38 below', () => {
    expect(UPPER_TEETH.join(' ')).toBe('18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28')
    expect(LOWER_TEETH.join(' ')).toBe('48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38')
  })

  it('keeps the options printed on the card, in the printed order', () => {
    expect(RADIO_FIELDS.profile).toEqual(['Straight', 'Convex', 'Concave'])
    expect(RADIO_FIELDS.molarRight).toEqual(['Class I', 'Class II', 'Class III'])
    expect(RADIO_FIELDS.tonsils).toEqual(['Normal', 'Enlarged', 'Removed'])
    expect(RADIO_FIELDS.cariesActivity).toEqual(['Low', 'Moderate', 'High'])
    expect(MULTI_FIELDS.habits).toEqual([
      'Thumb sucking',
      'Tongue thrust',
      'Mouth breathing',
      'Nail biting',
      'Other',
    ])
    expect(MULTI_FIELDS.radiographs).toHaveLength(8)
  })

  it('drops unknown fields and values that are not on the card', () => {
    const card = normalizeGoldenOrthoCard({
      diagnosis: '  Class II div 1  ',
      profile: 'Convex',
      smileLine: 'Wide',
      habits: ['Nail biting', 'Smoking'],
      teethPresentUpper: ['11', '99'],
      nextAppointmentDate: '2026-12-15',
      injected: '<script>',
    })!
    expect(card.diagnosis).toBe('Class II div 1')
    expect(card.profile).toBe('Convex')
    expect(card.smileLine).toBe('')
    expect(card.habits).toEqual(['Nail biting'])
    expect(card.teethPresentUpper).toEqual(['11'])
    expect(card.nextAppointmentDate).toBe('2026-12-15')
    expect('injected' in card).toBe(false)
  })

  it('limits text length and rejects bad dates and non-PNG signatures', () => {
    const card = normalizeGoldenOrthoCard({
      age: '1234567890',
      nextAppointmentDate: '15/12/2026',
      doctorSignature: 'javascript:alert(1)',
      patientSignature: png,
      diagnosis: 'x',
    })!
    expect(card.age).toBe('123456')
    expect(card.nextAppointmentDate).toBe('')
    expect(card.doctorSignature).toBe('')
    expect(card.patientSignature).toBe(png)
  })

  it('round-trips through the stored JSON and tolerates garbage', () => {
    const json = serializeGoldenOrthoCard({ diagnosis: 'Crowding', overjet: '4' })
    expect(parseGoldenOrthoCard(json)?.overjet).toBe('4')
    expect(parseGoldenOrthoCard('{not json')).toBeNull()
    expect(parseGoldenOrthoCard(null)).toBeNull()
  })

  it('shows saved visit dates in Golden clinic time', () => {
    expect(goldenAssessmentDate('2026-12-02T22:30:00.000Z')).toBe('03/12/2026')
  })
})
