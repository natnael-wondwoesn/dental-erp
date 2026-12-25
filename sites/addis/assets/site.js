// Motion, menu, Telegram links and the decision whether to load the 3D model.
;(() => {
  const $ = (s) => document.querySelector(s)
  const $$ = (s) => [...document.querySelectorAll(s)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Headline words rise one by one. The full sentence stays readable to screen readers.
  if (!reduced)
    $$('.split').forEach((h) => {
      const words = h.textContent.trim().split(/\s+/)
      h.setAttribute('aria-label', words.join(' '))
      h.innerHTML = ''
      words.forEach((word, n) => {
        const outer = document.createElement('span')
        const inner = document.createElement('span')
        outer.className = 'word'
        outer.setAttribute('aria-hidden', 'true')
        inner.style.setProperty('--n', n)
        inner.textContent = word
        outer.append(inner)
        h.append(outer, ' ')
      })
    })

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.classList.add('on')
          reveal.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -6% 0px' }
    )
    $$('.reveal').forEach((el) => reveal.observe(el))

    // Highlight the treatment group being read.
    const spy = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const chip = $(`.chips a[href="#${e.target.id}"]`)
          chip?.classList.toggle('on', e.isIntersecting)
        }),
      { rootMargin: '-40% 0px -55% 0px' }
    )
    $$('.group').forEach((el) => spy.observe(el))
  } else $$('.reveal').forEach((el) => el.classList.add('on'))

  const header = $('header')
  const hero = $('.hero')
  let ticking = false
  function onScroll() {
    ticking = false
    const max = document.documentElement.scrollHeight - innerHeight
    header.classList.toggle('solid', scrollY > 60)
    $('.sticky-book')?.classList.toggle('show', scrollY > 420)
    $('.progress').style.setProperty('--scroll', max > 0 ? scrollY / max : 0)
    if (hero && !reduced && scrollY < innerHeight)
      hero.style.setProperty('--parallax', `${scrollY * 0.18}px`)
  }
  addEventListener(
    'scroll',
    () => {
      if (!ticking) requestAnimationFrame(onScroll)
      ticking = true
    },
    { passive: true }
  )
  onScroll()

  const burger = $('.burger')
  const nav = $('#nav')
  const setMenu = (open) => {
    nav.classList.toggle('open', open)
    burger.setAttribute('aria-expanded', open)
  }
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
  nav.addEventListener('click', () => setMenu(false))
  addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false))

  // Telegram: shown only once the clinic has connected its bot (in the ERP, or in content.json).
  async function telegram() {
    let name = document.body.dataset.bot
    if (!name)
      name = await fetch(document.body.dataset.telegramApi)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d?.username)
        .catch(() => null)
    if (!name || !/^\w{5,32}$/.test(name)) return
    document.documentElement.dataset.bot = name
    $$('[data-telegram]').forEach((a) => {
      a.href = `https://t.me/${name}`
      a.hidden = false
    })
  }
  if ($('[data-telegram]')) telegram()

  // 3D model: loaded on demand, never automatically on slow or motion-sensitive devices.
  const canvas = $('#gl')
  if (!canvas) return
  const link = navigator.connection
  const light =
    reduced ||
    link?.saveData ||
    /2g/.test(link?.effectiveType || '') ||
    (navigator.deviceMemory || 8) <= 2
  const load = () => {
    const script = document.createElement('script')
    script.src = '/assets/mouth.js'
    document.head.append(script)
  }
  const button = $('#poster button')
  if (light) {
    button.hidden = false
    button.addEventListener('click', load, { once: true })
  } else {
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        near.disconnect()
        load()
      },
      { rootMargin: '400px' }
    )
    near.observe(canvas)
  }
})()
