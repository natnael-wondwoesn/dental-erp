import { resolveClinicName } from '@/lib/branding'
import type { MedicalCertificateClinic, MedicalCertificateData } from './medical-certificate'
import type { PrescriptionPaperData } from './prescription-paper'

// Dr Addis Speciality Clinic's own forms, reproduced from the clinic's Word documents (US Letter, 1 inch
// margins): the Dental Consult Form and the Medical Certificate (two copies on one sheet). Used only when
// the clinic name matches (see isDrAddisClinicName), so no other clinic's forms change. The wording,
// including the spellings on the clinic's documents ("speciallity", "Certeficate", "Expriancing"), is
// deliberately kept as written. Everything is in points, as in the documents.

export const DR_ADDIS_LOGO = '/assets/dr-addis-logo.png'
export const DR_ADDIS_STAMP = '/assets/dr-addis-stamp.png'
/** The doctor whose stamp is printed; the prescription paper names her whoever prepared it (reception may). */
export const DR_ADDIS_DOCTOR = { name: 'Dr Addisalem Adeyo', qualification: 'Dental Surgeon' }
/** The treating doctor's own stamp with the signature stroke (Dr Addisalem Adeyo, dental surgeon). */
export const DR_ADDIS_DOCTOR_STAMP = '/assets/dr-addis-doctor-stamp.png'
export const DR_ADDIS_WATERMARK = '/assets/dr-addis-watermark.jpg'

