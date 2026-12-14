import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { PublicBookingForm } from '@/components/site/public-booking-form'
import { LanguageProvider } from '@/lib/i18n'

function response(body: unknown, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response)
}

describe('PublicBookingForm', () => {
  // Async UI steps are slow on shared CI runners; the 1s default flakes.
  beforeAll(() => configure({ asyncUtilTimeout: 5000 }))
  afterAll(() => configure({ asyncUtilTimeout: 1000 }))

  beforeEach(() => vi.restoreAllMocks())

  it('loads public doctors without requiring staff or patient authentication', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      response({
        hospitalName: 'D/R Lemlem Special Dental Clinic',
        doctors: [{ id: 'd1', firstName: 'Selam', lastName: 'Abebe', specialization: 'General' }],
      })
    )

    render(
      <LanguageProvider>
        <PublicBookingForm clinicSlug="demo-dental-clinic" />
      </LanguageProvider>
    )

    expect(await screen.findByRole('option', { name: /selam abebe/i })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/public/demo-dental-clinic/doctors')
  })

  /** Answers each public endpoint by its URL, so the order the form asks in does not matter. */
  function routeFetch(booking: unknown) {
    return vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      if (url.endsWith('/doctors'))
        return response({
          doctors: [{ id: 'd1', firstName: 'Selam', lastName: 'Abebe', specialization: null }],
        })
      if (url.includes('/slots')) return response({ slots: [{ time: '10:00', available: true }] })
      if (url.endsWith('/telegram')) return response({ username: null })
      return response(booking)
    })
  }

  async function fillAndConfirm() {
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }))
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Abel' } })
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Tesfaye' } })
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '0911234567' } })
    fireEvent.click(screen.getByRole('button', { name: /confirm appointment/i }))
  }

  const booked = {
    appointment: {
      appointmentNo: 'APT-WEB-123',
      date: '2099-03-15',
      time: '10:00',
      doctor: 'Dr. Selam Abebe',
    },
  }

  it('loads free slots and sends a complete public booking', async () => {
    const fetchMock = routeFetch(booked)

    render(
      <LanguageProvider>
        <PublicBookingForm clinicSlug="demo-dental-clinic" />
      </LanguageProvider>
    )
    fireEvent.change(await screen.findByLabelText(/choose a doctor/i), { target: { value: 'd1' } })
    fireEvent.change(screen.getByLabelText(/appointment date/i), {
      target: { value: '2099-03-15' },
    })
    await fillAndConfirm()

    expect(await screen.findByText('APT-WEB-123')).toBeInTheDocument()
    expect(screen.getByText(/Dr\. Selam Abebe/)).toBeInTheDocument()
    const bookingCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/book'))!
    expect(bookingCall[0]).toBe('/api/public/demo-dental-clinic/book')
    expect(JSON.parse(String((bookingCall[1] as RequestInit).body))).toMatchObject({
      firstName: 'Abel',
      lastName: 'Tesfaye',
      phone: '0911234567',
      doctorId: 'd1',
      time: '10:00',
    })
  })

  it('does not ask for or show a doctor when the clinic has only one', async () => {
    const fetchMock = routeFetch(booked)

    render(
      <LanguageProvider>
        <PublicBookingForm clinicSlug="demo-dental-clinic" singleDoctor />
      </LanguageProvider>
    )
    expect(screen.queryByLabelText(/choose a doctor/i)).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/appointment date/i), {
      target: { value: '2099-03-15' },
    })
    await fillAndConfirm()

    expect(await screen.findByText('APT-WEB-123')).toBeInTheDocument()
    expect(screen.queryByText(/Selam Abebe/)).not.toBeInTheDocument()
    const slotsCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/slots'))!
    expect(String(slotsCall[0])).toBe('/api/public/demo-dental-clinic/slots?date=2099-03-15')
    const bookingCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/book'))!
    expect(JSON.parse(String((bookingCall[1] as RequestInit).body))).not.toHaveProperty('doctorId')
  })

  it('offers Telegram reminders after booking when the clinic has a bot', async () => {
    routeFetch(booked)
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      if (url.endsWith('/telegram')) return response({ username: 'melody_dental_bot' })
      if (url.endsWith('/doctors')) return response({ doctors: [] })
      if (url.includes('/slots')) return response({ slots: [{ time: '10:00', available: true }] })
      return response(booked)
    })

    render(
      <LanguageProvider>
        <PublicBookingForm clinicSlug="demo-dental-clinic" singleDoctor />
      </LanguageProvider>
    )
    fireEvent.change(screen.getByLabelText(/appointment date/i), {
      target: { value: '2099-03-15' },
    })
    await fillAndConfirm()

    const link = await screen.findByRole('link', { name: /open telegram/i })
    expect(link).toHaveAttribute('href', 'https://t.me/melody_dental_bot')
  })
})
