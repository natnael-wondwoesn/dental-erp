import { NextRequest, NextResponse } from 'next/server'

import { handleTelegramUpdate, type TelegramUpdate } from '@/lib/telegram-link'
import { hospitalForWebhookSecret, telegramConfig } from '@/lib/telegram'

/**
 * POST: Telegram calls this for every message sent to the clinic's bot. It is authenticated by the
 * secret Telegram echoes in a header (set when the webhook was registered). Always answers 200 once
 * the secret is right, because Telegram redelivers anything else.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token')
  const hospitalId = secret ? await hospitalForWebhookSecret(secret) : null
  if (!hospitalId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const config = await telegramConfig(hospitalId)
    if (config)
      await handleTelegramUpdate(hospitalId, config.token, (await req.json()) as TelegramUpdate)
  } catch (error) {
    console.error('Telegram webhook error:', error instanceof Error ? error.message : 'unknown')
  }
  return NextResponse.json({ ok: true })
}