function e(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Word's Calibri 11 pt bold underscore is 5.48 pt wide; a run of them becomes a ruled gap of the same
// width so the line lengths do not depend on which font the printing computer has.
const UNDERSCORE_PT = 5.48
const SPACE_PT = 2.49

/** Text with runs of underscores drawn as rules and runs of spaces kept at Calibri width. */
function lined(text: string, value?: string) {
  let filled = false
  return text
    .split(/(_+| {2,})/)
    .map((part) => {
      if (/^_+$/.test(part)) {
        const inner = value && !filled ? `<i>${e(value)}</i>` : ''
        filled = filled || Boolean(value)
        return `<span class="u" style="width:${(part.length * UNDERSCORE_PT).toFixed(1)}pt">${inner}</span>`
      }
      if (/^ {2,}$/.test(part))
        return `<span class="sp" style="width:${(part.length * SPACE_PT).toFixed(1)}pt"></span>`
      return e(part)
    })
    .join('')
}

const pageCss = `@page{size:8.5in 11in;margin:0}*{box-sizing:border-box}html,body{margin:0}body{background:#e9ecef;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar{width:612pt;margin:14px auto 0;display:flex;justify-content:flex-end}.toolbar button{border:0;border-radius:999px;background:#365f91;color:#fff;padding:10px 18px;font:600 13px system-ui;cursor:pointer}.sheet{position:relative;width:612pt;height:792pt;margin:14px auto;background:#fff;box-shadow:0 16px 45px #17233c2b;overflow:hidden}.sheet>*{position:absolute}.watermark{left:72.2pt;top:162.2pt;width:467.55pt;height:467.55pt;opacity:.27;z-index:0;clip-path:inset(1.5%)}@media print{html,body{background:#fff}.toolbar{display:none}.sheet{margin:0;box-shadow:none}}`

// ---------------------------------------------------------------- Dental Consult Form

const FORM_FONT = `'Power Geez Unicode1','Times New Roman',Times,serif`

const consultCss = `${pageCss}
.form{left:72pt;top:72pt;width:468pt;z-index:1;font:700 10pt/13.2pt ${FORM_FONT}}.form p{position:relative;margin:0 0 10pt;white-space:pre-wrap}.form .nm{font:700 11pt/15.44pt Calibri,Carlito,Arial,sans-serif;padding-left:154.4pt;white-space:pre;color:transparent;background:linear-gradient(180deg,#a7c3e6 0%,#bcd2ee 9%,#143152 50%,#bcd2ee 79%,#a7c3e6 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:.45pt #3a6ba5}.form .logo{position:absolute;left:155.5pt;top:-60.5pt;width:134pt;height:36.5pt}.form .title{text-align:center;font-size:14pt;line-height:18.5pt}.form .ask{font-size:12pt;line-height:15.9pt}.form .decl{margin:0;font-size:10pt;line-height:27pt;color:#1f1f1f;background:#f8f9fa}.form .sign{margin:0;line-height:27pt;color:#1f1f1f;background:#f8f9fa;font-size:13pt}.form .sign b{font:700 14pt ${FORM_FONT}}.form .tick{display:inline-block;width:10pt;height:9pt;border:1.5pt solid #000;background:#fff;margin:0 16pt 0 5pt;vertical-align:-1pt}.form .arrow{position:absolute;width:11.5pt;height:7.5pt}.form .box{position:absolute;border:1.5pt solid #000;background:#fff}.form .big{position:absolute;border:1.5pt solid #000;left:-10.5pt;top:14.6pt;width:513pt;height:31pt}`

const ARROW = `<svg class="arrow" viewBox="0 0 115 75" preserveAspectRatio="none" style="left:LEFTpt;top:TOPpt"><path d="M2 20H62V2L113 37.5L62 73V55H2Z" fill="#4f81bd" stroke="#28406a" stroke-width="3" stroke-linejoin="round"/></svg>`

function arrow(left: number, top: number) {
  return ARROW.replace('LEFT', String(left)).replace('TOP', String(top))
}

function box(left: number, top: number, w = 14, h = 11.5) {
  return `<i class="box" style="left:${left}pt;top:${top}pt;width:${w}pt;height:${h}pt"></i>`
}

export function renderDrAddisConsultFormHtml(_clinic: MedicalCertificateClinic) {
  const dashes = (n: number) => '-'.repeat(n)
  // The tick boxes follow their words, so they never sit on the text whatever font the computer has.
  const tick = '<i class="tick"></i>'
  const body = [
    `<p class="nm"><img class="logo" src="${DR_ADDIS_LOGO}" alt="">Dr Addis speciallity Dental clinic</p>`,
    `<p class="title">Dental Consult  Form</p>`,
    `<p>${arrow(-6.5, 0.4)}  Please fill out the following information for your dental exam</p>`,
    `<p>Full Name ${dashes(95)}</p>`,
    `<p>Date Of Birth${dashes(44)}Age${dashes(49)}</p>`,
    `<p>Email${dashes(49)}phone no#${dashes(40)}</p>`,
    `<p>Address${dashes(100)}</p>`,
    `<p>Date of examination${dashes(83)}</p>`,
    `<p>${box(34.5, 22.1)}${box(212, 22.1)}${arrow(-18, 0.8)}Are You Currently Expriancing Any Dental Pain?</p>`,
    `<p>Yes                              No </p>`,
    `<p>${arrow(-16.5, 5)}<i class="big"></i>Please describe any specific concerns or issues you have regarding your dental health</p>`,
    `<p>&nbsp;</p>`,
    `<p>${box(226, 23.6)}Do you have any allergies or sensetivites to medication or dental materials </p>`,
    `<p>${box(34.5, 2.8)}Yes                                 No  </p>`,
    `<p class="ask">Are you willing to take an anesthetic injection?</p>`,
    `<p> ${box(226.5, 3)}${box(34.5, 2.8)}Yes                                 No  </p>`,
    `<p>${arrow(-16.5, 2.6)}Have you had any of the following dental treatmnts before(select all the apply)</p>`,
    `<p>Dental cleaning${tick}tooth extraction${tick}root canal treatment${tick}dental filling${tick}</p>`,
    `<p>${' '.repeat(8)}dental crown${tick}dental implant${tick}</p>`,
    `<p>&nbsp;</p>`,
    `<p class="decl">  I declare that the information I have provided above is accurate and that I am willing to undergo dental treatment and the full course of treatment. I hereby agree to undergo anesthesia, tooth extraction, and tooth filling, and hereby confirm that I will be responsible for any problems that may arise as a result of my treatment.</p>`,
    `<p class="decl">&nbsp;</p>`,
    `<p class="sign">Patient's name${dashes(47)}<b>signature${dashes(28)}</b></p>`,
  ].join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dental Consult Form</title><style>${consultCss}</style></head><body class="dr-addis-consult-form"><div class="toolbar"><button onclick="window.print()">Print form</button></div><main class="sheet"><img class="watermark" src="${DR_ADDIS_WATERMARK}" alt=""><div class="form">${body}</div></main></body></html>`
}

// ---------------------------------------------------------------- Medical Certificate

// Calibri 11 pt bold, line 1.15 (15.44 pt) with 10 pt after; Heading 1 is Cambria 14 pt bold #365F91 with
// 24 pt before. Tops below are the document's own flow, measured from the top of each copy.
const certCss = `${pageCss}
.cert{left:72pt;width:468pt;height:330pt;z-index:1;font:700 11pt/15.44pt Calibri,Carlito,Arial,sans-serif}.cert>*{position:absolute;left:0;width:468pt;margin:0;white-space:nowrap}.cert .logo{left:157.5pt;top:0;width:108.5pt;height:53.2pt}.cert h1{font:700 14pt/18.9pt Cambria,Caladea,Georgia,serif;color:#365f91;text-align:center}.cert .u{display:inline-block;position:relative;top:1.4pt;height:11pt;border-bottom:.8pt solid #000;vertical-align:baseline}.cert .u i{position:absolute;left:2pt;bottom:1.5pt;font:400 10pt/1 Arial,Helvetica,sans-serif;white-space:nowrap;overflow:hidden;max-width:calc(100% - 3pt)}.cert .sp{display:inline-block;height:1pt}.cert .doctor{left:236pt;width:104pt;height:auto;mix-blend-mode:multiply}.cert .stamp{left:392pt;width:74pt;height:auto;mix-blend-mode:multiply;transform:rotate(-8deg)}.cert .sig{border-bottom:1.5pt solid #000;height:26.9pt}.rfno{position:absolute;right:72pt;white-space:nowrap;z-index:1;font:400 11pt/15.44pt 'Power Geez Unicode1',Calibri,Carlito,Arial,sans-serif}.rfno b{font:700 11pt/15.44pt Calibri,Carlito,Arial,sans-serif}.rfno .u{display:inline-block;position:relative;top:1.4pt;height:11pt;border-bottom:.8pt solid #000}.rfno .u i{position:absolute;left:2pt;bottom:1.5pt;font:400 10pt/1 Arial,Helvetica,sans-serif;white-space:nowrap}.rfno .sp{display:inline-block}`

function copy(top: number, first: boolean, digital: boolean) {
  const t = (n: number) => `top:${n}pt`
  return `<div class="cert" style="top:${top}pt">
<img class="logo" src="${DR_ADDIS_LOGO}" alt="">
<h1 style="${t(53.2)}">Dr Addis speciallity Dental Care Center</h1>
<h1 style="${t(96.1)}">Medical Certeficate</h1>
<p style="${t(140.4)}">${lined(`${first ? 'pt' : 'Pt'}’s Name_________________________________ Age__________Sex______________________`)}</p>
<p style="${t(165.9)}">${lined('Date Off Examination_______________________________________________________________')}</p>
<p style="${t(191.4)}">${lined('Dx_________________________________Rest Given_____________________________________')}</p>
<p style="${t(216.8)}">${lined('Recommendation _________________________________________________________________')}</p>
<p style="${t(242.3)}">${lined('________________________________________________________________________________')}</p>
${digital ? `<img class="doctor" src="${DR_ADDIS_DOCTOR_STAMP}" alt="" style="top:251pt">\n<img class="stamp" src="${DR_ADDIS_STAMP}" alt="" style="top:238pt">\n` : ''}<p class="sig" style="${t(292.8)}">${lined('                               Signature:____________________________________________')}</p>
</div>`
}

/** The fields are filled by position: each rule gets its value, in the order the paper lists them. */
function fillCopy(
  html: string,
  values: {
    name?: string
    age?: string
    sex?: string
    date?: string
    dx?: string
    rest?: string
    reco?: string
  }
) {
  // The recommendation runs on from its own line onto the ruled line below it.
  const reco = values.reco ?? ''
  const cut = reco.length > 62 ? Math.max(reco.lastIndexOf(' ', 62), 0) || 62 : reco.length
  const order = [
    values.name,
    values.age,
    values.sex,
    values.date,
    values.dx,
    values.rest,
    reco.slice(0, cut).trim(),
    reco.slice(cut).trim(),
  ]
  let i = 0
  return html.replace(/<span class="u" style="([^"]*)"><\/span>/g, (match, style) => {
    const value = order[i++]
    return value ? `<span class="u" style="${style}"><i>${e(value)}</i></span>` : match
  })
}

