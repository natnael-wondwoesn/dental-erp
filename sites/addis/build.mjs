// Builds the Dr Addis site into ./dist as plain HTML, CSS and JS, in English (/) and Amharic (/am/).
//
//   node sites/addis/build.mjs
//
// All wording about the clinic comes from content.json; empty values are left out of the page.
// API_BASE overrides the clinic app's address and OUT the output folder (used by local tests).

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = process.env.OUT || join(here, 'dist')
const c = JSON.parse(readFileSync(join(here, 'content.json'), 'utf8'))
const { site, clinic, doctor, groups } = c
const apiBase = process.env.API_BASE || site.apiBase
const base = `https://${site.domain}`

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const TOOTH =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 6c6 0 8 3 14 3s8-3 14-3c9 0 14 8 12 18-1 7-5 10-7 18-2 9-3 17-7 17-5 0-4-17-12-17s-7 17-12 17c-4 0-5-8-7-17-2-8-6-11-7-18C4 14 9 6 18 6z"/></svg>'

// Interface wording, both languages side by side so neither can drift.
const UI = {
  home: ['Home', 'መነሻ'],
  treatments: ['Treatments', 'ሕክምናዎች'],
  dentist: ['Our dentist', 'ሐኪማችን'],
  contact: ['Contact', 'ያግኙን'],
  book: ['Book online', 'ቀጠሮ ይያዙ'],
  privacy: ['Privacy', 'ግላዊነት'],
  menu: ['Menu', 'ማውጫ'],
  skip: ['Skip to content', 'ወደ ይዘቱ ዝለል'],
  call: ['Call', 'ይደውሉ'],
  telegram: ['Telegram', 'ቴሌግራም'],
  headline: ['Your smile, in careful hands.', 'ፈገግታዎ በጥንቃቄ እጅ።'],
  welcome: ['Welcome to', 'እንኳን በደህና መጡ፦'],
  find: ['Find your treatment', 'ሕክምናዎን ይፈልጉ'],
  illustrative: ['Illustrative photo', 'ምሳሌ ፎቶ'],
  careA: ['Care for', 'ለእያንዳንዱ'],
  careB: ['every smile', 'ፈገግታ እንክብካቤ'],
  careLead: [
    'From a first check-up to implants and braces, see what the clinic treats.',
    'ከመጀመሪያ ምርመራ እስከ ጥርስ ተከላና ብሬስ፣ ክሊኒኩ የሚያክማቸውን ይመልከቱ።',
  ],
  all: ['All treatments', 'ሁሉንም ሕክምናዎች'],
  see: ['See treatments', 'ሕክምናዎቹን ይመልከቱ'],
  explore: ['Explore your teeth', 'ጥርስዎን ይመርምሩ'],
  exploreLead: [
    'Choose a treatment, turn the model, or tap a tooth.',
    'ሕክምና ይምረጡ፣ ሞዴሉን ያዙሩ ወይም አንድ ጥርስ ይንኩ።',
  ],
  hint: ['Drag to turn. Tap a tooth.', 'ለማዞር ይጎትቱ። ጥርስ ይንኩ።'],
  load3d: ['Show the 3D model', 'የ3D ሞዴሉን አሳይ'],
  modelLabel: [
    'Three dimensional model of teeth. Drag to turn it, tap a tooth to see treatments.',
    'ባለ ሦስት ልኬት የጥርስ ሞዴል።',
  ],
  close: ['Close', 'ዝጋ'],
  steps: ['Booking a visit', 'ቀጠሮ አያያዝ'],
  step1: ['Choose a day', 'ቀን ይምረጡ'],
  step1b: ['See the times that are really free.', 'በትክክል ነጻ የሆኑ ሰዓቶችን ይመልከቱ።'],
  step2: ['Leave your number', 'ስልክዎን ያስገቡ'],
  step2b: ['Your name and phone are enough. No account.', 'ስምና ስልክ በቂ ነው። መለያ አያስፈልግም።'],
  step3: ['Keep your reference', 'ማመሳከሪያ ቁጥሩን ይያዙ'],
  step3b: ['It appears at once, on this page.', 'ወዲያውኑ በዚሁ ገጽ ይታያል።'],
  ready: ['We look forward to seeing you', 'እንገናኝ'],
  meet: ['Meet your dentist', 'ሐኪምዎን ይተዋወቁ'],
  photoSoon: ['Photo coming soon', 'ፎቶ በቅርቡ'],
  bookDoctor: ['Book a visit', 'ቀጠሮ ይያዙ'],
  treatLead: [
    'The treatments the clinic offers. Ask at your visit about what suits you.',
    'ክሊኒኩ የሚሰጣቸው ሕክምናዎች። ለእርስዎ የሚስማማውን በጉብኝትዎ ይጠይቁ።',
  ],
  bookTitle: ['Book your visit', 'ቀጠሮዎን ይያዙ'],
  bookLead: [
    'Pick a day and a free time. New patients are welcome.',
    'ቀንና ነጻ ሰዓት ይምረጡ። አዲስ ታካሚዎችን እንቀበላለን።',
  ],
  first: ['First name', 'ስም'],
  last: ['Father’s name', 'የአባት ስም'],
  phone: ['Phone number', 'ስልክ ቁጥር'],
  email: ['Email (optional)', 'ኢሜይል (ካለ)'],
  doctor: ['Dentist', 'ሐኪም'],
  date: ['Day', 'ቀን'],
  times: ['Free times', 'ነጻ ሰዓቶች'],
  reason: ['What would you like help with? (optional)', 'በምን ልንረዳዎ? (ካለ)'],
  confirm: ['Confirm appointment', 'ቀጠሮውን አረጋግጥ'],
  noJs: ['To book online, turn on JavaScript, or call the clinic.', 'ቀጠሮ ለመያዝ ይደውሉልን።'],
  city: ['City', 'ከተማ'],
  address: ['Address', 'አድራሻ'],
  hours: ['Opening hours', 'የሥራ ሰዓት'],
  email2: ['Email', 'ኢሜይል'],
  map: ['Open the map', 'ካርታውን ክፈት'],
  notFound: ['This page does not exist.', 'ይህ ገጽ የለም።'],
}

