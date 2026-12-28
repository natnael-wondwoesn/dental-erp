import type { MedicalCertificateData } from './medical-certificate'
import type { PrescriptionPaperData } from './prescription-paper'

// D/R Abiy's own prescription paper and medical certificate, redrawn from scans of the printed pads. Used
// only when the clinic name matches (see isAbiyClinicName). The wording, including "PRESECRIPTION",
// "Regin", "kebela", "Diyagnosis", "dispencer", "Cared No" and "examinated", is kept as printed. Each sheet
// is an SVG in the scan's own pixels; textLength pins every printed word to its width on paper, whatever
// font the printing computer has.

export const ABIY_LOGO = '/assets/abiy-logo.png'

function e(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

/** A printed word or phrase, from `x` to `end` on its baseline. */
function word(text: string, x: number, end: number, y: number, size: number, extra = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" textLength="${end - x}" lengthAdjust="spacingAndGlyphs" ${extra}>${e(text)}</text>`
}

/** What the system fills in, on a ruled gap. Long text is squeezed rather than run over the next label. */
function filled(value: string | undefined, x: number, end: number, y: number, size = 32) {
  if (!value) return ''
  const squeeze =
    value.length * size * 0.55 > end - x
      ? ` textLength="${end - x}" lengthAdjust="spacingAndGlyphs"`
      : ''
  return `<text class="v" x="${x}" y="${y}" font-size="${size}"${squeeze}>${e(value)}</text>`
}

const rule = (x1: number, y1: number, x2: number, y2: number, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`

/** The pads' typed "------" gaps. */
const dashes = (x1: number, x2: number, y: number) =>
  rule(x1, y, x2, y, 'stroke="#222" stroke-width="3" stroke-dasharray="10 5"')

/** Splits text into lines of at most `width` characters, breaking between words where it can. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  let rest = text.trim()
  while (rest.length > width) {
    const cut = rest.lastIndexOf(' ', width)
    const at = cut > 0 ? cut : width
    lines.push(rest.slice(0, at))
    rest = rest.slice(at).trim()
  }
  if (rest) lines.push(rest)
  return lines
}

function page(title: string, button: string, size: string, css: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title><style>@page{size:${size};margin:0}*{box-sizing:border-box}html,body{margin:0}body{background:#e9ecef;-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar{display:flex;justify-content:center;margin:14px 0 0}.toolbar button{border:0;border-radius:999px;background:#2b4a80;color:#fff;padding:10px 18px;font:600 13px system-ui;cursor:pointer}.sheet{margin:14px auto;background:#fff;box-shadow:0 16px 45px #17233c2b;overflow:hidden}svg{display:block;width:100%}text{white-space:pre}.v{fill:#0b1f4d;font-family:Arial,Helvetica,sans-serif;font-weight:400}@media print{html,body{background:#fff}.toolbar{display:none}.sheet{margin:0;box-shadow:none;break-after:page}.sheet:last-child{break-after:auto}}${css}</style></head><body><div class="toolbar"><button onclick="window.print()">${e(button)}</button></div>${body}</body></html>`
}

// ---------------------------------------------------------------- Prescription paper (A5)

const ROW_TOPS = [1228, 1283, 1340, 1397, 1455, 1512, 1570, 1628, 1685, 1743, 1800]
const ROWS = ROW_TOPS.length - 1

function prescriptionSheet(data: PrescriptionPaperData, lines: string[]) {
  const p = data.patient
  const ink = 'stroke="#111" stroke-width="3"'
  const box = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="63" height="73" fill="none" stroke="#111" stroke-width="9"/>`
  const svg = [
    `<image href="${ABIY_LOGO}" x="272" y="68" width="200" height="198"/>`,
    `<g font-family="'Arial Black',Verdana,Arial,sans-serif" font-weight="900">${word('Dr.Abiy  Specialty', 518, 1287, 196, 64)}${word('Dental  clinic', 640, 1172, 263, 64)}</g>`,
    word('PRESECRIPTION PAPER', 208, 882, 370, 66, 'font-weight="700"'),
    word('Address TeL:', 196, 415, 432, 36),
    word('+2519-11-89-39-24  /+2519-11-10-96-44', 434, 1256, 443, 46),
    word('Patients full name', 188, 527, 532, 40),
    dashes(527, 1283, 532),
    word('sex', 188, 245, 634, 38),
    dashes(245, 412, 630),
    word('Age', 412, 477, 634, 38),
    dashes(477, 670, 630),
    word('Weight', 670, 793, 634, 38),
    dashes(793, 956, 630),
    word('card No', 956, 1092, 634, 38),
    dashes(1092, 1270, 630),
    word('Regin', 192, 287, 718, 38),
    dashes(287, 470, 714),
    word('Town', 472, 558, 718, 38),
    dashes(572, 764, 714),
    word('Woreda', 765, 900, 718, 38),
    dashes(900, 1050, 714),
    word('kebela', 1052, 1165, 718, 38),
    dashes(1165, 1288, 714),
    word('House No', 192, 362, 796, 38),
    dashes(362, 585, 792),
    word('Tell No', 585, 702, 796, 38),
    dashes(702, 1030, 792),
    box(309, 848),
    word('in Patient', 405, 598, 897, 40),
    box(745, 856),
    word('out Patient', 835, 1057, 908, 40),
    word('Diyagnosis', 180, 368, 1010, 40),
    dashes(368, 1262, 1012),
    // The medicine table.
    `<rect x="170" y="1062" width="1262" height="798" fill="none" ${ink}/>`,
    rule(1158, 1062, 1158, 1860, ink),
    rule(1310, 1228, 1310, 1860, ink),
    ...ROW_TOPS.map((y) => rule(170, y, 1432, y, ink)),
    word('Medicine Name, Strength Dosage Form, dose,', 192, 1067, 1108, 36),
    word('Frequency Duration,quantity ,How to Use &', 192, 1025, 1143, 36),
    word('Other Information', 192, 540, 1180, 36),
    word('Price (dispencer', 1165, 1422, 1120, 32),
    word('use only)', 1175, 1320, 1158, 32),
    `<text x="195" y="1262" font-size="40">R<tspan font-size="28" dy="9">x</tspan></text>`,
    ...lines.map((line, i) => filled(line, i === 0 ? 265 : 195, 1150, ROW_TOPS[i] + 40, 30)),
    word('total price', 948, 1147, 1844, 38),
    word('Dr Name', 170, 340, 1918, 38),
    dashes(355, 658, 1910),
    word('Registration No', 165, 465, 1998, 38),
    dashes(465, 662, 1996),
    word('Signature', 160, 345, 2078, 38),
    dashes(345, 668, 2074),
    word('Date', 165, 252, 2152, 38),
    dashes(252, 668, 2150),
    word('Dispensar’s', 1113, 1328, 1918, 38),
    ...[1965, 2012, 2058, 2108].map((y) => dashes(1058, 1390, y)),
    // Filled in by the system.
    filled(p.fullName, 540, 1280, 524),
    filled(p.sex, 255, 405, 622),
    filled(p.age, 500, 665, 622),
    filled(p.weight, 805, 950, 622),
    filled(p.patientId, 1100, 1300, 622),
    filled(p.region, 295, 465, 706),
    filled(p.town, 580, 760, 706),
    filled(p.woreda, 910, 1045, 706),
    filled(p.kebele, 1172, 1285, 706),
    filled(p.houseNo, 372, 580, 784),
    filled(p.phone, 715, 1025, 784),
    filled(data.diagnosis, 380, 1255, 1002),
    filled(data.prescriber.name, 365, 655, 1900),
    filled(data.prescriber.registration, 475, 660, 1986),
    filled(new Date(data.createdAt).toLocaleDateString('en-GB'), 265, 660, 2140),
  ].join('')
  return `<main class="sheet rx"><svg viewBox="90 30 1420 2160" preserveAspectRatio="xMidYMid meet" fill="#111" font-family="Calibri,Carlito,Arial,sans-serif">${svg}</svg></main>`
}

export function renderAbiyPrescriptionHtml(data: PrescriptionPaperData) {
  const lines = data.medications.flatMap((m, index) =>
    wrap(
      `${index + 1}. ${[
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
        .join(' · ')}`,
      60
    )
  )
  // A long prescription continues on a further sheet rather than losing a medicine.
  const sheets = Array.from({ length: Math.max(1, Math.ceil(lines.length / ROWS)) }, (_, i) =>
    prescriptionSheet(data, lines.slice(i * ROWS, (i + 1) * ROWS))
  ).join('')
  return page(
    `${data.prescriptionNo} — Prescription Paper`,
    'Print prescription',
    'A5 portrait',
    '.rx{width:148mm;height:209.5mm}.rx svg{height:100%}',
    sheets
  )
}

// ---------------------------------------------------------------- Medical Certificate (two copies on A4)

const BODY = 'fill="#2f2f2f" font-family="\'Segoe UI\',Calibri,Carlito,Arial,sans-serif"'
const ETHIOPIC = "'Noto Sans Ethiopic','Abyssinica SIL',Nyala,Kefa,sans-serif"

function certificateCopy(data: MedicalCertificateData, divider: boolean) {
  const rest = [data.leaveFrom, data.leaveTo].filter(Boolean).join(' to ')
  const reco = wrap(
    [data.recommendation, rest ? `Rest: ${rest}` : ''].filter(Boolean).join(' — '),
    75
  )
  const diagnosis = [data.dentalDiagnosis, data.medicalDiagnosis].filter(Boolean).join(' — ')
  const heading = `font-weight="700" fill="#2f86c8" font-family="'Segoe UI',Calibri,Carlito,Arial,sans-serif"`
  const title = `font-weight="700" text-anchor="start"`
  const underline = (x1: number, x2: number, y: number) =>
    rule(x1, y, x2, y, 'stroke="#222" stroke-width="3"')
  const svg = [
    `<defs><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4fbfd"/><stop offset="1" stop-color="#d6ecf5"/></linearGradient></defs>`,
    // The clinic's tooth mark, as on its prescription paper.
    `<image href="${ABIY_LOGO}" x="115" y="505" width="238" height="236"/>`,
    `<rect x="430" y="500" width="1276" height="210" fill="url(#panel)" stroke="#a9c9d8" stroke-width="3"/>`,
    word('ዶ/ር ዐብይ የጥርስ ህክምና', 450, 1254, 585, 70, `${heading} style="font-family:${ETHIOPIC}"`),
    rule(450, 600, 1254, 600, 'stroke="#8b3a3a" stroke-width="4"'),
    word('Dr Abiy Dental Clinic', 452, 1160, 675, 72, heading),
    rule(452, 690, 1160, 690, 'stroke="#8b3a3a" stroke-width="4"'),
    rule(20, 746, 1830, 746, 'stroke="#2b4a80" stroke-width="10"'),
    word('Date:-', 1102, 1200, 808, 38, 'font-family="\'Times New Roman\',serif"'),
    underline(1213, 1568, 810),
    word('የህክምና ምስክር ወረቀት', 704, 1137, 864, 42, `${title} style="font-family:${ETHIOPIC}"`),
    underline(704, 1137, 877),
    word('MEDICAL CERTIFICATE', 699, 1141, 916, 40, `${title} ${BODY}`),
    underline(699, 1141, 928),
    `<g ${BODY}>`,
    word('Name of the patient ;', 175, 500, 980, 34),
    dashes(502, 1685, 972),
    word('Age ;', 175, 252, 1027, 34),
    dashes(262, 525, 1019),
    word('Sex', 527, 580, 1027, 34),
    dashes(582, 820, 1019),
    word('Cared No;', 830, 988, 1027, 34),
    dashes(998, 1685, 1019),
    word('Address; City', 175, 372, 1074, 34),
    dashes(382, 790, 1066),
    word('Sub city ;', 800, 942, 1074, 34),
    dashes(945, 1228, 1066),
    word('woreda;', 1240, 1367, 1074, 34),
    dashes(1378, 1685, 1066),
    word('Date examinated & treated ;', 175, 610, 1121, 34),
    dashes(612, 1685, 1113),
    word('-Medical Diagnosis ;', 175, 483, 1167, 34),
    dashes(485, 1685, 1159),
    word('--Treatment Given;', 175, 462, 1214, 34),
    dashes(472, 1685, 1206),
    dashes(175, 1685, 1253),
    word('---Recommendation ;', 175, 503, 1307, 34),
    dashes(505, 1685, 1299),
    dashes(175, 1685, 1346),
    word('----Physician Name ;', 175, 487, 1400, 34),
    dashes(489, 795, 1392),
    word('sign.', 808, 880, 1400, 34),
    dashes(892, 1292, 1392),
    `</g>`,
    rule(70, 1555, 1890, 1555, 'stroke="#555" stroke-width="5"'),
    `<g fill="#2e5597" font-weight="700" font-family="'Times New Roman',Times,serif">`,
    word(
      'አድራሻ፡- መገነኛ ወደ ሾላ መብራት የሚወስደው መንገድ ማራኪ ታወር 3ተኛ ፎቅ',
      425,
      1418,
      1601,
      28,
      `style="font-family:${ETHIOPIC}"`
    ),
    word('Tel. 251- 9 11893924/0921545450', 532, 903, 1636, 25),
    word('Addis Ababa, Ethiopia', 1040, 1306, 1636, 25),
    `</g>`,
    divider
      ? [1718, 1748].map((y) => rule(20, y, 1860, y, 'stroke="#7f9cc4" stroke-width="3"')).join('')
      : '',
    // Filled in by the system. Treatment given, the date and the signature are written by hand.
    filled(data.patientFullName, 512, 1680, 968),
    filled(data.age, 270, 520, 1015),
    filled(data.sex, 590, 815, 1015),
    filled(data.cardNo, 1006, 1680, 1015),
    filled(data.city, 390, 785, 1062),
    filled(data.subCity, 953, 1222, 1062),
    filled(data.woreda, 1386, 1680, 1062),
    filled(data.examinedAt, 620, 1680, 1109),
    filled(diagnosis, 493, 1680, 1155),
    filled(reco[0], 513, 1680, 1295),
    filled(reco.slice(1).join(' '), 185, 1680, 1342),
    filled(data.physicianName, 497, 790, 1388),
  ].join('')
  return `<svg viewBox="0 420 1901 1344" style="height:148.4mm">${svg}</svg>`
}

export function renderAbiyCertificateHtml(data: MedicalCertificateData) {
  return page(
    `${data.certificateNo} — Medical Certificate`,
    'Print certificate',
    'A4 portrait',
    '.cert{width:210mm;height:296.8mm}',
    `<main class="sheet cert">${certificateCopy(data, true)}${certificateCopy(data, false)}</main>`
  )
}
