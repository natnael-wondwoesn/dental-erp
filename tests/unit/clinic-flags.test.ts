import { describe, expect, it } from 'vitest'
import {
  isBtfanaClinicName,
  isGoodNewsClinicName,
  isReceptionFormsPath,
  isDrAddisClinicName,
  isReceptionFormsClinicName,
  isRestrictedReception,
  isRestrictedReceptionApiPath,
  isMelodyClinicName,
  isAbiyClinicName,
  isHiddenSegment,
  restrictedSegments,
  usesAbiyWorkflow,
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

describe('Dr Addis restricted reception', () => {
  it('applies to the receptionist of Dr Addis only', () => {
    expect(isRestrictedReception('RECEPTIONIST', 'Dr Addis Speciality Clinic')).toBe(true)
    expect(isRestrictedReception('ADMIN', 'Dr Addis Speciality Clinic')).toBe(false)
    expect(isRestrictedReception('RECEPTIONIST', 'Melody Special Dental Clinic')).toBe(false)
  })

  it('closes the APIs of modules she has no screen for and keeps the rest open', () => {
    for (const closed of [
      '/api/braces',
      '/api/braces/media/1',
      '/api/crm/leads',
      '/api/communications/sms',
      '/api/loyalty',
      '/api/ai/analyze',
      '/api/reports/x',
      '/api/lab-orders',
      '/api/patients/p1/braces',
      '/api/patients/p1/clinical-chart/c1/print',
    ])
      expect(isRestrictedReceptionApiPath(closed)).toBe(true)
    for (const open of [
      '/api/patients',
      '/api/patients/p1',
      '/api/patients/p1/recalls',
      '/api/appointments',
      '/api/appointments/waitlist',
      '/api/invoices/i1/payments',
      '/api/payment-plans',
      '/api/billing/reports',
      '/api/clinical-forms/medical-certificates/1/email',
      '/api/prescriptions/1/print',
      '/api/staff',
      '/api/procedures',
      '/api/medications',
      '/api/auth/me',
      '/api/braceshare',
    ])
      expect(isRestrictedReceptionApiPath(open)).toBe(false)
  })
})

describe('the sales demo', () => {
  const demo = 'Demo Dental Clinic'

  it('works the way Abiy does for doctors and reception', () => {
    for (const name of [demo, 'D/R Abiy Special Dental Clinic']) {
      expect(usesAbiyWorkflow(name)).toBe(true)
      expect(restrictedSegments('DOCTOR', name)).not.toBeNull()
      expect(restrictedSegments('RECEPTIONIST', name)).not.toBeNull()
    }
    expect(usesAbiyWorkflow('Golden Speciality Dental Clinic')).toBe(false)
  })

  it('hides nothing from its admin and carries none of Abiy’s branding', () => {
    expect(restrictedSegments('ADMIN', demo)).toBeNull()
    for (const segment of ['communications', 'crm', 'sterilization', 'devices'])
      expect(isHiddenSegment('ADMIN', demo, segment)).toBe(false)
    expect(isAbiyClinicName(demo)).toBe(false)
  })
})
