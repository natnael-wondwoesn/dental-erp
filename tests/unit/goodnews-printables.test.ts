import { describe, expect, it } from 'vitest'
import {
  isClinicPrintableAllowedForClinic,
  renderClinicPrintableHtml,
} from '@/lib/clinical-forms/clinic-printables'

const goodNews = 'Good News Speciality Dental Clinic'
const noGuarantee = 'no result was guaranteed'

describe('Good News printables', () => {
  it('keeps consent but not the laboratory order or cash sales attachment', () => {
    expect(isClinicPrintableAllowedForClinic('consent', goodNews)).toBe(true)
    expect(isClinicPrintableAllowedForClinic('laboratory-order', goodNews)).toBe(false)
    expect(isClinicPrintableAllowedForClinic('cash-sales-attachment', goodNews)).toBe(false)
    expect(isClinicPrintableAllowedForClinic('laboratory-order', 'Golden Clinic')).toBe(true)
  })

  it('drops the third consent point for Good News only', () => {
    expect(renderClinicPrintableHtml('consent', { name: goodNews })).not.toContain(noGuarantee)
    expect(renderClinicPrintableHtml('consent', { name: 'Golden Clinic' })).toContain(noGuarantee)
  })
})
