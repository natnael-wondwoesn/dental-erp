// Online booking against the clinic's existing public API, so the site offers the same
// free times as the clinic app and the bookings land in the same calendar.
;(() => {
  const form = document.querySelector('#booking')
  const api = form.dataset.api
  const am = document.documentElement.lang === 'am'
  const say = (en, amharic) => (am ? amharic : en)
  const notice = form.querySelector('.notice')
  const submit = form.querySelector('button.btn')
  const slots = form.querySelector('#slots')
  const doctorField = form.querySelector('[data-doctor]')
  const { date, doctorId } = form.elements
  let time = ''
  let request = 0

  // The clinic works on Addis Ababa time, whatever the visitor's device is set to.
  date.min = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Addis_Ababa' }).format(new Date())

  // Amharic readers use the Ethiopian clock (same rule as the clinic app).
  function showTime(value) {
    const [h, m] = value.split(':').map(Number)
    const mm = String(m).padStart(2, '0')
    if (!am) return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`
    const period = h < 6 ? 'ሌሊት' : h < 12 ? 'ጠዋት' : h < 18 ? 'ቀን' : 'ማታ'
    return `${(h + 18) % 12 || 12}:${mm} ${period}`
  }
  const showDate = (value) =>
    new Intl.DateTimeFormat(am ? 'am-ET-u-ca-ethiopic' : 'en-GB', {
      timeZone: 'UTC',
      dateStyle: 'full',
    }).format(new Date(`${value}T00:00:00Z`))

  function problem(text) {
    notice.textContent = text || ''
    notice.hidden = !text
  }
  const unavailable = () =>
    say(
      'Online booking is not available right now. Please call the clinic.',
      'የመስመር ላይ ቀጠሮ አሁን አይሠራም። እባክዎ ይደውሉ።'
    )
  const ready = () => (submit.disabled = !(time && date.value))

  async function json(url, options) {
    const response = await fetch(url, options)
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw Object.assign(new Error(body.error), { status: response.status })
    return body
  }

  async function loadDoctors() {
    try {
      const { doctors } = await json(`${api}/doctors`)
      if (!doctors?.length) return problem(unavailable())
      for (const d of doctors) doctorId.add(new Option(`Dr. ${d.firstName} ${d.lastName}`, d.id))
      // One dentist means nothing to choose.
      doctorField.hidden = doctors.length === 1
      loadSlots()
    } catch {
      problem(unavailable())
    }
  }

  async function loadSlots() {
    const mine = ++request
    time = ''
    ready()
    slots.replaceChildren()
    form.querySelector('output').textContent = date.value ? showDate(date.value) : ''
    if (!date.value || !doctorId.value) {
      slots.textContent = say('Choose a day to see free times.', 'ነጻ ሰዓቶችን ለማየት ቀን ይምረጡ።')
      return
    }
    slots.textContent = say('Loading…', 'በመጫን ላይ…')
    try {
      const data = await json(
        `${api}/slots?date=${date.value}&doctorId=${encodeURIComponent(doctorId.value)}`
      )
      if (mine !== request) return
      const free = (data.slots || []).filter((s) => s.available)
      slots.replaceChildren()
      if (!free.length)
        slots.textContent = say(
          'No free times on this day. Please try another.',
          'በዚህ ቀን ነጻ ሰዓት የለም። ሌላ ቀን ይሞክሩ።'
        )
      free.forEach((slot, n) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = showTime(slot.time)
        b.setAttribute('aria-pressed', 'false')
        b.style.animationDelay = `${n * 25}ms`
        b.addEventListener('click', () => {
          time = slot.time
          for (const o of slots.children) o.setAttribute('aria-pressed', o === b)
          ready()
        })
        slots.append(b)
      })
    } catch {
      if (mine !== request) return
      slots.replaceChildren()
      problem(unavailable())
    }
  }

  date.addEventListener('change', () => {
    problem('')
    loadSlots()
  })
  doctorId.addEventListener('change', loadSlots)

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!time) return
    const values = Object.fromEntries(new FormData(form))
    submit.disabled = true
    problem('')
    try {
      const { appointment } = await json(`${api}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, time }),
      })
      done(appointment)
    } catch (error) {
      if (error.status === 409) {
        await loadSlots()
        problem(say('That time was just taken. Choose another.', 'ያ ሰዓት ተይዟል። ሌላ ይምረጡ።'))
      } else if (error.status === 400)
        problem(
          say('Please check your name, mobile number and time.', 'እባክዎ ስም፣ ስልክ እና ሰዓቱን ያረጋግጡ።')
        )
      else problem(unavailable())
      ready()
    }
  })

  function done(appointment) {
    const box = document.querySelector('#done')
    box.innerHTML =
      '<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"/><path d="M17 29l8 8 15-17"/></svg><h2></h2><p></p><p></p><p></p>'
    const [title, ref, when, save] = box.querySelectorAll('h2, p')
    title.textContent = say('Your appointment is booked', 'ቀጠሮዎ ተይዟል')
    ref.textContent = `${say('Reference', 'ማመሳከሪያ')}: ${appointment.appointmentNo}`
    when.textContent = `${showDate(String(appointment.date).slice(0, 10))}, ${showTime(appointment.time)}`
    save.textContent = say('Please save this reference.', 'እባክዎ ይህን ቁጥር ይያዙ።')
    const bot = document.documentElement.dataset.bot
    if (bot) {
      const a = document.createElement('a')
      a.className = 'btn gold'
      a.href = `https://t.me/${bot}`
      a.target = '_blank'
      a.rel = 'noopener'
      a.textContent = say('Get a reminder on Telegram', 'ማስታወሻ በቴሌግራም')
      box.append(a)
    }
    form.hidden = true
    box.hidden = false
    box.focus()
  }

  // The booking page has no Telegram button of its own, so ask for the bot here.
  fetch(`${api}/telegram`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const name = document.body.dataset.bot || d?.username
      if (name && /^\w{5,32}$/.test(name)) document.documentElement.dataset.bot = name
    })
    .catch(() => {})
  loadDoctors()
})()
