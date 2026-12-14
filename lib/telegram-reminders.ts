import { prisma } from '@/lib/prisma'
import { bookingDateTime } from '@/lib/public-booking'
import { eligibleTenantIds } from '@/lib/saas/server'
import { sendTelegramMessage, telegramConfig, TELEGRAM_SETTING } from '@/lib/telegram'

const DAY_MS = 24 * 60 * 60 * 1000

/** Start of an appointment (Addis Ababa time), or null when its date or time is malformed. */
export function appointmentStart(scheduledDate: Date, scheduledTime: string) {
  return bookingDateTime(scheduledDate.toISOString().slice(0, 10), scheduledTime)
}

/** The reminder goes out once, as soon as the appointment is within the next 24 hours. */
export function isReminderDue(start: Date | null, now: Date) {
  return Boolean(start && start > now && start.getTime() - now.getTime() <= DAY_MS)
}

export function reminderText(clinic: string, phone: string | null, start: Date) {
  const day = start.toLocaleDateString('en-GB', {
    timeZone: 'Africa/Addis_Ababa',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const time = start.toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Addis_Ababa',
    hour: '2-digit',
    minute: '2-digit',
  })
  const call = phone ? `\n☎ ${phone}` : ''
  return `🦷 የቀጠሮ ማስታወሻ / Appointment reminder\n${clinic}\n\n📅 ${day}\n🕐 ${time}\n\nከሰዓቱ ጥቂት ደቂቃዎች ቀደም ብለው ይድረሱ። ለመቀየር ወይም ለመሰረዝ ይደውሉ።\nPlease arrive a few minutes early. To change or cancel, call us.${call}`
}

/**
 * Sends the day-before Telegram reminder for every appointment of a clinic that has a bot, to patients
 * who linked their chat. Runs from the hourly reminder cron; a sent reminder is recorded so it is never repeated.
 */
export async function sendTelegramAppointmentReminders(now = new Date()) {
  const eligible = await eligibleTenantIds(['appointments'])
  const bots = await prisma.setting.findMany({
    where: {
      key: TELEGRAM_SETTING.token,
      ...(eligible ? { hospitalId: { in: eligible } } : {}),
    },
    select: { hospitalId: true },
  })

  let sent = 0
  let failed = 0
  for (const { hospitalId } of bots) {
    const config = await telegramConfig(hospitalId)
    if (!config) continue
    const hospital = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: { name: true, phone: true },
    })
    const appointments = await prisma.appointment.findMany({
      where: {
        hospitalId,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        scheduledDate: {
          gte: new Date(now.getTime() - DAY_MS),
          lte: new Date(now.getTime() + 2 * DAY_MS),
        },
        patient: { telegramChatId: { not: null } },
        reminders: { none: { reminderType: 'TELEGRAM', status: 'SENT' } },
      },
      select: {
        id: true,
        scheduledDate: true,
        scheduledTime: true,
        patientId: true,
        patient: { select: { telegramChatId: true } },
      },
    })
    const optedOut = new Set(
      (
        await prisma.patientCommunicationPreference.findMany({
          where: {
            patientId: { in: appointments.map((a) => a.patientId) },
            appointmentReminders: false,
          },
          select: { patientId: true },
        })
      ).map((p) => p.patientId)
    )

    for (const appointment of appointments) {
      const start = appointmentStart(appointment.scheduledDate, appointment.scheduledTime)
      const chatId = appointment.patient.telegramChatId
      if (!chatId || !start || !isReminderDue(start, now) || optedOut.has(appointment.patientId))
        continue
      const result = await sendTelegramMessage(
        config.token,
        chatId,
        reminderText(hospital?.name ?? 'Clinic', hospital?.phone ?? null, start)
      )
      if (result.ok) {
        await prisma.appointmentReminder.create({
          data: {
            appointmentId: appointment.id,
            reminderType: 'TELEGRAM',
            scheduledFor: now,
            sentAt: now,
            status: 'SENT',
          },
        })
        sent++
      } else {
        failed++
        // The patient blocked the bot: stop trying until they link again.
        if (result.blocked)
          await prisma.patient.updateMany({
            where: { hospitalId, telegramChatId: chatId },
            data: { telegramChatId: null, telegramLinkedAt: null },
          })
      }
    }
  }
  return { clinics: bots.length, sent, failed }
}
