import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuthAndRole } from '@/lib/api-helpers'
import { receptionMayPrepareForms } from '@/lib/clinic-access'
import { inlineClinicAssets } from '@/lib/clinical-forms/inline-assets'
import { loadPrescriptionPaper } from '@/lib/clinical-forms/load-prescription-paper'
import { renderPrescriptionPaperHtml } from '@/lib/clinical-forms/prescription-paper'
import { emailService } from '@/lib/services/email.service'
import { resolveClinicName } from '@/lib/branding'

const schema = z.object({ email: z.email() })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId, user } = await requireAuthAndRole(['ADMIN', 'DOCTOR', 'RECEPTIONIST'])
  if (error || !hospitalId || !user)
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await receptionMayPrepareForms(user.role, hospitalId)))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  try {
    const { email } = schema.parse(await request.json())
    const { id } = await params
    const paper = await loadPrescriptionPaper(id, hospitalId)
    if (!paper) return NextResponse.json({ error: 'Prescription not found' }, { status: 404 })
    const html = renderPrescriptionPaperHtml(paper.data, paper.clinic, { digital: true })
    await emailService.sendEmail({
      hospitalId,
      patientId: paper.prescription.patientId,
      to: email,
      subject: `${paper.data.prescriptionNo} — Prescription`,
      body: `<p>Dear ${paper.data.patient.fullName},</p><p>Your prescription from ${resolveClinicName(paper.clinic.name)} is attached. Open it to review or print.</p>`,
      attachments: [
        {
          filename: `${paper.data.prescriptionNo}.html`,
          content: inlineClinicAssets(html),
          contentType: 'text/html; charset=utf-8',
        },
      ],
    })
    return NextResponse.json({ success: true })
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : 'Failed to email prescription' },
      { status: 500 }
    )
  }
}