/**
 * `digital` is the softcopy (email, PDF, Telegram): it carries the clinic stamp and the doctor's stamp with
 * her signature. The printable paper never does; the doctor stamps and signs it by hand.
 */
export function renderDrAddisCertificateHtml(
  data: MedicalCertificateData,
  _clinic: MedicalCertificateClinic,
  digital = false
) {
  const diagnosis = [data.dentalDiagnosis, data.medicalDiagnosis].filter(Boolean).join(' — ')
  const leave = [data.leaveFrom, data.leaveTo].filter(Boolean).join(' to ')
  const values = {
    name: data.patientFullName,
    age: data.age,
    sex: data.sex,
    date: data.examinedAt,
    dx: diagnosis,
    rest: leave,
    reco: data.recommendation,
  }
  const rf = (top: number) =>
    `<div class="rfno" style="top:${top}pt">Rf <b>No${lined('__________', data.certificateNo)}</b></div>`
  const body = [
    rf(36),
    fillCopy(copy(72, true, digital), values),
    rf(402),
    fillCopy(copy(452.5, false, digital), values),
  ].join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(data.certificateNo)} — Medical Certificate</title><style>${certCss}</style></head><body class="dr-addis-certificate"><div class="toolbar"><button onclick="window.print()">Print certificate</button></div><main class="sheet"><img class="watermark" src="${DR_ADDIS_WATERMARK}" alt="">${body}</main></body></html>`
}

// ---------------------------------------------------------------- Prescription paper

// The clinic's prescription pad, reproduced from a scan of the pad it uses (the wording, including
// "Patient`s", "Prince (Dispensers use Only" and "Registration#", is kept as printed). Positions are in the
// scan's own pixels (a 1339 x 2000 box on an A5 sheet): x, and y as the text's vertical centre or a line's
// position. Only the clinic name and phone differ from the scan: they are Dr Addis's.

// The scan is cropped unevenly, so only its printed area (x 215-1310, y 80-1930) is placed, at the scan's own
// proportions and centred on the sheet.
const RX_X0 = 215
const RX_Y0 = 80
const RX_W = 1095
const RX_H = 1850
const RX_FONT = `Arial,'Helvetica Neue',Helvetica,sans-serif`

const rxX = (x: number) => `${(((x - RX_X0) / RX_W) * 100).toFixed(3)}%`
const rxY = (y: number) => `${(((y - RX_Y0) / RX_H) * 100).toFixed(3)}%`
// Widths and heights are lengths, not positions.
const rxW = (w: number) => `${((w / RX_W) * 100).toFixed(3)}%`
const rxH = (h: number) => `${((h / RX_H) * 100).toFixed(3)}%`
const px = (n: number) => `calc(var(--u) * ${n})`

function rxText(x: number, y: number, text: string, style = '') {
  return `<div class="t" style="left:${rxX(x)};top:${rxY(y)};${style}">${text}</div>`
}

function rxRule(x1: number, x2: number, y: number, w = 3) {
  return `<i class="ln" style="left:${rxX(x1)};width:${rxW(x2 - x1)};top:${rxY(y)};border-top-width:${px(w)}"></i>`
}

function rxValue(x1: number, x2: number, y: number, text?: string) {
  if (!text) return ''
  // A value shrinks to fit its rule (down to a legible minimum) instead of being cut off.
  const em = [...text].reduce((sum, ch) => sum + (/[A-Z0-9]/.test(ch) ? 0.7 : 0.52), 0)
  const size = Math.max(18, Math.min(34, (x2 - x1 - 10) / em))
  return `<div class="v" style="left:${rxX(x1 + 6)};width:${rxW(x2 - x1 - 6)};top:${rxY(y)};font-size:${px(Math.round(size))}">${e(text)}</div>`
}

/** A label, the rule after it and the value written on the rule. */
function rxField(
  x: number,
  y: number,
  label: string,
  x1: number,
  x2: number,
  ly: number,
  v?: string,
  size?: number
) {
  return (
    rxText(x, y, label, size ? `font-size:${px(size)}` : '') +
    rxRule(x1, x2, ly) +
    rxValue(x1, x2, ly, v)
  )
}

/** +251901215757 -> 0901 21 57 57 (the way the pad prints it). */
function localPhone(phone?: string | null) {
  const digits = (phone ?? '').replace(/\D/g, '')
  const national = digits.startsWith('251') ? digits.slice(3) : digits.replace(/^0/, '')
  return national.length === 9
    ? `0${national.slice(0, 3)} ${national.slice(3, 5)} ${national.slice(5, 7)} ${national.slice(7)}`
    : (phone ?? '')
}

const DR_ADDIS_FALLBACK_PHONE = '0901 21 57 57'

const rxCss = `@page{size:A5 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0}body{background:#e9ecef;color:#111;font-family:${RX_FONT};-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar{width:148mm;margin:14px auto 0;display:flex;justify-content:flex-end}.toolbar button{border:0;border-radius:999px;background:#111;color:#fff;padding:10px 18px;font:600 13px system-ui;cursor:pointer}.paper{--u:0.1049mm;position:relative;width:148mm;height:210mm;margin:14px auto;background:#fff;box-shadow:0 16px 45px #17233c2b;overflow:hidden}.rx{position:absolute;left:calc((148mm - ${RX_W} * var(--u)) / 2);top:8mm;width:calc(${RX_W} * var(--u));height:calc(${RX_H} * var(--u));font-size:${px(42)}}.rx>*{position:absolute}.t{white-space:nowrap;line-height:1;transform:translateY(-50%)}.t.serif{font-family:'Times New Roman',Times,serif}.t.c{transform:translate(-50%,-50%);text-align:center}.ln{height:0;border-top:solid #111}.v{transform:translateY(-100%);padding-bottom:${px(4)};line-height:1.1;font-size:${px(34)};white-space:nowrap;overflow:hidden}.box{border:${px(3)} solid #111;background:#fff}.med{overflow:hidden;font-size:${px(27)};line-height:1.15;padding:0 ${px(8)};display:flex;align-items:center}.stamp{mix-blend-mode:multiply}@media print{html,body{background:#fff}.toolbar{display:none}.paper{margin:0;box-shadow:none}}`

// Medicine rows below the "Rx" row: [top, bottom] in scan pixels.
const RX_ROWS: Array<[number, number]> = [
  [943, 1010],
  [1010, 1078],
  [1078, 1148],
  [1148, 1226],
  [1226, 1303],
  [1303, 1382],
  [1382, 1462],
]

function rxMedicineText(m: PrescriptionPaperData['medications'][number]) {
  return [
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
}

/**
 * `digital` is the softcopy (email, PDF, Telegram): the clinic stamp and the doctor's stamp with her signature
 * sit on the prescriber block. The printable pad never carries them; the doctor stamps and signs by hand.
 */
export function renderDrAddisPrescriptionHtml(
  data: PrescriptionPaperData,
  clinic: MedicalCertificateClinic,
  digital = false
) {
  const p = data.patient
  const date = new Date(data.createdAt).toLocaleDateString('en-GB')
  const phones =
    [clinic.phone, clinic.alternatePhone]
      .filter(Boolean)
      .map((n) => localPhone(n))
      .join('/ ') || DR_ADDIS_FALLBACK_PHONE
  const texts = data.medications.map(rxMedicineText)
  // Seven rows; anything beyond them is written on the last row rather than off the pad.
  const rows = RX_ROWS.map((_, i) =>
    i < RX_ROWS.length - 1 ? (texts[i] ?? '') : texts.slice(RX_ROWS.length - 1).join('  |  ')
  )
  const body = [
    // Title: stretched to the width of the printed one.
    `<svg style="left:${rxX(228)};top:${rxY(88)};width:${rxW(650)};height:${rxH(110)}" viewBox="0 0 650 110" preserveAspectRatio="none"><text x="0" y="96" textLength="646" lengthAdjust="spacingAndGlyphs" font-family="Impact,'Arial Narrow','Arial Black',${RX_FONT}" font-weight="900" font-size="112" fill="#111" stroke="#111" stroke-width="2">PRESCRIPTION PAPER</text></svg>`,
    rxText(1015, 148, 'Code', `font-size:${px(42)}`),
    rxRule(1120, 1285, 160),
    rxText(230, 218, 'Institution Name:', `font-size:${px(40)}`),
    rxText(565, 213, `<u>${e(resolveClinicName(clinic.name))}</u>`, `font-size:${px(40)}`),
    rxText(555, 270, 'Tel:-', `font-size:${px(40)}`),
    rxText(650, 273, `<u>${e(phones)}</u>`, `font-size:${px(40)}`),
    rxField(230, 340, 'Patient`s Full Name:', 625, 1290, 345, p.fullName),
    rxField(230, 405, 'Sex:', 325, 430, 412, p.sex),
    rxField(455, 400, 'Age', 535, 630, 410, p.age),
    rxField(655, 392, 'Weight', 790, 895, 405, p.weight),
    rxField(905, 390, 'Card No.', 1085, 1290, 400, p.patientId),
    rxField(230, 465, 'Region:', 380, 485, 473, p.region),
    rxField(497, 460, 'Town', 612, 820, 467, p.town),
    rxField(843, 452, 'Woreda', 1000, 1290, 462, p.woreda),
    rxField(230, 525, 'Kebele', 365, 495, 535, p.kebele),
    rxField(525, 518, 'House No.', 730, 830, 527, p.houseNo),
    rxField(832, 513, 'Tel. No.', 985, 1295, 522, p.phone),
    `<i class="box" style="left:${rxX(325)};top:${rxY(566)};width:${rxW(40)};height:${rxH(39)}"></i>`,
    rxText(388, 585, 'In Patient'),
    `<i class="box" style="left:${rxX(725)};top:${rxY(558)};width:${rxW(40)};height:${rxH(39)}"></i>`,
    rxText(775, 577, 'Out Patient'),
    rxField(232, 650, 'Diagnosis, if not ICD', 648, 1290, 643, data.diagnosis),
    // The table: frame, header, divider and one line under each row.
    `<i class="box" style="left:${rxX(237)};top:${rxY(682)};width:${rxW(1054)};height:${rxH(868)}"></i>`,
    `<i class="ln" style="left:${rxX(1064)};width:0;top:${rxY(682)};height:${rxH(868)};border-top:0;border-left:${px(3)} solid #111"></i>`,
    rxText(250, 733, 'Medicine Name, Strength, Dosage Form, Dose,', `font-size:${px(40)}`).replace(
      'class="t"',
      'class="t serif"'
    ),
    rxText(
      250,
      780,
      'Frequency, Duration, Quantity, How to use &amp;',
      `font-size:${px(40)}`
    ).replace('class="t"', 'class="t serif"'),
    rxText(250, 828, 'Other Information', `font-size:${px(40)}`).replace(
      'class="t"',
      'class="t serif"'
    ),
    ...['Prince', '(Dispensers', 'use Only'].map((line, i) =>
      rxText(1177, 717 + i * 47, line, `font-size:${px(40)}`).replace(
        'class="t"',
        'class="t serif c"'
      )
    ),
    rxRule(237, 1291, 850),
    rxText(252, 908, 'Rx', `font-size:${px(40)};font-weight:700`),
    ...[943, 1010, 1078, 1148, 1226, 1303, 1382, 1462].map((y) => rxRule(237, 1291, y)),
    ...RX_ROWS.map(
      ([top, bottom], i) =>
        `<div class="med" style="left:${rxX(244)};top:${rxY(top)};width:${rxW(814)};height:${rxH(bottom - top)}">${e(rows[i])}</div>`
    ),
    rxText(
      1057,
      1490,
      'Total Price',
      `font-size:${px(34)};font-weight:700;transform:translate(-100%,-50%)`
    ),
    // Prescriber and dispenser blocks.
    rxText(243, 1607, '<u>Prescriber`s</u>', `font-size:${px(40)}`),
    rxText(972, 1588, '<u>Dispenser`s</u>', `font-size:${px(38)}`),
    rxField(245, 1683, 'Full Name', 443, 776, 1678, DR_ADDIS_DOCTOR.name, 36),
    rxField(245, 1735, 'Qualification', 443, 776, 1742, DR_ADDIS_DOCTOR.qualification, 36),
    rxField(245, 1787, 'Registration#', 465, 775, 1790, data.prescriber.registration, 36),
    rxField(245, 1840, 'Signature', 405, 775, 1840, undefined, 36),
    rxField(245, 1893, 'Date:', 340, 775, 1905, date, 36),
    ...[1664, 1730, 1780, 1843, 1898].map((y) => rxRule(913, 1241, y, 2.5)),
    digital
      ? `<img class="stamp" src="${DR_ADDIS_DOCTOR_STAMP}" alt="" style="left:${rxX(500)};top:${rxY(1790)};width:${rxW(270)}"><img class="stamp" src="${DR_ADDIS_STAMP}" alt="" style="left:${rxX(700)};top:${rxY(1690)};width:${rxW(185)};transform:rotate(-8deg)">`
      : '',
  ].join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(data.prescriptionNo)} — Prescription Paper</title><style>${rxCss}</style></head><body class="dr-addis-prescription"><div class="toolbar"><button onclick="window.print()">Print prescription</button></div><main class="paper"><div class="rx">${body}</div></main></body></html>`
}
