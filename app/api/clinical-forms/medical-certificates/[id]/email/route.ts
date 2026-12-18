import { brandClinic } from '@/lib/saas/branding'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuthAndRole } from '@/lib/api-helpers'
import { receptionMayPrepareForms } from '@/lib/clinic-access'
import { inlineClinicAssets } from '@/lib/clinical-forms/inline-assets'
import {
  MEDICAL_CERTIFICATE_TEMPLATE_NAME,
  renderMedicalCertificateHtml,
  type MedicalCertificateData,
} from '@/lib/clinical-forms/medical-certificate'
import { prisma } from '@/lib/prisma'
import { emailService } from '@/lib/services/email.service'
import { resolveClinicName } from '@/lib/branding'

const emailSchema = z.object({ email: z.email() })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, hospitalId, user } = await requireAuthAndRole(['ADMIN', 'DOCTOR', 'RECEPTIONIST'])
  if (error || !hospitalId || !user)
    return error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await receptionMayPrepareForms(user.role, hospitalId)))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { id } = await params

  try {
    const { email } = emailSchema.parse(await request.json())
    const submission = await prisma.formSubmission.findFirst({
      where: { id, hospitalId, template: { name: MEDICAL_CERTIFICATE_TEMPLATE_NAME } },
    })
    if (!submission)
      return NextResponse.json({ error: 'Medical certificate not found' }, { status: 404 })

    const clinic = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: {
        name: true,
        logo: true,
        address: true,
        city: true,
        phone: true,
        alternatePhone: true,
        email: true,
        registrationNo: true,
      },
    })
    const data = submission.data as unknown as MedicalCertificateData
    const html = renderMedicalCertificateHtml(
      data,
      await brandClinic(hospitalId, clinic || { name: 'Dental Clinic' }),
      { digital: true }
    )

    await emailService.sendEmail({
      hospitalId,
      patientId: submission.patientId || undefined,
      to: email,
      subject: `${data.certificateNo} — Medical Certificate`,
      body: `<p>Dear ${data.patientFullName},</p><p>Your medical certificate from ${resolveClinicName(clinic?.name)} is attached. Open the attachment to review or print it.</p><p>Certificate: <strong>${data.certificateNo}</strong></p>`,
      attachments: [
        {
          filename: `${data.certificateNo}.html`,
          content: inlineClinicAssets(html),
          contentType: 'text/html; charset=utf-8',
        },
      ],
    })

    return NextResponse.json({ success: true, message: 'Medical certificate emailed successfully' })
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Failed to email medical certificate'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
