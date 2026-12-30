import { describe, expect, it } from 'vitest'
import { buildCentralRegister, centralRegisterAnswers } from '@/lib/hms/central-register'
import { hmsReportToCsv } from '@/lib/hms/csv'
import { assembleHmsReport } from '@/lib/hms/report'

const patient = {
  id: 'a',
  mrn: 'P001',
  name: 'Test One',
  dateOfBirth: null,
  age: 30,
  gender: 'FEMALE' as const,
  registeredOn: '2026-12-30',
  disabilityStatus: '4',
  paymentType: '3',
}

describe('central register', () => {
  it('lists one line per patient per day in Ethiopian dates and totals payment types', () => {
    const register = buildCentralRegister(
      [
        { patientId: 'a', day: '2026-12-30' },
        { patientId: 'a', day: '2026-12-30' },
        { patientId: 'b', day: '2026-12-30' },
      ],
      [patient, { ...patient, id: 'b', mrn: 'P002', paymentType: null }]
    )
    expect(register.rows).toHaveLength(2)
    expect(register.rows[0]).toMatchObject({ sn: 1, date: '21/04/19', age: '30', sex: 'F' })
    expect(register.totals.find((t) => t.label === 'Number of Cash payer')?.count).toBe(1)
    expect(register.noPayment).toBe(1)
  })

  it('writes babies in months or days', () => {
    const at = (dateOfBirth: string) =>
      buildCentralRegister([{ patientId: 'a', day: '2026-12-30' }], [{ ...patient, dateOfBirth }])
        .rows[0].age
    expect(at('2026-09-01')).toBe('3M')
    expect(at('2026-12-20')).toBe('10D')
  })

  it('keeps only known payment codes and does not touch unsent fields', () => {
    expect(centralRegisterAnswers('  ', '9')).toEqual({
      disabilityStatus: null,
      paymentType: null,
    })
    expect(centralRegisterAnswers(undefined, undefined)).toEqual({})
  })

  it('does not let typed text run as a spreadsheet formula', () => {
    const report = assembleHmsReport({
      from: '2026-12-30',
      to: '2026-12-30',
      attendance: [],
      diagnoses: [],
      diseases: [],
      patients: [],
    })
    const register = buildCentralRegister(
      [{ patientId: 'a', day: '2026-12-30' }],
      [{ ...patient, name: '=1+1' }]
    )
    expect(hmsReportToCsv({ ...report, register })).toContain("'=1+1")
  })
})
