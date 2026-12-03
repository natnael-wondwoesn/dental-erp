import { describe, expect, it } from 'vitest'
import { requiredAge, requiredGender } from '@/lib/hms/registration'

const today = new Date('2026-12-03T00:00:00Z')

describe('requiredAge (HMS clinics)', () => {
  it('accepts a whole number from 0 to 150, as text or number', () => {
    expect(requiredAge('34', undefined, today)).toEqual({ ok: true, age: 34 })
    expect(requiredAge(0, undefined, today)).toEqual({ ok: true, age: 0 })
    expect(requiredAge(150, undefined, today)).toEqual({ ok: true, age: 150 })
  })
  it('refuses a missing, blank, fractional, negative or too large age', () => {
    for (const bad of [undefined, null, '', '  ', '3.5', '-1', 'abc', '151', 200]) {
      expect(requiredAge(bad, undefined, today).ok).toBe(false)
    }
  })
  it('takes the age from the birth date when only that was entered', () => {
    expect(requiredAge('', '1990-12-04', today)).toEqual({ ok: true, age: 35 })
    expect(requiredAge(undefined, '1990-12-03', today)).toEqual({ ok: true, age: 36 })
    expect(requiredAge(undefined, '2030-01-01', today).ok).toBe(false)
  })
  it('keeps the typed age even when a birth date is given', () => {
    expect(requiredAge('40', '1990-12-03', today)).toEqual({ ok: true, age: 40 })
  })
})

describe('requiredGender (HMS clinics)', () => {
  it('accepts Male or Female only', () => {
    expect(requiredGender('MALE')).toEqual({ ok: true, gender: 'MALE' })
    expect(requiredGender('FEMALE')).toEqual({ ok: true, gender: 'FEMALE' })
    for (const bad of [undefined, null, '', 'OTHER', 'male']) {
      expect(requiredGender(bad).ok).toBe(false)
    }
  })
})
