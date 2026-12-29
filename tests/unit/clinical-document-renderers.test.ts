import { describe, expect, it } from 'vitest'

import { inlineClinicAssets } from '@/lib/clinical-forms/inline-assets'
import { renderMedicalCertificateHtml } from '@/lib/clinical-forms/medical-certificate'
import { renderPrescriptionPaperHtml } from '@/lib/clinical-forms/prescription-paper'
import {
  CLINIC_PRINTABLES,
  isClinicPrintableAllowedForClinic,
  renderClinicPrintableHtml,
} from '@/lib/clinical-forms/clinic-printables'

const clinic = {
  name: 'D/R Lemlem Special Dental Clinic',
  city: 'Addis Ababa',
  phone: '+251911234567',
}

describe('clinical document renderers', () => {
  it.each(Object.keys(CLINIC_PRINTABLES) as Array<keyof typeof CLINIC_PRINTABLES>)(
    'renders the %s clinic printable with clinic branding and print controls',
    (template) => {
      const html = renderClinicPrintableHtml(template, clinic)

      if (template !== 'laboratory-order' && template !== 'dr-addis-consult-form')
        expect(html).toContain('D/R Lemlem Special Dental Clinic')
      expect(html).toContain(CLINIC_PRINTABLES[template])
      expect(html).toContain('window.print()')
      if (template === 'berhanu-orthodontic-guidance') {
        expect(html).toContain('ጥርስ ከተነቀለ በኋላ የሚደረጉ ጥንቃቄዎች')
        expect(html).not.toContain('<img class="patient-guide-image"')
      } else if (template === 'berhanu-pre-treatment-notice') {
        expect(html).toContain('ጥርስ ከማስነቀልዎ በፊት')
        expect(html).not.toContain('<img class="patient-guide-image"')
      } else if (template === 'megenagna-treatment-consent') {
        expect(html).toContain('የጥርስ ህክምና ውል ስምምነት')
        expect(html).not.toContain('<img src="/assets/megenagna')
      } else if (template === 'megenagna-medical-history') {
        expect(html).toContain('በታካሚ የሚሞላ ስምምነት')
        expect(html).toContain('ስኳር ህመም')
        expect(html).toContain('ሪቴይነር')
      } else if (template === 'dr-addis-consult-form') {
        expect(html).toContain('Dental Consult  Form')
        expect(html).toContain('/assets/dr-addis-logo.png')
      } else if (template === 'cash-sales-attachment') {
        expect(html).toContain('MRC CFF00006511')
        expect(html).toContain('ATTACHMENT')
        expect(html).toContain('@page{size:A5 portrait')
      } else {
        expect(html).toContain('/api/tenant-branding/logo')
      }
    }
  )

  it('keeps clinic-specific printables isolated to their intended clinic', () => {
    expect(
      isClinicPrintableAllowedForClinic(
        'megenagna-treatment-consent',
        'Megenagna Speciality Dental Clinic'
      )
    ).toBe(true)
    expect(
      isClinicPrintableAllowedForClinic(
        'megenagna-treatment-consent',
        'Dr Berhanu Belta Specialty Dental Clinic'
      )
    ).toBe(false)
    expect(
      isClinicPrintableAllowedForClinic(
        'berhanu-pre-treatment-notice',
        'Megenagna Speciality Dental Clinic'
      )
    ).toBe(false)
    expect(isClinicPrintableAllowedForClinic('consent', 'Any Dental Clinic')).toBe(true)
    expect(isClinicPrintableAllowedForClinic('consent', 'Dr Addis Speciality Clinic')).toBe(false)
  })

  it('keeps other clinic fiscal details off the Megenagna cash sales attachment', () => {
    const other = renderClinicPrintableHtml(
      'cash-sales-attachment',
      { name: 'Megnagna speciality dental clinic' },
      '001'
    )
    expect(other).not.toContain('CFF00006511')
    expect(other).not.toContain('ወረዳ 09')
    const berhanu = renderClinicPrintableHtml(
      'cash-sales-attachment',
      { name: 'Dr Berhanu Belta Specialty Dental Clinic' },
      '001'
    )
    expect(berhanu).toContain('CFF00006511')
    expect(berhanu).toContain('ወረዳ 09')
  })

  it('numbers cash sales attachments from the supplied sequence and omits the clinic name from lab orders', () => {
    expect(renderClinicPrintableHtml('cash-sales-attachment', clinic, '001')).toContain(
      '<strong>001</strong>'
    )
    expect(renderClinicPrintableHtml('cash-sales-attachment', clinic, '014')).toContain(
      '<strong>014</strong>'
    )
    const lab = renderClinicPrintableHtml('laboratory-order', clinic)
    expect(lab).not.toContain('Lemlem')
    expect(lab).not.toContain('Name of clinic')
  })

  it('preserves the supplied clinic identity instead of substituting another clinic', () => {
    const html = renderMedicalCertificateHtml(
      {
        certificateNo: 'MC-2026-0001',
        patientId: 'patient-1',
        patientFullName: 'Abebe Kebede',
        cardNo: 'PAT202600001',
        examinedAt: '2026-08-20',
        dentalDiagnosis: 'Acute apical abscess',
        recommendation: 'Rest and return for review.',
        physicianName: 'Dr Selam Abebe',
      },
      { ...clinic, name: 'Sunny Smile Speciality Cinic', nameAm: 'በርሃኑ <script>' }
    )

    expect(html).not.toMatch(/dentix/i)
    expect(html).toContain('Sunny Smile Speciality Cinic')
    expect(html).not.toContain('ለምለም')
    expect(html).toContain('በርሃኑ &lt;script&gt;')
  })

  it('renders a printable medical certificate with leave dates and doctor details', () => {
    const html = renderMedicalCertificateHtml(
      {
        certificateNo: 'MC-2026-0001',
        patientId: 'patient-1',
        patientFullName: 'Abebe Kebede',
        cardNo: 'PAT202600001',
        examinedAt: '2026-08-20',
        dentalDiagnosis: 'Acute apical abscess',
        recommendation: 'Rest and return for review.',
        leaveFrom: '2026-08-20',
        leaveTo: '2026-08-22',
        physicianName: 'Dr Selam Abebe',
      },
      clinic
    )

    expect(html).toContain('D/R Lemlem Special Dental Clinic')
    expect(html).toContain('Medical Certificate')
    expect(html).toContain('MC-2026-0001')
    expect(html).toContain('Rest Recommendation')
    expect(html).toContain('Fit for work')
    expect(html).toContain('Dr Selam Abebe')
    expect(html).toContain('@page{size:A5 portrait')
  })

  it('renders the supplied prescription-paper structure and medication grid', () => {
    const html = renderPrescriptionPaperHtml(
      {
        prescriptionNo: 'RX20260001',
        createdAt: '2026-08-20T08:00:00.000Z',
        patient: { fullName: 'Abebe Kebede', patientId: 'PAT1', age: '32', sex: 'MALE' },
        diagnosis: 'Post-extraction pain',
        medications: [
          {
            name: 'Amoxicillin 500 mg capsule',
            dosage: '500 mg',
            frequency: 'TID',
            duration: '5 days',
            quantity: '15',
          },
        ],
        prescriber: { name: 'Dr Selam Abebe', registration: 'DDS-123' },
      },
      clinic
    )

    expect(html).toContain('Prescription Paper')
    expect(html).toContain('Treatment given&nbsp; (Drug Name, Strength,')
    expect(html).toContain('Price of each item')
    expect(html).toContain('Amoxicillin 500 mg capsule')
    expect(html).toContain('Prescriber’s')
    expect(html).toContain('Dispenser’s')
    expect(html.match(/PRESCRIPTION PAPER/g)).toHaveLength(1)
    expect(html).not.toContain('12&nbsp; VRA')
    expect(html).toContain('No RX20260001')
  })

  it('keeps a tooth fallback behind a configured clinic logo', () => {
    const html = renderMedicalCertificateHtml(
      {
        certificateNo: 'MC-1',
        patientId: 'patient-1',
        patientFullName: 'Abebe Kebede',
        cardNo: 'PAT1',
        examinedAt: '2026-08-20',
        dentalDiagnosis: 'Review',
        recommendation: 'Rest',
        physicianName: 'Doctor',
      },
      { ...clinic, logo: '/api/uploads/clinic/logo.png' }
    )

    expect(html).toContain('class="logo-wrap"')
    expect(html).toContain('class="tooth-logo"')
    expect(html).toContain('src="/api/tenant-branding/logo"')
    expect(html).not.toContain('src="/api/uploads/clinic/logo.png"')
    expect(html).toContain('onerror="this.remove()"')
  })

  it('escapes clinical values before inserting them into document HTML', () => {
    const html = renderMedicalCertificateHtml(
      {
        certificateNo: 'MC-1',
        patientId: 'patient-1',
        patientFullName: '<script>alert(1)</script>',
        cardNo: 'PAT1',
        examinedAt: '2026-08-20',
        dentalDiagnosis: 'Pain & swelling',
        recommendation: 'Rest',
        physicianName: 'Doctor',
      },
      clinic
    )

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('Pain &amp; swelling')
  })

  it('prints Melody certificate and prescription on its own layout, and no other clinic does', () => {
    const melody = {
      ...clinic,
      name: 'Melody Special Dental Clinic',
      phone: '+251922007800',
      address: '4 Kilo',
    }
    const certificate = {
      certificateNo: 'MC-1',
      patientId: 'p1',
      patientFullName: 'Abebe Kebede',
      cardNo: 'PAT1',
      examinedAt: '2026-12-08',
      dentalDiagnosis: 'Pulpitis',
      recommendation: 'Root canal',
      leaveFrom: '2026-12-08',
      leaveTo: '2026-12-09',
      physicianName: 'Dr Selam',
    }
    const rx = {
      prescriptionNo: 'RX1',
      createdAt: '2026-12-08T08:00:00.000Z',
      patient: { fullName: 'Abebe Kebede', patientId: 'PAT1' },
      medications: [
        { name: 'Amoxicillin', dosage: '500 mg', frequency: 'TID', duration: '5 days' },
      ],
      prescriber: { name: 'Dr Selam' },
    }
    const cert = renderMedicalCertificateHtml(certificate, melody)
    expect(cert).toContain('/assets/melody-logo-bw.png')
    expect(cert).toContain('MEDICAL CERTIFICATE')
    expect(cert).toContain('Pulpitis')
    expect(cert).toContain('Root canal')
    const paper = renderPrescriptionPaperHtml(rx, melody)
    expect(paper).toContain('/assets/melody-logo-bw.png')
    expect(paper).toContain('Total price')
    expect(paper).toContain('Amoxicillin')
    expect(renderMedicalCertificateHtml(certificate, clinic)).not.toContain('melody-logo')
    expect(renderPrescriptionPaperHtml(rx, clinic)).not.toContain('melody-logo')
  })

  it('prints the Melody consent with its logo, name and phone, keeping the standard wording', () => {
    const melody = { name: 'Melody Special Dental Clinic', phone: '+251911000000' }
    const html = renderClinicPrintableHtml('consent', melody)
    expect(html).toContain('/assets/melody-logo-bw.png')
    expect(html).toContain('Melody Special Dental Clinic')
    expect(html).toContain('+251 922 007 800')
    expect(html).not.toContain('+251911000000')
    expect(html).toContain('Patient Treatment Consent')
    expect(renderClinicPrintableHtml('consent', clinic)).not.toContain('melody-logo')
  })

  it('keeps the Melody prescription paper wording exactly as printed on the clinic form', () => {
    const html = renderPrescriptionPaperHtml(
      {
        prescriptionNo: 'RX1',
        createdAt: '2026-12-08T08:00:00.000Z',
        patient: { fullName: 'Abebe Kebede', patientId: 'PAT1' },
        medications: [],
        prescriber: { name: 'Dr Selam' },
      },
      { name: 'Melody Special Dental Clinic' }
    )
    for (const text of [
      'Tel:- 0922007800 - 0913089135',
      'Addreaa :- 4 kilo next to Arada sub city MHM Real state and mall 5th Floor.',
      "Name of Petient's",
      'Diagnosis, if not ICD',
      'Total price',
    ])
      expect(html).toContain(text)
    expect(html.match(/Prescriber&#039;s|Prescriber's/g)).toHaveLength(2)
    expect(html.match(/<tr style/g)).toHaveLength(12)
    expect(html).not.toContain('Dispenser')
  })

  const baseCertificate = {
    certificateNo: 'MC-2026-0001',
    patientId: 'patient-1',
    patientFullName: 'Abebe Kebede',
    cardNo: 'PAT202600001',
    examinedAt: '2026-08-20',
    dentalDiagnosis: 'Acute apical abscess',
    recommendation: 'Rest and return for review.',
    physicianName: 'Dr Selam Abebe',
  }

  it('prints the Dr Addis consult form and certificate as the clinic wrote them, for that clinic only', () => {
    const addis = { name: 'Dr Addis Speciality Clinic' }
    expect(isClinicPrintableAllowedForClinic('dr-addis-consult-form', addis.name)).toBe(true)
    expect(isClinicPrintableAllowedForClinic('dr-addis-consult-form', clinic.name)).toBe(false)
    const form = renderClinicPrintableHtml('dr-addis-consult-form', addis)
    expect(form).toContain('Dr Addis speciallity Dental clinic')
    expect(form).toContain('Are You Currently Expriancing Any Dental Pain?')
    expect(form).toContain('/assets/dr-addis-watermark.jpg')
    const certificate = renderMedicalCertificateHtml(
      { ...baseCertificate, patientFullName: 'Abebe Kebede', certificateNo: 'MC-7' },
      addis
    )
    expect(certificate).toContain('Dr Addis speciallity Dental Care Center')
    expect(certificate).toContain('Medical Certeficate')
    expect(certificate).toContain('Abebe Kebede')
    expect(certificate.match(/Dr Addis speciallity Dental Care Center/g)).toHaveLength(2)
    const other = renderMedicalCertificateHtml(baseCertificate, clinic)
    expect(other).not.toContain('dr-addis')
    expect(other).not.toContain('speciallity')
  })

  it('puts the Dr Addis stamp and signature on the softcopy only, never on the printable', () => {
    const addis = { name: 'Dr Addis Speciality Clinic' }
    const rx = {
      prescriptionNo: 'RX-1',
      createdAt: new Date('2026-12-12'),
      diagnosis: '',
      patient: { fullName: 'Abebe Kebede', patientId: 'P1' },
      prescriber: { name: 'Dr X' },
      medications: [],
    } as unknown as Parameters<typeof renderPrescriptionPaperHtml>[0]

    // Printable paper: no stamp, no doctor stamp or signature.
    for (const html of [
      renderMedicalCertificateHtml(baseCertificate, addis),
      renderMedicalCertificateHtml(baseCertificate, addis, { digital: false }),
      renderPrescriptionPaperHtml(rx, addis),
      renderPrescriptionPaperHtml(rx, addis, { digital: false }),
    ]) {
      expect(html).not.toContain('dr-addis-stamp')
      expect(html).not.toContain('dr-addis-doctor-stamp')
    }

    // Softcopy (email, PDF, Telegram): both stamps on both certificate copies and on the prescription.
    const certificate = renderMedicalCertificateHtml(baseCertificate, addis, { digital: true })
    expect(certificate.match(/dr-addis-stamp\.png/g)).toHaveLength(2)
    expect(certificate.match(/dr-addis-doctor-stamp\.png/g)).toHaveLength(2)
    const paper = renderPrescriptionPaperHtml(rx, addis, { digital: true })
    expect(paper).toContain('dr-addis-stamp.png')
    expect(paper).toContain('dr-addis-doctor-stamp.png')
    // The stamps are placed on the prescriber block, after its Signature line, and the stamped doctor is the
    // prescriber on both versions.
    expect(paper.indexOf('dr-addis-doctor-stamp.png')).toBeGreaterThan(paper.indexOf('Signature'))
    for (const html of [paper, renderPrescriptionPaperHtml(rx, addis)]) {
      expect(html).toContain('Dr Addisalem Adeyo')
      expect(html).not.toContain('Dr X')
    }

    // No other clinic ever gets them, digital or not.
    for (const digital of [false, true]) {
      expect(renderMedicalCertificateHtml(baseCertificate, clinic, { digital })).not.toContain(
        'dr-addis-stamp'
      )
      expect(renderPrescriptionPaperHtml(rx, clinic, { digital })).not.toContain('dr-addis-stamp')
    }
    expect(renderPrescriptionPaperHtml(rx, clinic)).toContain('Dr X')
  })

  it('embeds public/assets images in emailed documents and leaves other sources alone', () => {
    const html = renderMedicalCertificateHtml(
      baseCertificate,
      { name: 'Dr Addis Speciality Clinic' },
      { digital: true }
    )
    const mailed = inlineClinicAssets(html)
    expect(mailed).toContain('src="data:image/png;base64,')
    expect(mailed).toContain('src="data:image/jpeg;base64,')
    expect(mailed).not.toContain('src="/assets/')
    const other =
      '<img src="/assets/../secret.png"><img src="https://x.test/a.png"><img src="/assets/missing.png">'
    expect(inlineClinicAssets(other)).toBe(other)
  })

  it('prints the Dr Addis prescription like the clinic pad, with its own name and phone', () => {
    const rx = {
      prescriptionNo: 'RX-1',
      createdAt: '2026-12-18',
      diagnosis: 'Abscess',
      patient: { fullName: 'Abebe Kebede', patientId: 'P1', sex: 'MALE', age: '34' },
      prescriber: { name: 'Dr X' },
      medications: [
        {
          name: 'Amoxicillin',
          dosage: '500 mg',
          frequency: 'TID',
          duration: '7 days',
          quantity: '21',
        },
      ],
    } as unknown as Parameters<typeof renderPrescriptionPaperHtml>[0]
    const html = renderPrescriptionPaperHtml(rx, {
      name: 'Dr Addis Speciality Clinic',
      phone: '+251901215757',
    })
    // The pad's own wording, typos included.
    for (const text of [
      'Patient`s Full Name:',
      'Institution Name:',
      'Diagnosis, if not ICD',
      'Prince',
      '(Dispensers',
      'use Only',
      'Registration#',
      'Total Price',
      'Prescriber`s',
      'Dispenser`s',
      'In Patient',
      'Out Patient',
    ])
      expect(html).toContain(text)
    // Addis's name and phone, not another clinic's.
    expect(html).toContain('Dr Addis Speciality Clinic')
    expect(html).toContain('0901 21 57 57')
    expect(html).not.toMatch(/Berhanu|0969 42|0910 10/)
    expect(html).toContain('@page{size:A5 portrait')
    expect(html).toContain('Abebe Kebede')
    expect(html).toContain('Dr Addisalem Adeyo')
    expect(html).not.toContain('dr-addis-stamp')
    expect(
      renderPrescriptionPaperHtml(rx, { name: 'Dr Addis Speciality Clinic' }, { digital: true })
    ).toContain('dr-addis-stamp.png')
    // Without a stored phone the clinic's own number from its stamp is printed.
    expect(renderPrescriptionPaperHtml(rx, { name: 'Dr Addis Speciality Clinic' })).toContain(
      '0901 21 57 57'
    )
  })
})

describe('the sales demo’s printed papers', () => {
  it('carry its own name and nothing of Abiy’s', () => {
    const demo = { name: 'Demo Dental Clinic' }
    const patient = { fullName: 'Sara Kebede', patientId: 'DEMO-003' }
    const prescriber = { name: 'Demo Doctor' }
    const documents = [
      renderPrescriptionPaperHtml(
        { prescriptionNo: 'RX-1', createdAt: '2026-12-29', patient, medications: [], prescriber },
        demo
      ),
      renderMedicalCertificateHtml(
        { patient, issuedAt: '2026-12-29' } as unknown as Parameters<
          typeof renderMedicalCertificateHtml
        >[0],
        demo
      ),
    ]
    for (const html of documents) {
      expect(html).toContain('Demo Dental Clinic')
      expect(html).not.toMatch(/abiy|አቢይ/i)
    }
  })
})
