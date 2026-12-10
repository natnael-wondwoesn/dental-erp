import { describe, expect, it } from 'vitest'

import { isLoginBlocked, recordLoginFailure, clearLoginFailures } from '@/lib/login-throttle'

describe('login throttle', () => {
  it('counts every format of one phone number as the same sign-in identity', () => {
    const ip = '203.0.113.7'
    const formats = ['0922007800', '+251922007800', '251922007800', '+251 922 007 800', '922007800']
    formats.forEach((format) => recordLoginFailure(format, ip))
    // Five failures spread across formats block all of them, so formats cannot be rotated to guess more.
    expect(formats.every((format) => isLoginBlocked(format, ip))).toBe(true)
    clearLoginFailures('+251922007800', ip)
    expect(formats.some((format) => isLoginBlocked(format, ip))).toBe(false)
  })

  it('keeps emails case-insensitive and separate from phone numbers', () => {
    const ip = '203.0.113.8'
    for (let i = 0; i < 5; i += 1) recordLoginFailure(i % 2 ? 'A@x.com' : 'a@x.com', ip)
    expect(isLoginBlocked('A@X.COM', ip)).toBe(true)
    expect(isLoginBlocked('0922007800', ip)).toBe(false)
  })
})
