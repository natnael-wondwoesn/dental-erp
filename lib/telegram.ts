import { createHash, timingSafeEqual } from 'crypto'

import { decrypt } from '@/lib/encryption'
import { prisma } from '@/lib/prisma'

// Per-clinic Telegram bot. The bot token is stored encrypted in the clinic's Setting table and the
// webhook secret only as a hash, so neither is ever written to a file or log.
export const TELEGRAM_SETTING = {
  token: 'telegram_bot_token',
  secretHash: 'telegram_webhook_secret_hash',
  username: 'telegram_bot_username',
} as const

export function hashSecret(secret: string) {
  return createHash('sha256').update(secret).digest('hex')
}

export function secretsMatch(provided: string, expectedHash: string) {
  const a = Buffer.from(hashSecret(provided))
  const b = Buffer.from(expectedHash)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function telegramConfig(hospitalId: string) {
  const rows = await prisma.setting.findMany({
    where: { hospitalId, key: { in: Object.values(TELEGRAM_SETTING) } },
    select: { key: true, value: true },
  })
  const byKey = Object.fromEntries(rows.map((row) => [row.key, row.value]))
  if (!byKey[TELEGRAM_SETTING.token]) return null
  return {
    token: decrypt(byKey[TELEGRAM_SETTING.token]),
    username: byKey[TELEGRAM_SETTING.username] || null,
  }
}

/** The clinic a webhook call belongs to, found from the secret Telegram echoes back in a header. */
export async function hospitalForWebhookSecret(secret: string) {
  const row = await prisma.setting.findFirst({
    where: { key: TELEGRAM_SETTING.secretHash, value: hashSecret(secret) },
    select: { hospitalId: true },
  })
  return row?.hospitalId ?? null
}

export type TelegramResult = { ok: boolean; blocked?: boolean }

/** Calls the Bot API. Never throws and never puts the token in an error. */
export async function telegramCall(
  token: string,
  method: string,
  body: Record<string, unknown>
): Promise<TelegramResult> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    // 403: the patient blocked the bot or deleted the chat, so reminders there can never arrive.
    return { ok: response.ok, blocked: response.status === 403 }
  } catch {
    return { ok: false }
  }
}

export function sendTelegramMessage(
  token: string,
  chatId: string,
  text: string,
  extra: Record<string, unknown> = {}
) {
  return telegramCall(token, 'sendMessage', { chat_id: chatId, text, ...extra })
}
