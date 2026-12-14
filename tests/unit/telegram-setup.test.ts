import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

import { decrypt } from '@/lib/encryption'
import { hashSecret, secretsMatch } from '@/lib/telegram'

const require = createRequire(import.meta.url)
const { encryptSetting } = require('../../ops/telegram/connect-bot.cjs')

describe('Telegram bot setup', () => {
  it('stores the token in the format the app decrypts', () => {
    const key = 'ab'.repeat(32)
    process.env.ENCRYPTION_KEY = key
    expect(decrypt(encryptSetting('123456:ABC-token', key))).toBe('123456:ABC-token')
  })

  it('checks the webhook secret against its stored hash only', () => {
    const hash = hashSecret('s3cret')
    expect(hash).not.toContain('s3cret')
    expect(secretsMatch('s3cret', hash)).toBe(true)
    expect(secretsMatch('other', hash)).toBe(false)
  })
})
