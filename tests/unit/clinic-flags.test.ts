import { describe, expect, it } from 'vitest'
import { isBtfanaClinicName, isGoodNewsClinicName } from '@/lib/clinic-flags'

describe('isBtfanaClinicName', () => {
  it('matches only btFana', () => {
    expect(isBtfanaClinicName('btFana Speciality Dental Clinic')).toBe(true)
    expect(isBtfanaClinicName('Dr Berhanu Belta Specialty Dental Clinic')).toBe(false)
    expect(isBtfanaClinicName(undefined)).toBe(false)
  })
})

describe('isGoodNewsClinicName', () => {
  it('matches only Good News', () => {
    expect(isGoodNewsClinicName('Good News Dental Clinic')).toBe(true)
    expect(isGoodNewsClinicName('Golden Speciality Dental Clinic')).toBe(false)
    expect(isGoodNewsClinicName(undefined)).toBe(false)
  })
})
