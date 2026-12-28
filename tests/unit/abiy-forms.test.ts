import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { inlineClinicAssets } from '@/lib/clinical-forms/inline-assets'
import { renderMedicalCertificateHtml } from '@/lib/clinical-forms/medical-certificate'
import { renderPrescriptionPaperHtml } from '@/lib/clinical-forms/prescription-paper'

const ABIY = { name: 'D/R Abiy Special Dental Clinic' }
const med = (name: string) => ({ name, dosage: '1 tab', frequency: 'BID', duration: '5 days' })
const prescription = {
  prescriptionNo: 'RX-1',
  createdAt: '2026-12-28T09:00:00Z',
  patient: { fullName: 'Test <Patient>', patientId: '02/7471/19', age: '30', woreda: '03' },
  diagnosis: 'Pulpitis',
  medications: [med('Kalmox 625mg'), med('Metronidazole 500mg')],
  prescriber: { name: 'Dr Abiy' },
}
const certificate = {
  certificateNo: 'MC-1',
  patientId: 'p',
  patientFullName: 'Test <Patient>',
  age: '30',
  cardNo: '02/7471/19',
  subCity: 'Bole',
  woreda: '03',
  examinedAt: '2026-12-28',
  dentalDiagnosis: 'Pulpitis',
  recommendation: 'Rest and soft diet',
  physicianName: 'Dr Abiy',
}

describe('Abiy paper forms', () => {
  it('prints the prescription pad as the clinic prints it', () => {
    const html = renderPrescriptionPaperHtml(prescription, ABIY)
    for (const text of ['PRESECRIPTION PAPER', 'Diyagnosis', 'Kalmox 625mg', '02/7471/19'])
      expect(html).toContain(text)
    expect(html).toContain('Test &lt;Patient&gt;')
    if (process.env.FORMS_OUT)
      writeFileSync(`${process.env.FORMS_OUT}/rx.html`, inlineClinicAssets(html))
  })

  it('continues a long prescription on another sheet', () => {
    const many = {
      ...prescription,
      medications: Array.from({ length: 12 }, (_, i) => med(`Drug ${i}`)),
    }
    const html = renderPrescriptionPaperHtml(many, ABIY)
    expect(html.match(/class="sheet rx"/g)).toHaveLength(2)
    expect(html).toContain('Drug 11')
  })

  it('prints two certificate copies with the prescription paper logo', () => {
    const html = renderMedicalCertificateHtml(certificate, ABIY)
    expect(html.match(/abiy-logo\.png/g)).toHaveLength(2)
    expect(html.match(/MEDICAL CERTIFICATE/g)).toHaveLength(2)
    expect(inlineClinicAssets(html)).toContain('href="data:image/png;base64,')
    if (process.env.FORMS_OUT)
      writeFileSync(`${process.env.FORMS_OUT}/cert.html`, inlineClinicAssets(html))
  })

  it('leaves other clinics on their own forms', () => {
    const other = { name: 'Dr Berhanu Belta Dental Clinic' }
    expect(renderMedicalCertificateHtml(certificate, other)).not.toContain('abiy-logo')
    expect(renderPrescriptionPaperHtml(prescription, other)).not.toContain('abiy-logo')
  })
})
