import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'
import { TELEGRAM_SETTING } from '@/lib/telegram'

/** GET: the clinic's public bot username, so the booking page can offer Telegram reminders. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const row = await prisma.setting.findFirst({
    where: { key: TELEGRAM_SETTING.username, hospital: { slug, patientPortalEnabled: true } },
    select: { value: true },
  })
  return NextResponse.json({ username: row?.value || null })
}
