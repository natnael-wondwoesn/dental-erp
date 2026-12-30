import { prisma } from '@/lib/prisma'
import { assembleHmsReport } from '@/lib/hms/report'
import { buildCentralRegister } from '@/lib/hms/central-register'
import { isGoodNewsClinicName } from '@/lib/clinic-flags'

const DAY_MS = 86_400_000
export const MAX_PERIOD_DAYS = 400
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** Validates ?from=&to= (inclusive YYYY-MM-DD). */
export function parsePeriod(from: string | null, to: string | null) {
  if (!from || !to || !ISO_DAY.test(from) || !ISO_DAY.test(to)) {
    return { ok: false as const, error: 'from and to must be dates (YYYY-MM-DD).' }
  }
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) {
    return { ok: false as const, error: 'The end date must not be before the start date.' }
  }
  if ((b - a) / DAY_MS >= MAX_PERIOD_DAYS) {
    return { ok: false as const, error: `A report covers at most ${MAX_PERIOD_DAYS} days.` }
  }
  return { ok: true as const, from, to }
}

const localDay = (date: Date, timeZone: string) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(date)
  } catch {
    return localDay(date, 'Africa/Addis_Ababa')
  }
}

/**
 * Gathers everything the clinic's system knows about the period. An attendance is a patient seen on
 * a day: an appointment that was checked in / in progress / completed, or any treatment, assessment,
 * follow-up note or HMS diagnosis recorded that day.
 */
export async function loadHmsReport(hospitalId: string, from: string, to: string) {
  const hospital = await prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: { timezone: true, name: true },
  })
  const tz = hospital?.timezone || 'Africa/Addis_Ababa'
  const start = new Date(Date.parse(`${from}T00:00:00Z`) - DAY_MS)
  const end = new Date(Date.parse(`${to}T00:00:00Z`) + 2 * DAY_MS)
  const created = { gte: start, lt: end }
  const select = { patientId: true, createdAt: true }

  const [appointments, treatments, assessments, followUps, diagnoses, diseases] = await Promise.all(
    [
      prisma.appointment.findMany({
        where: {
          hospitalId,
          scheduledDate: { gte: new Date(`${from}T00:00:00Z`), lte: new Date(`${to}T00:00:00Z`) },
          status: { in: ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'] },
        },
        select: { patientId: true, scheduledDate: true },
      }),
      prisma.treatment.findMany({ where: { hospitalId, createdAt: created }, select }),
      prisma.patientAssessment.findMany({ where: { hospitalId, createdAt: created }, select }),
      prisma.patientFollowUp.findMany({ where: { hospitalId, createdAt: created }, select }),
      prisma.hmsDiagnosis.findMany({
        where: { hospitalId, createdAt: created },
        select: { patientId: true, diseaseId: true, createdAt: true },
      }),
      prisma.hmsDisease.findMany({
        where: { hospitalId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, code: true, name: true },
      }),
    ]
  )

  const inRange = (day: string) => day >= from && day <= to
  const stamped = (rows: { patientId: string; createdAt: Date }[]) =>
    rows
      .map((r) => ({ patientId: r.patientId, day: localDay(r.createdAt, tz) }))
      .filter((e) => inRange(e.day))
  const diagnosisEvents = diagnoses
    .map((d) => ({
      patientId: d.patientId,
      diseaseId: d.diseaseId,
      day: localDay(d.createdAt, tz),
    }))
    .filter((e) => inRange(e.day))

  const attendance = [
    ...appointments.map((a) => ({
      patientId: a.patientId,
      day: a.scheduledDate.toISOString().slice(0, 10),
    })),
    ...stamped(treatments),
    ...stamped(assessments),
    ...stamped(followUps),
    ...diagnosisEvents.map((d) => ({ patientId: d.patientId, day: d.day })),
  ]

  const ids = [...new Set(attendance.map((e) => e.patientId))]
  const people = ids.length
    ? await prisma.patient.findMany({
        where: { hospitalId, id: { in: ids } },
        select: { id: true, dateOfBirth: true, age: true, gender: true, createdAt: true },
      })
    : []

  // Good News also keeps the central register, which lists a newly registered patient too.
  const register = isGoodNewsClinicName(hospital?.name)
    ? await loadCentralRegister(hospitalId, attendance, { from, to, tz, created })
    : undefined

  const report = assembleHmsReport({
    from,
    to,
    attendance,
    diagnoses: diagnosisEvents,
    diseases,
    patients: people.map((p) => ({
      id: p.id,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
      gender: p.gender,
      age: p.age,
      registeredOn: p.createdAt.toISOString().slice(0, 10),
    })),
  })
  return { ...report, register }
}

async function loadCentralRegister(
  hospitalId: string,
  attendance: { patientId: string; day: string }[],
  period: { from: string; to: string; tz: string; created: { gte: Date; lt: Date } }
) {
  const { from, to, tz, created } = period
  const registrations = (
    await prisma.patient.findMany({
      where: { hospitalId, createdAt: created },
      select: { id: true, createdAt: true },
    })
  )
    .map((p) => ({ patientId: p.id, day: localDay(p.createdAt, tz) }))
    .filter((e) => e.day >= from && e.day <= to)
  const events = [...attendance, ...registrations]
  const ids = [...new Set(events.map((e) => e.patientId))]
  const people = ids.length
    ? await prisma.patient.findMany({
        where: { hospitalId, id: { in: ids } },
        select: {
          id: true,
          patientId: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          age: true,
          gender: true,
          createdAt: true,
          disabilityStatus: true,
          paymentType: true,
        },
      })
    : []
  return buildCentralRegister(
    events,
    people.map((p) => ({
      id: p.id,
      mrn: p.patientId,
      name: `${p.firstName} ${p.lastName}`.trim(),
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
      gender: p.gender,
      age: p.age,
      registeredOn: p.createdAt.toISOString().slice(0, 10),
      disabilityStatus: p.disabilityStatus,
      paymentType: p.paymentType,
    }))
  )
}
