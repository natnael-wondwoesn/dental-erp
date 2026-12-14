// Connects a clinic's Telegram bot to its ERP. Runs INSIDE the clinic's app container; the bot token
// arrives on stdin only (JSON), so it is never in a file, a process list or a shell history:
//   printf '%s' '{"slug":"melody","token":"..."}' | docker exec -i -w /app client-melody-app-1 node /tmp/connect-bot.cjs
// It checks the token with Telegram, stores it encrypted in the clinic's Setting table, keeps only a hash
// of a fresh webhook secret, and registers the webhook. Safe to run again (replaces the token and secret).
const { createCipheriv, randomBytes, createHash } = require('node:crypto')

function encryptSetting(plaintext, keyHex) {
  const key = Buffer.from(keyHex, 'hex')
  if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be 64 hex characters')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = cipher.update(plaintext, 'utf8', 'hex') + cipher.final('hex')
  return `${iv.toString('hex')}:${body}:${cipher.getAuthTag().toString('hex')}`
}

async function call(token, method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(15000),
  })
  const data = await response.json().catch(() => ({}))
  if (!data.ok) throw new Error(`Telegram ${method} failed: ${data.description || response.status}`)
  return data.result
}

async function main() {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  try {
    const { slug, token } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'))
    if (!slug || !/^\d+:[\w-]{30,}$/.test(token || ''))
      throw new Error('Expected {"slug","token"} with a valid bot token')
    const hospital = await prisma.hospital.findUnique({ where: { slug }, select: { id: true } })
    if (!hospital) throw new Error('Clinic not found')
    const host = process.env.NEXTAUTH_URL
    if (!/^https:\/\//.test(host || '')) throw new Error('NEXTAUTH_URL is not an https address')

    const me = await call(token, 'getMe')
    const secret = randomBytes(32).toString('hex')
    await call(token, 'setWebhook', {
      url: `${host.replace(/\/$/, '')}/api/telegram/webhook`,
      secret_token: secret,
      allowed_updates: ['message'],
      drop_pending_updates: true,
    })
    const values = {
      telegram_bot_token: encryptSetting(token, process.env.ENCRYPTION_KEY || ''),
      telegram_webhook_secret_hash: createHash('sha256').update(secret).digest('hex'),
      telegram_bot_username: me.username,
    }
    for (const [key, value] of Object.entries(values)) {
      const existing = await prisma.setting.findFirst({ where: { hospitalId: hospital.id, key } })
      if (existing) await prisma.setting.update({ where: { id: existing.id }, data: { value } })
      else
        await prisma.setting.create({
          data: { hospitalId: hospital.id, key, value, category: 'telegram' },
        })
    }
    console.log(
      JSON.stringify({ ok: true, bot: `@${me.username}`, webhook: `${host}/api/telegram/webhook` })
    )
  } finally {
    await prisma.$disconnect()
  }
}

// Required by tests: only export. Run as a file: connect.
if (require.main !== module) module.exports = { encryptSetting }
else
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
