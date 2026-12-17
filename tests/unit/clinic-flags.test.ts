import { describe, expect, it } from 'vitest'
import {
  isBtfanaClinicName,
  isGoodNewsClinicName,
  isReceptionFormsPath,
  isDrAddisClinicName,
  isReceptionFormsClinicName,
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

describe('isReceptionFormsPath', () => {
  it('opens prescriptions only for Good News and Melody reception', () => {
    const name = 'Good News Dental Clinic'
    expect(isReceptionFormsPath('RECEPTIONIST', name, '/prescriptions/new')).toBe(true)
    expect(isReceptionFormsPath('RECEPTIONIST', name, '/billing')).toBe(false)
    expect(
      isReceptionFormsPath('RECEPTIONIST', 'Golden Speciality Dental Clinic', '/prescriptions')
    ).toBe(false)
    expect(isReceptionFormsPath('DOCTOR', name, '/prescriptions')).toBe(false)
    expect(
      isReceptionFormsPath('RECEPTIONIST', 'Melody Special Dental Clinic', '/prescriptions/new')
    ).toBe(true)
    expect(isReceptionFormsPath('RECEPTIONIST', 'Melody Special Dental Clinic', '/billing')).toBe(
      false
    )
  })
})

describe('isMelodyClinicName', () => {
  it('matches only Melody', () => {
    expect(isMelodyClinicName('Melody Special Dental Clinic')).toBe(true)
    expect(isMelodyClinicName('Good News Dental Clinic')).toBe(false)
    expect(isMelodyClinicName(undefined)).toBe(false)
  })
})

describe('isDrAddisClinicName', () => {
  it('matches the Dr Addis clinic name in its usual spellings only', () => {
    expect(isDrAddisClinicName('Dr Addis Speciality Clinic')).toBe(true)
    expect(isDrAddisClinicName('Dr. Addis Specialty Dental Clinic')).toBe(true)
    expect(isDrAddisClinicName('D/R Addis Dental Clinic')).toBe(true)
    expect(isDrAddisClinicName('D/R Abiy Special Dental Clinic')).toBe(false)
    expect(isDrAddisClinicName('Addis Dental Clinic')).toBe(false)
    expect(isDrAddisClinicName(undefined)).toBe(false)
  })
})

describe('isReceptionFormsClinicName', () => {
  it('covers Good News, Melody and Dr Addis only', () => {
    expect(isReceptionFormsClinicName('Dr Addis Speciality Clinic')).toBe(true)
    expect(isReceptionFormsClinicName('Melody Special Dental Clinic')).toBe(true)
    expect(isReceptionFormsClinicName('Good News Dental Clinic')).toBe(true)
    expect(isReceptionFormsClinicName('D/R Abiy Special Dental Clinic')).toBe(false)
  })
})
