import { describe, expect, it } from 'vitest'

import { appointmentStart, isReminderDue, reminderText } from '@/lib/telegram-reminders'

const now = new Date('2026-12-14T06:00:00.000Z') // 09:00 in Addis Ababa

describe('Telegram appointment reminders', () => {
  it('reads an appointment start in Addis Ababa time', () => {
    const start = appointmentStart(new Date('2026-12-15T00:00:00.000Z'), '10:30')
    expect(start?.toISOString()).toBe('2026-12-15T07:30:00.000Z')
    expect(appointmentStart(new Date('2026-12-15T00:00:00.000Z'), 'soon')).toBeNull()
  })

  it('is due once the appointment is within the next 24 hours, and not before', () => {
    expect(isReminderDue(new Date('2026-12-15T05:59:00.000Z'), now)).toBe(true)
    expect(isReminderDue(new Date('2026-12-15T06:00:00.000Z'), now)).toBe(true)
    expect(isReminderDue(new Date('2026-12-15T06:01:00.000Z'), now)).toBe(false)
    expect(isReminderDue(new Date('2026-12-14T06:00:00.000Z'), now)).toBe(false) // already started
    expect(isReminderDue(null, now)).toBe(false)
  })

  it('writes a bilingual reminder with the clinic, local day and time, and phone', () => {
    const text = reminderText(
      'Melody Special Dental Clinic',
      '+251922007800',
      new Date('2026-12-15T07:30:00.000Z')
    )
    expect(text).toContain('Melody Special Dental Clinic')
    expect(text).toContain('Tue, 15 Dec 2026')
    expect(text).toContain('10:30')
    expect(text).toContain('Appointment reminder')
    expect(text).toContain('የቀጠሮ ማስታወሻ')
    expect(text).toContain('+251922007800')
  })
})