const PRIVACY = [
  [
    [
      'This website sets no cookies and runs no advertising or visitor tracking.',
      'ይህ ድረ-ገጽ ኩኪ አያስቀምጥም፤ ማስታወቂያም ሆነ የጎብኚ ክትትል የለውም።',
    ],
    [
      'When you book, your name, phone number, optional email and reason for the visit go to the clinic’s own appointment system.',
      'ቀጠሮ ሲይዙ ስምዎ፣ ስልክዎ፣ ኢሜይልዎ (ካስገቡ) እና የጉብኝት ምክንያትዎ ወደ ክሊኒኩ የቀጠሮ ሥርዓት ይላካሉ።',
    ],
    [
      'The clinic uses them to arrange and confirm your visit. To correct or remove them, call the clinic.',
      'ክሊኒኩ መረጃውን ቀጠሮዎን ለማዘጋጀትና ለማረጋገጥ ይጠቀምበታል። ለማስተካከል ወይም ለማስወገድ ይደውሉ።',
    ],
    [
      'Fonts are loaded from Google Fonts, so Google receives your internet address when a page opens.',
      'ፊደላት ከGoogle Fonts ስለሚጫኑ ገጹ ሲከፈት Google የኢንተርኔት አድራሻዎን ያገኛል።',
    ],
  ],
]

const PAGES = ['', 'treatments', 'dentist', 'book', 'contact', 'privacy']
const NAV = [
  ['', 'home'],
  ['treatments', 'treatments'],
  ['dentist', 'dentist'],
  ['contact', 'contact'],
]

