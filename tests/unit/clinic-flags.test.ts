import { describe, expect, it } from 'vitest'
import {
  isBtfanaClinicName,
  isGoodNewsClinicName,
  isGoodNewsReceptionPath,
  isMelodyClinicName,
} from '@/lib/clinic-flags'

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

describe('isGoodNewsReceptionPath', () => {
  it('opens prescriptions only for Good News reception', () => {
    const name = 'Good News Dental Clinic'
    expect(isGoodNewsReceptionPath('RECEPTIONIST', name, '/prescriptions/new')).toBe(true)
    expect(isGoodNewsReceptionPath('RECEPTIONIST', name, '/billing')).toBe(false)
    expect(
      isGoodNewsReceptionPath('RECEPTIONIST', 'Golden Speciality Dental Clinic', '/prescriptions')
    ).toBe(false)
    expect(isGoodNewsReceptionPath('DOCTOR', name, '/prescriptions')).toBe(false)
  })
})

describe('isMelodyClinicName', () => {
  it('matches only Melody', () => {
    expect(isMelodyClinicName('Melody Special Dental Clinic')).toBe(true)
    expect(isMelodyClinicName('Good News Dental Clinic')).toBe(false)
    expect(isMelodyClinicName(undefined)).toBe(false)
  })
})
