import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  patient: { updateMany: vi.fn() },
  hospital: { findUnique: vi.fn() },
}))
const send = vi.hoisted(() => vi.fn())

vi.mock('@/lib/prisma', () => ({ prisma: db, default: db }))
vi.mock('@/lib/telegram', () => ({ sendTelegramMessage: send }))

const { handleTelegramUpdate, telegramMessages } = await import('@/lib/telegram-link')

const priv = { id: 555, type: 'private' }
const sent = () => send.mock.calls.map((call) => call[2] as string)

describe('Telegram linking', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.hospital.findUnique.mockResolvedValue({ name: 'Melody Special Dental Clinic' })
  })

  it('links every active patient with the shared number, in any phone format', async () => {
    db.patient.updateMany.mockResolvedValue({ count: 1 })
    await handleTelegramUpdate('h1', 'tok', {
      message: {
        chat: priv,
        from: { id: 555 },
        contact: { phone_number: '251922007800', user_id: 555 },
      },
    })
    const call = db.patient.updateMany.mock.calls[0][0]
    expect(call.where).toMatchObject({ hospitalId: 'h1', isActive: true })
    expect(call.where.phone.in).toEqual(['+251922007800', '0922007800', '251922007800'])
    expect(call.data.telegramChatId).toBe('555')
    expect(sent()).toEqual([telegramMessages.linked])
  })

  it('says so when no patient has that number', async () => {
    db.patient.updateMany.mockResolvedValue({ count: 0 })
    await handleTelegramUpdate('h1', 'tok', {
      message: {
        chat: priv,
        from: { id: 555 },
        contact: { phone_number: '0922007800', user_id: 555 },
      },
    })
    expect(sent()).toEqual([telegramMessages.notFound])
  })

  it("refuses a contact that is not the sender's own", async () => {
    await handleTelegramUpdate('h1', 'tok', {
      message: {
        chat: priv,
        from: { id: 555 },
        contact: { phone_number: '0922007800', user_id: 999 },
      },
    })
    expect(db.patient.updateMany).not.toHaveBeenCalled()
    expect(sent()).toEqual([telegramMessages.notOwnNumber])
  })

  it('ignores group chats', async () => {
    await handleTelegramUpdate('h1', 'tok', {
      message: {
        chat: { id: -100, type: 'supergroup' },
        from: { id: 555 },
        contact: { phone_number: '0922007800', user_id: 555 },
      },
    })
    expect(db.patient.updateMany).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('unlinks on /stop and greets on /start', async () => {
    await handleTelegramUpdate('h1', 'tok', {
      message: { chat: priv, from: { id: 555 }, text: '/stop' },
    })
    expect(db.patient.updateMany).toHaveBeenCalledWith({
      where: { hospitalId: 'h1', telegramChatId: '555' },
      data: { telegramChatId: null, telegramLinkedAt: null },
    })
    await handleTelegramUpdate('h1', 'tok', {
      message: { chat: priv, from: { id: 555 }, text: '/start' },
    })
    expect(sent()[1]).toContain('Melody Special Dental Clinic')
    expect(send.mock.calls[1][3].reply_markup.keyboard[0][0].request_contact).toBe(true)
  })
})