function render(lang) {
  const i = lang === 'am' ? 1 : 0
  const t = (k) => esc(UI[k][i])
  const l = (v) => esc(v[lang] || v.en)
  const root = lang === 'am' ? '/am/' : '/'
  const url = (page) => root + (page ? `${page}/` : '')
  const tel = `tel:${clinic.phone}`
  const tg = `<a class="btn line" data-telegram hidden target="_blank" rel="noopener">${t('telegram')}</a>`
  const banner = (title, lead) =>
    `<div class="banner"><h1 class="split">${title}</h1><div class="rule" aria-hidden="true">✦</div>${lead ? `<p>${lead}</p>` : ''}</div>`
  const cta = `<section class="cta"><h2 class="reveal">${t('ready')}</h2><div class="row center reveal"><a class="btn gold" href="${url('book')}">${t('book')}</a><a class="btn line" href="${tel}">${esc(clinic.phoneShown)}</a>${tg}</div></section>`
  const doctorCard = `<div class="doctor reveal"><figure>${doctor.photo ? `<img src="${esc(doctor.photo)}" alt="${l(doctor.name)}" loading="lazy">` : `${TOOTH}<figcaption>${t('photoSoon')}</figcaption>`}</figure><div><p class="eyebrow">${t('meet')}</p><h2>${l(doctor.name)}</h2><p>${l(doctor.title)}</p>${doctor.bio.en ? `<p>${l(doctor.bio)}</p>` : ''}<a class="btn gold" href="${url('book')}">${t('bookDoctor')}</a></div></div>`
  const ticker = `<div class="ticker" aria-hidden="true"><div>${[0, 1]
    .map(() => groups.map((g) => `<span>${l(g.name)}</span><i>✦</i>`).join(''))
    .join('')}</div></div>`

  // The model's tabs and tooth cards reuse the treatment list, so they cannot name something else.
  const names = (id, n) =>
    groups
      .find((g) => g.id === id)
      .items.slice(0, n)
      .map((x) => x[i])
  const kinds = {
    front: [l({ en: 'Front teeth', am: 'የፊት ጥርሶች' }), names('cosmetic', 2)],
    mid: [l({ en: 'Canines and premolars', am: 'ክራንቻና ቅድመ መንጋጋ' }), names('braces', 3)],
    molar: [l({ en: 'Molars', am: 'መንጋጋ' }), [...names('root', 1), ...names('restore', 3)]],
    wisdom: [l({ en: 'Wisdom teeth', am: 'የጥበብ ጥርስ' }), [groups[2].items[3][i]]],
    gum: [l({ en: 'Gums', am: 'ድድ' }), names('gums', 3)],
  }
  const tabs = [
    ['cosmetic', 1],
    ['braces', 2],
    ['implants', 3],
  ]
    .map(([id, stage]) => {
      const g = groups.find((x) => x.id === id)
      return `<button type="button" data-stage="${stage}" aria-pressed="false"><span>${l(g.name)}</span><small>${l(g.blurb)}</small></button>`
    })
    .join('')
  const explorer = `<section class="explore" id="explore"><h2 class="kicker reveal">${t('explore')}</h2><div class="rule" aria-hidden="true">✦</div><p class="lead reveal">${t('exploreLead')}</p>
<div class="panel reveal"><div class="tabs">${tabs}</div><div class="view"><canvas id="gl" role="img" aria-label="${t('modelLabel')}"></canvas><div id="poster">${TOOTH}<button type="button" class="btn gold" hidden>${t('load3d')}</button></div><p class="hint">${t('hint')}</p><aside id="card" aria-live="polite"><button type="button" aria-label="${t('close')}">×</button><strong></strong><ul></ul></aside></div></div>
<script type="application/json" id="kinds">${JSON.stringify(kinds).replace(/</g, '\\u003c')}</script></section>`

  const contactRows = [
    [t('phone'), `<a href="${tel}">${esc(clinic.phoneShown)}</a>`],
    [t('city'), l(clinic.city)],
    clinic.address.en && [t('address'), l(clinic.address)],
    clinic.hours.en && [t('hours'), l(clinic.hours)],
    clinic.email && [t('email2'), `<a href="mailto:${esc(clinic.email)}">${esc(clinic.email)}</a>`],
    clinic.mapUrl && [
      t('map'),
      `<a href="${esc(clinic.mapUrl)}" target="_blank" rel="noopener">${t('map')}</a>`,
    ],
  ]
    .filter(Boolean)
    .map(([k, v]) => `<div class="fact reveal"><h2>${k}</h2><p>${v}</p></div>`)
    .join('')

  const bodies = {
    '': {
      title: UI.headline[i],
      main: `<div class="hero"><picture><source media="(max-width:700px)" srcset="/assets/hero-800.jpg"><img src="/assets/hero-1600.jpg" alt="" fetchpriority="high"></picture>
<div class="hero-copy"><h1 class="split">${t('headline')}</h1><p>${t('welcome')} ${l(clinic.name)}</p><span class="row"><a class="btn gold" href="${url('treatments')}">${t('find')}</a><a class="btn line" href="${url('book')}">${t('book')}</a></span></div>
${site.placeholderPhoto ? `<small class="credit">${t('illustrative')}</small>` : ''}</div>
<div class="emblem" aria-hidden="true">${TOOTH}</div>
<section><h2 class="kicker reveal">${t('careA')} <em>${t('careB')}</em></h2><div class="rule" aria-hidden="true">✦</div><p class="lead reveal">${t('careLead')}</p>
<div class="cards">${groups.map((g, n) => `<a class="card reveal" style="--d:${(n % 4) * 90}ms" href="${url('treatments')}#${g.id}">${TOOTH}<h3>${l(g.name)}</h3><p>${l(g.blurb)}</p><span>${t('see')} →</span></a>`).join('')}</div></section>
${ticker}
${explorer}
<section>${doctorCard}</section>
<section><h2 class="kicker reveal">${t('steps')}</h2><div class="rule" aria-hidden="true">✦</div><ol class="steps">${[1, 2, 3].map((n) => `<li class="reveal" style="--d:${n * 120}ms"><b>${n}</b><h3>${t(`step${n}`)}</h3><p>${t(`step${n}b`)}</p></li>`).join('')}</ol></section>
${cta}`,
    },
    treatments: {
      title: UI.treatments[i],
      main: `${banner(t('treatments'), t('treatLead'))}
<nav class="chips" aria-label="${t('treatments')}">${groups.map((g) => `<a href="#${g.id}">${l(g.name)}</a>`).join('')}</nav>
${groups.map((g) => `<section class="group reveal" id="${g.id}"><div><h2>${l(g.name)}</h2><p>${l(g.blurb)}</p><a class="btn gold" href="${url('book')}">${t('book')}</a></div><ul>${g.items.map((x) => `<li>${esc(x[i])}</li>`).join('')}</ul></section>`).join('')}
${cta}`,
    },
    dentist: {
      title: UI.dentist[i],
      main: `${banner(t('dentist'), l(clinic.name))}<section>${doctorCard}</section>${cta}`,
    },
    book: {
      title: UI.bookTitle[i],
      main: `${banner(t('bookTitle'), t('bookLead'))}
<section><noscript><p class="notice">${t('noJs')} <a href="${tel}">${esc(clinic.phoneShown)}</a></p></noscript>
<form id="booking" class="form reveal" data-api="${esc(apiBase)}/api/public/${esc(site.clinicSlug)}">
<label>${t('first')}<input name="firstName" required minlength="2" maxlength="80" autocomplete="given-name"></label>
<label>${t('last')}<input name="lastName" required minlength="2" maxlength="80" autocomplete="family-name"></label>
<label>${t('phone')}<input name="phone" required inputmode="tel" autocomplete="tel" minlength="9" maxlength="24" placeholder="0911 234 567"></label>
<label>${t('email')}<input name="email" type="email" autocomplete="email"></label>
<label class="wide" data-doctor hidden>${t('doctor')}<select name="doctorId"></select></label>
<label class="wide">${t('date')}<input name="date" type="date" required><output></output></label>
<fieldset class="wide"><legend>${t('times')}</legend><div id="slots" aria-live="polite"></div></fieldset>
<label class="wide">${t('reason')}<textarea name="chiefComplaint" rows="3" maxlength="1000"></textarea></label>
<input name="website" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="notice wide" role="alert" hidden></p>
<button class="btn gold wide" disabled>${t('confirm')}</button>
</form>
<div id="done" class="done" hidden tabindex="-1"></div></section>`,
    },
    contact: {
      title: UI.contact[i],
      main: `${banner(t('contact'), l(clinic.name))}<section class="facts">${contactRows}</section>${cta}`,
    },
    privacy: {
      title: UI.privacy[i],
      main: `${banner(t('privacy'))}<section class="prose">${PRIVACY[0].map((p) => `<p class="reveal">${esc(p[i])}</p>`).join('')}</section>`,
    },
  }

  const page = (key, { title, main }) => {
    const full =
      key === ''
        ? `${clinic.name[lang]} | ${clinic.city[lang]}`
        : `${title} | ${clinic.short[lang]}`
    const description = `${clinic.name[lang]}, ${clinic.city[lang]}. ${UI.careLead[i]}`
    const other = (lang === 'am' ? '/' : '/am/') + (key && key !== '404' ? `${key}/` : '')
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Dentist',
      name: clinic.name.en,
      url: base,
      telephone: clinic.phone,
      address: { '@type': 'PostalAddress', addressLocality: clinic.city.en, addressCountry: 'ET' },
    }
    const links = NAV.map(
      ([p, k]) => `<a href="${url(p)}"${p === key ? ' aria-current="page"' : ''}>${t(k)}</a>`
    ).join('')
    return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${base}${url(key)}">
<link rel="alternate" hreflang="en" href="${base}/${key ? `${key}/` : ''}">
<link rel="alternate" hreflang="am" href="${base}/am/${key ? `${key}/` : ''}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${base}/assets/hero-1600.jpg">
<meta name="theme-color" content="#14476b">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500&family=Be+Vietnam+Pro:wght@300;400;500;600&family=Noto+Serif+Ethiopic:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="/assets/site.js" defer></script>
${key === 'book' ? '<script src="/assets/book.js" defer></script>\n' : ''}<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="${key === '' ? 'is-home' : 'is-inner'}" data-telegram-api="${esc(apiBase)}/api/public/${esc(site.clinicSlug)}/telegram" data-bot="${esc(site.telegramBot)}">
<a class="skip" href="#main">${t('skip')}</a>
<div class="progress" aria-hidden="true"></div>
<header>
<a class="logo" href="${url('')}"><img src="/assets/logo.png" alt="${l(clinic.name)}" width="332" height="163"></a>
<div class="head-right">
<div class="top"><span>${l(clinic.city)}</span><a href="${tel}">${esc(clinic.phoneShown)}</a><a class="lang" href="${other}" lang="${lang === 'am' ? 'en' : 'am'}">${lang === 'am' ? 'English' : 'አማርኛ'}</a><a class="btn gold" href="${url('book')}">${t('book')}</a><button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t('menu')}"><i></i><i></i><i></i></button></div>
<nav id="nav">${links}<a class="mobile-only" href="${url('book')}">${t('book')}</a></nav>
</div>
</header>
<main id="main">
${main}
</main>
<footer><a href="${url('privacy')}">${t('privacy')}</a><span>${l(clinic.name)}</span><a href="${tel}">${esc(clinic.phoneShown)}</a></footer>
<a class="sticky-book btn gold" href="${url('book')}"${key === 'book' ? ' hidden' : ''}>${t('book')}</a>
</body>
</html>
`
  }

  for (const key of PAGES) {
    const dir = join(out, lang === 'am' ? 'am' : '', key)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'index.html'), page(key, bodies[key]))
  }
  if (lang === 'en')
    writeFileSync(
      join(out, '404.html'),
      page('404', {
        title: UI.notFound[i],
        main: `${banner(t('notFound'))}<section class="row center"><a class="btn gold" href="/">${t('home')}</a></section>`,
      })
    )
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true })
cpSync(join(here, '../../public/assets/dr-addis-logo.png'), join(out, 'assets/logo.png'))
writeFileSync(
  join(out, 'assets/favicon.svg'),
  TOOTH.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg" fill="#14476b"')
)
render('en')
render('am')
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`)
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    '/',
    '/am/',
  ]
    .flatMap((r) => PAGES.map((p) => `<url><loc>${base}${r}${p ? `${p}/` : ''}</loc></url>`))
    .join('\n')}\n</urlset>\n`
)
console.log(`Built ${site.domain} into ${out}`)
