import { ethiopianPhoneAliases, normalizeEthiopianPhone } from '@/lib/public-booking'
import { prisma } from '@/lib/prisma'
import { sendTelegramMessage } from '@/lib/telegram'

// A patient links their chat by sharing their own phone number with the clinic's bot. Messages are
// bilingual (Amharic first) because the patients are.

type Contact = { phone_number?: string; user_id?: number }
export type TelegramUpdate = {
  message?: {
    chat?: { id?: number; type?: string }
    from?: { id?: number }
    text?: string
    contact?: Contact
  }
}

const shareButton = {
  reply_markup: {
    keyboard: [[{ text: '📱 ስልክ ቁጥሬን አጋራ / Share my phone number', request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  },
}
const removeKeyboard = { reply_markup: { remove_keyboard: true } }

export const telegramMessages = {
  start: (clinic: string) =>
    `ሰላም! እኔ የ${clinic} ረዳት ነኝ። የቀጠሮ ማስታወሻ እዚህ እንዲደርስዎ ከታች ያለውን «ስልክ ቁጥሬን አጋራ» ቁልፍ ይጫኑ።\n\nHello! I'm the ${clinic} assistant. To get your appointment reminders here, tap “Share my phone number” below.`,
  linked: `✅ ተጠናቀቀ። ከእያንዳንዱ ቀጠሮ አንድ ቀን በፊት ማስታወሻ እዚህ ይደርስዎታል።\n\n✅ Done. You will get a reminder here the day before each appointment.`,
  notFound: `በዚህ ቁጥር የተመዘገበ ታካሚ አልተገኘም። መጀመሪያ ቀጠሮ ይያዙ ወይም ክሊኒኩን ያግኙ፣ ከዚያ ቁጥርዎን እንደገና ያጋሩ።\n\nWe could not find a patient with this number yet. Please book an appointment first (or call the clinic), then share your number again.`,
  notOwnNumber: `እባክዎ በቁልፉ የራስዎን ስልክ ቁጥር ያጋሩ።\n\nPlease use the button to share your own phone number.`,
  stopped: `ማስታወሻዎች ተቋርጠዋል። እንደገና ለማብራት /start ይላኩ።\n\nReminders are off. Send /start to turn them on again.`,
}

export async function handleTelegramUpdate(
  hospitalId: string,
  token: string,
  update: TelegramUpdate
) {
  const message = update.message
  const chatId = message?.chat?.id
  // Only private chats: a group chat id must never be linked to a patient.
  if (!message || chatId === undefined || message.chat?.type !== 'private') return
  const chat = String(chatId)
  const send = (text: string, extra?: Record<string, unknown>) =>
    sendTelegramMessage(token, chat, text, extra)

  if (message.contact) {
    if (message.contact.user_id !== message.from?.id)
      return void (await send(telegramMessages.notOwnNumber, shareButton))
    const phone = normalizeEthiopianPhone(message.contact.phone_number ?? '')
    const linked = phone
      ? await prisma.patient.updateMany({
          where: { hospitalId, isActive: true, phone: { in: ethiopianPhoneAliases(phone) } },
          data: { telegramChatId: chat, telegramLinkedAt: new Date() },
        })
      : { count: 0 }
    return void (await send(
      linked.count ? telegramMessages.linked : telegramMessages.notFound,
      removeKeyboard
    ))
  }

  const command = message.text?.trim().split(/\s|@/)[0]
  if (command === '/stop') {
    await prisma.patient.updateMany({
      where: { hospitalId, telegramChatId: chat },
      data: { telegramChatId: null, telegramLinkedAt: null },
    })
    return void (await send(telegramMessages.stopped, removeKeyboard))
  }
  const hospital = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { name: true },
  })
  await send(telegramMessages.start(hospital?.name ?? 'clinic'), shareButton)
}
