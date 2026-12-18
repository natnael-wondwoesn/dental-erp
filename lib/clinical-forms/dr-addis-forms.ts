import type { MedicalCertificateClinic, MedicalCertificateData } from './medical-certificate'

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
