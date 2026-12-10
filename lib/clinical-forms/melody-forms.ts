import { resolveClinicName } from '@/lib/branding'
import type { MedicalCertificateClinic, MedicalCertificateData } from './medical-certificate'
import type { PrescriptionPaperData } from './prescription-paper'

// Melody Special Dental Clinic's own pre-printed layouts, reproduced from the clinic's scans: black and
// white, bold rounded type, the clinic's one-colour logo. Used only when the clinic name matches (see
// isMelodyClinicName), so no other clinic's forms change. Wording, including the spellings on the paper
// ("Addreaa", "Petient's"), is deliberately kept as printed.
//
// Everything is positioned in the scan's own coordinates: one form is a 640 x 905 box on an A5 sheet, so a
// printed copy matches the paper. x and y below are scan pixels (y is the text's vertical centre for
// labels and the underline's position for lines).

export const MELODY_LOGO = '/assets/melody-logo-bw.png'

const W = 640
const H = 905

function e(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const px = (n: number) => `calc(var(--u) * ${n})`
const X = (x: number) => `${((x / W) * 100).toFixed(3)}%`
const Y = (y: number) => `${((y / H) * 100).toFixed(3)}%`

/** Text whose left edge is x and vertical centre is y. */
function label(x: number, y: number, text: string, style = '') {
  return `<div class="t" style="left:${X(x)};top:${Y(y)};${style}">${text}</div>`
}

/** Text centred on x. */
function centred(x: number, y: number, text: string, style = '') {
  return `<div class="t c" style="left:${X(x)};top:${Y(y)};${style}">${text}</div>`
}

function rule(x1: number, x2: number, y: number) {
  return `<i class="ln" style="left:${X(x1)};width:${X(x2 - x1)};top:${Y(y)}"></i>`
}

/** A filled-in value sitting on the underline that runs from x1 to x2 at y. */
function value(x1: number, x2: number, y: number, text?: string) {
  return text
    ? `<div class="v" style="left:${X(x1 + 3)};width:${X(x2 - x1 - 3)};top:${Y(y)}">${e(text)}</div>`
    : ''
}

/** A label followed by its underline and the value written on it. */
function field(
  x: number,
  y: number,
  text: string,
  x1: number,
  x2: number,
  lineY: number,
  filled?: string
) {
  return label(x, y, text) + rule(x1, x2, lineY) + value(x1, x2, lineY, filled)
}

const css = `@page{size:A5 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0}body{background:#e9ecef;color:#000;font-family:'Poppins','Arial Rounded MT Bold',Arial,Helvetica,sans-serif}.toolbar{width:148mm;margin:14px auto 0;display:flex;justify-content:flex-end}.toolbar button{border:0;border-radius:999px;background:#000;color:#fff;padding:10px 18px;font:600 13px system-ui;cursor:pointer}.paper{--u:0.23125mm;position:relative;width:148mm;height:210mm;margin:14px auto;background:#fff;box-shadow:0 16px 45px #17233c2b;overflow:hidden;font-size:${px(18)}}.paper>*{position:absolute}.t{white-space:nowrap;line-height:1;transform:translateY(-50%);font-weight:700}.t.c{transform:translate(-50%,-50%)}.ln{height:0;border-top:${px(2.2)} solid #000}.v{transform:translateY(-100%);padding-bottom:${px(2)};line-height:1.1;font-weight:500;font-size:${px(15)};overflow:hidden;white-space:nowrap}.logo{object-fit:fill}.print-id{display:none}@media print{html,body{background:#fff}.toolbar{display:none}.paper{margin:0;box-shadow:none}}`

function page(title: string, extraCss: string, body: string, id: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(id)} — ${e(title)}</title><style>${css}${extraCss}</style></head><body><div class="toolbar"><button onclick="window.print()">Print</button></div><main class="paper">${body}</main></body></html>`
}

function logo(x: number, y: number, w: number, h: number) {
  return `<img class="logo" src="${MELODY_LOGO}" alt="Melody Special Dental Clinic" style="left:${X(x)};top:${Y(y)};width:${X(w)};height:${Y(h)}">`
}

/** A label plus a value that wraps over several underlines (diagnosis, treatment, leave). */
function ruled(
  labelText: string,
  y: number,
  x1: number,
  extraLines: number[],
  text: string | undefined
) {
  const step = 37.5
  const lines = [rule(x1, 598, y + 6), ...extraLines.map((l) => rule(47, 598, l))].join('')
  // Text flows from the label across the lines: line-height equals the line spacing.
  const body = `<div class="ruled" style="left:${X(46)};width:${X(552)};top:${Y(y + 11 - step)};height:${Y(step * (extraLines.length + 1))}"><b>${labelText}</b> ${e(text)}</div>`
  return lines + body
}

export function renderMelodyCertificateHtml(
  data: MedicalCertificateData,
  _clinic: MedicalCertificateClinic
) {
  const diagnosis = [data.dentalDiagnosis, data.medicalDiagnosis].filter(Boolean).join(' — ')
  const leave = [data.leaveFrom, data.leaveTo].filter(Boolean).join(' to ')
  const extra = `.ruled{line-height:${px(37.5)};font-size:${px(15)};font-weight:500;overflow:hidden}.ruled b{font-size:${px(18)};font-weight:700}.title{font-size:${px(21)};text-decoration:underline;text-decoration-thickness:${px(2.2)};text-underline-offset:${px(5)}}`
  const body = [
    logo(10, 33, 595, 135),
    field(380, 237, 'Date', 438, 603, 242, data.examinedAt),
    field(380, 262, 'Card no.', 458, 603, 267, data.cardNo),
    centred(330, 350, '<span class="title">MEDICAL CERTIFICATE</span>'),
    field(46, 405, 'Patient Name', 184, 598, 411, data.patientFullName),
    ruled('Diagnosis', 443, 142, [486, 523], diagnosis),
    ruled('Treatment', 555, 147, [599, 637], data.recommendation),
    ruled('Leave', 663, 105, [707], leave),
    field(260, 792, 'Signature', 373, 598, 797),
  ].join('')
  return page('Medical Certificate', extra, body, data.certificateNo)
}

export function renderMelodyPrescriptionHtml(
  data: PrescriptionPaperData,
  clinic: MedicalCertificateClinic
) {
  const p = data.patient
  const date = new Date(data.createdAt).toLocaleDateString('en-GB')
  const rowCount = 10
  const texts = data.medications.map((m) =>
    [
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
  )
  // The paper has ten rows; anything beyond that is written on the last one rather than off the sheet.
  const rows = Array.from({ length: rowCount }, (_, i) =>
    i < rowCount - 1 ? (texts[i] ?? '') : texts.slice(rowCount - 1).join('  |  ')
  )
  const extra = `.v{font-size:${px(12.5)}}.light{font-weight:500;font-size:${px(14)}}.meds{left:${X(55)};top:${Y(388)};width:${X(539)};border-collapse:collapse;table-layout:fixed}.meds td{border:${px(2.2)} solid #000;padding:0 ${px(4)};vertical-align:middle;line-height:1.15;font-size:${px(12)};font-weight:500;overflow:hidden}.meds th{border:${px(2.2)} solid #000;padding:${px(4)};text-align:left;vertical-align:top;font-size:${px(12.5)};line-height:1.25;font-weight:700}.meds .total{text-align:right;font-weight:700;font-size:${px(13)}}.title{font-size:${px(15)};text-decoration:underline;text-decoration-thickness:${px(2)};text-underline-offset:${px(4)}}`
  const lt = (x: number, y: number, text: string) =>
    label(x, y, text, 'font-weight:600;font-size:' + px(14))
  const f = (x: number, y: number, text: string, x1: number, x2: number, ly: number, v?: string) =>
    lt(x, y, text) + rule(x1, x2, ly) + value(x1, x2, ly, v)
  const body = [
    logo(35, 33, 550, 115),
    centred(313, 153, 'Tel:- 0922007800 - 0913089135', `font-size:${px(16)}`),
    centred(
      336,
      172,
      'Addreaa :- 4 kilo next to Arada sub city MHM Real state and mall 5th Floor.',
      `font-size:${px(13)}`
    ),
    centred(317, 214, '<span class="title">PRESCRIPTION PAPER</span>'),
    f(55, 247, 'Name of Institution', 201, 440, 249, resolveClinicName(clinic.name)),
    label(456, 247, 'Code', `font-size:${px(14.5)}`),
    rule(497, 604, 249),
    f(55, 267, "Name of Petient's", 186, 495, 272, p.fullName),
    f(55, 287, 'Sex', 92, 132, 291, p.sex),
    f(151, 287, 'Age', 180, 238, 291, p.age),
    f(243, 287, 'Weight', 297, 353, 291, p.weight),
    f(55, 306, 'Card no.', 113, 222, 310, p.patientId),
    f(228, 306, 'Region', 278, 401, 310, p.region),
    f(413, 306, 'Town', 453, 583, 310, p.town),
    f(55, 327, 'Woreda', 114, 213, 331, p.woreda),
    f(228, 327, 'Kebele', 280, 401, 331, p.kebele),
    f(413, 327, 'Houseno.', 482, 583, 331, p.houseNo),
    f(55, 347, 'Tell', 82, 245, 351, p.phone),
    lt(264, 347, 'inpatient'),
    lt(394, 347, 'outpatient'),
    f(65, 370, 'Diagnosis, if not ICD', 217, 442, 375, data.diagnosis),
    `<table class="meds" style="height:${Y(729 - 388)}"><colgroup><col style="width:${((455 - 55) / 539) * 100}%"><col></colgroup><thead><tr style="height:${px(64)}"><th>Drug Name, Strength, Dosage Form, Dose frequency, Duration, Quantity, how to use &amp; other information<br>Rx</th><th>Price<br>(dispensers use only)</th></tr></thead><tbody>${rows.map((r) => `<tr style="height:${px(25.2)}"><td>${e(r)}</td><td></td></tr>`).join('')}<tr style="height:${px(25)}"><td class="total">Total price</td><td></td></tr></tbody></table>`,
    label(110, 755, "Prescriber's"),
    label(452, 755, "Prescriber's"),
    f(55, 777, 'Full Name', 131, 268, 781, data.prescriber.name),
    f(55, 797, 'Qualification', 154, 268, 801, data.prescriber.qualification),
    f(55, 816, 'Registration', 147, 268, 820, data.prescriber.registration),
    f(55, 835, 'Signature', 135, 268, 839),
    f(55, 853, 'Date', 92, 268, 857, date),
    ...[781, 800, 819, 838, 857].map((y) => rule(418, 578, y)),
  ].join('')
  return page('Prescription Paper', extra, body, data.prescriptionNo)
}
