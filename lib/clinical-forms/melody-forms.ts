import { resolveClinicName } from '@/lib/branding'
import type { MedicalCertificateClinic, MedicalCertificateData } from './medical-certificate'
import type { PrescriptionPaperData } from './prescription-paper'

// Melody Special Dental Clinic's own pre-printed layouts: black and white, bold
// rounded type, the clinic's one-colour logo. Used only when the clinic name
// matches (see isMelodyClinicName), so no other clinic's forms change.

export const MELODY_LOGO = '/assets/melody-logo-bw.png'

function e(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const baseCss = `@page{size:A5 portrait;margin:6mm}*{box-sizing:border-box}body{margin:0;background:#e9ecef;color:#000;font:600 11px/1.3 'Poppins','Arial Rounded MT Bold',Arial,sans-serif}.toolbar{width:148mm;margin:14px auto 0;display:flex;justify-content:flex-end}.toolbar button{border:0;border-radius:999px;background:#000;color:#fff;padding:10px 18px;font:600 13px system-ui;cursor:pointer}.paper{width:148mm;min-height:210mm;margin:14px auto;padding:8mm 9mm;background:#fff;box-shadow:0 16px 45px #17233c2b}.logo{display:block;width:100%;height:auto}.title{text-align:center;font-weight:800;font-size:14px;letter-spacing:.02em}.title span{border-bottom:1.5px solid #000}.f{display:flex;align-items:flex-end;gap:2mm;min-height:7mm}.f label{white-space:nowrap;font-weight:800}.v{flex:1;min-height:5mm;border-bottom:1.3px solid #000;padding:0 1mm .6mm;font-weight:500;overflow-wrap:anywhere}.print-id{text-align:center;color:#667085;font:7px Arial,sans-serif;margin-top:3mm}@media print{html,body{width:148mm;background:#fff}.toolbar,.print-id{display:none}.paper{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}`

function field(label: string, value?: string) {
  return `<div class="f"><label>${label}</label><span class="v">${e(value)}</span></div>`
}

/** A label followed by a value that runs over `lines` ruled lines. */
function ruled(label: string, value: string | undefined, lines: number) {
  return `<div class="ruled" style="min-height:${lines * 9}mm"><label>${label}</label> ${e(value)}</div>`
}

function page(title: string, extraCss: string, body: string, id: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(id)} — ${e(title)}</title><style>${baseCss}${extraCss}</style></head><body><div class="toolbar"><button onclick="window.print()">Print</button></div><main class="paper">${body}<div class="print-id">${e(id)}</div></main></body></html>`
}

export function renderMelodyCertificateHtml(
  data: MedicalCertificateData,
  _clinic: MedicalCertificateClinic
) {
  const diagnosis = [data.dentalDiagnosis, data.medicalDiagnosis].filter(Boolean).join(' — ')
  const leave = [data.leaveFrom, data.leaveTo].filter(Boolean).join(' to ')
  const css = `.head-fields{width:62mm;margin:6mm 0 0 auto}.title{margin:14mm 0 8mm;font-size:15px}.ruled{line-height:9mm;font-weight:500;background:repeating-linear-gradient(transparent 0 calc(9mm - 1.3px),#000 calc(9mm - 1.3px) 9mm);overflow-wrap:anywhere}.ruled label{font-weight:800}.sign{width:70mm;margin:22mm 0 0 auto}.sign .f{margin-top:0}.doctor{font:500 9px/1.3 Arial,sans-serif;text-align:right}`
  const body = `<img class="logo" src="${MELODY_LOGO}" alt="Melody Special Dental Clinic">
<div class="head-fields">${field('Date', data.examinedAt)}${field('Card no.', data.cardNo)}</div>
<div class="title"><span>MEDICAL CERTIFICATE</span></div>
${field('Patient Name', data.patientFullName)}
${ruled('Diagnosis', diagnosis, 3)}
${ruled('Treatment', data.recommendation, 3)}
${ruled('Leave', leave, 2)}
<div class="sign">${field('Signature')}<div class="doctor">${e(data.physicianName)}${data.physicianQualification ? ` · ${e(data.physicianQualification)}` : ''}${data.physicianRegistration ? ` · ${e(data.physicianRegistration)}` : ''}</div></div>`
  return page('Medical Certificate', css, body, data.certificateNo)
}

export function renderMelodyPrescriptionHtml(
  data: PrescriptionPaperData,
  clinic: MedicalCertificateClinic
) {
  const clinicName = resolveClinicName(clinic.name)
  const date = new Date(data.createdAt).toLocaleDateString('en-GB')
  const p = data.patient
  const rows = Array.from({ length: Math.max(10, data.medications.length) }, (_, i) => {
    const m = data.medications[i]
    const text = m
      ? [
          m.name,
          m.dosage,
          m.frequency,
          m.duration,
          m.quantity ? `Qty ${m.quantity}` : '',
          m.route,
          m.timing,
          m.instructions,
        ]
          .filter(Boolean)
          .join(' · ')
      : ''
    return `<tr><td>${e(text) || '&nbsp;'}</td><td></td></tr>`
  }).join('')
  const css = `.paper{padding:6mm 8mm}.contact{text-align:center;font-weight:800;font-size:11px;margin-top:1mm}.address{text-align:center;font-weight:700;font-size:8.5px}.title{margin:3mm 0 2mm;font-size:12px}.f{min-height:5.2mm;font-size:9px}.f label{font-weight:600}.row{display:flex;gap:4mm}.row .f{flex:1}.checks{display:flex;gap:10mm;margin-left:24mm;font-size:9px}.meds{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:2mm;font:500 8px/1.2 Arial,sans-serif}.meds th,.meds td{border:1.3px solid #000;padding:.8mm 1.2mm;vertical-align:top;overflow-wrap:anywhere}.meds th{text-align:left;font:700 8.5px/1.25 'Poppins',Arial,sans-serif}.meds th:nth-child(2){width:28%}.meds tbody tr{height:6.3mm}.meds .total td{text-align:right;font-weight:700}.sigs{display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-top:4mm;font-size:9px}.sigs b{display:block;text-align:center;margin-bottom:1mm}.sigs .f{min-height:4.6mm}`
  const body = `<img class="logo" src="${MELODY_LOGO}" alt="Melody Special Dental Clinic">
<div class="contact">Tel:- ${e([clinic.phone, clinic.alternatePhone].filter(Boolean).join(' - '))}</div>${clinic.address ? `<div class="address">Address:- ${e(clinic.address)}</div>` : ''}
<div class="title"><span>PRESCRIPTION PAPER</span></div>
<div class="row"><div class="f" style="flex:3"><label>Name of Institution</label><span class="v">${e(clinicName)}</span></div><div class="f"><label style="font-weight:800">Code</label><span class="v"></span></div></div>
<div class="row"><div class="f" style="flex:0 0 74%"><label>Name of Patient</label><span class="v">${e(p.fullName)}</span></div></div>
<div class="row">${field('Sex', p.sex)}${field('Age', p.age)}${field('Weight', p.weight)}</div>
<div class="row">${field('Card no.', p.patientId)}${field('Region', p.region)}${field('Town', p.town)}</div>
<div class="row">${field('Woreda', p.woreda)}${field('Kebele', p.kebele)}${field('House no.', p.houseNo)}</div>
<div class="row">${field('Tell', p.phone)}<div class="checks"><span>inpatient</span><span>outpatient</span></div></div>
<div class="row"><div class="f" style="flex:0 0 66%"><label>Diagnosis, if not ICD</label><span class="v">${e(data.diagnosis)}</span></div><div class="f"><label>Date</label><span class="v">${e(date)}</span></div></div>
<table class="meds"><thead><tr><th>Drug Name, Strength, Dosage Form, Dose frequency, Duration, Quantity, how to use &amp; other information<br>Rx</th><th>Price<br>(dispensers use only)</th></tr></thead><tbody>${rows}<tr class="total"><td>Total price</td><td></td></tr></tbody></table>
<section class="sigs"><div><b>Prescriber’s</b>${field('Full Name', data.prescriber.name)}${field('Qualification', data.prescriber.qualification)}${field('Registration', data.prescriber.registration)}${field('Signature')}${field('Date')}</div><div><b>Dispenser’s</b>${field('Full Name')}${field('Qualification')}${field('Registration')}${field('Signature')}${field('Date')}</div></section>`
  return page('Prescription Paper', css, body, data.prescriptionNo)
}
