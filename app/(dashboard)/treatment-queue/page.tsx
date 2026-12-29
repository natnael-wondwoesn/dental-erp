'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'

type Status = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED'

interface Item {
  id: string
  status: Status
  createdAt: string
  procedure: { name: string }
  patient: { id: string; patientId: string; firstName: string; lastName: string }
  doctor: { id: string; firstName: string; lastName: string }
}
interface Named {
  id: string
  firstName: string
  lastName: string
}
interface Patient extends Named {
  patientId: string
  phone: string
}
interface Procedure {
  id: string
  name: string
}

const SECTIONS: { status: Status; title: string; color: string }[] = [
  { status: 'PLANNED', title: 'Waiting', color: 'border-l-amber-500' },
  { status: 'IN_PROGRESS', title: 'With the doctor', color: 'border-l-blue-500' },
  { status: 'COMPLETED', title: 'Done today', color: 'border-l-green-500' },
]

const fullName = (person: Named) => `${person.firstName} ${person.lastName}`.trim()

/** One card per patient and doctor, keeping arrival order. */
function visits(items: Item[]) {
  const grouped = new Map<string, Item[]>()
  for (const item of items) {
    const key = `${item.patient.id}|${item.doctor.id}`
    grouped.set(key, [...(grouped.get(key) ?? []), item])
  }
  return [...grouped.values()]
}

async function getJson(url: string) {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(url)
  return response.json()
}

function AssignForm({ onAssigned }: { onAssigned: () => void }) {
  const { toast } = useToast()
  const [patients, setPatients] = useState<Patient[]>([])
  const [doctors, setDoctors] = useState<Named[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [search, setSearch] = useState('')
  const [treatmentSearch, setTreatmentSearch] = useState('')
  const [patient, setPatient] = useState<Patient | null>(null)
  const [doctorId, setDoctorId] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      getJson('/api/patients?all=true'),
      getJson('/api/staff/doctors'),
      getJson('/api/procedures?all=true&isActive=true'),
    ])
      .then(([p, d, t]) => {
        setPatients(p.patients ?? [])
        setDoctors(d.doctors ?? [])
        setProcedures(t.procedures ?? [])
      })
      .catch(() => toast({ variant: 'destructive', title: 'Could not load the lists' }))
  }, [toast])

  const words = search.trim().toLowerCase()
  const matches = words
    ? patients
        .filter((p) => `${fullName(p)} ${p.patientId} ${p.phone}`.toLowerCase().includes(words))
        .slice(0, 6)
    : []
  const listed = procedures.filter((p) =>
    p.name.toLowerCase().includes(treatmentSearch.trim().toLowerCase())
  )

  const send = async () => {
    if (!patient) return
    setSaving(true)
    const response = await fetch('/api/treatment-queue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId: patient.id, doctorId, procedureIds: chosen }),
    })
    setSaving(false)
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      toast({ variant: 'destructive', title: body.error || 'Could not send the patient' })
      return
    }
    toast({ title: `${fullName(patient)} sent to the doctor` })
    setPatient(null)
    setSearch('')
    setTreatmentSearch('')
    setChosen([])
    onAssigned()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send a patient to a doctor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="font-semibold">1. Patient</p>
          {patient ? (
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-lg">
                {fullName(patient)} · {patient.patientId}
              </span>
              <Button variant="outline" onClick={() => setPatient(null)}>
                Change
              </Button>
            </div>
          ) : (
            <>
              <Input
                aria-label="Find patient"
                placeholder="Type a name, card number or phone"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {matches.map((p) => (
                <Button
                  key={p.id}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setPatient(p)}
                >
                  {fullName(p)} · {p.patientId}
                </Button>
              ))}
              {words && matches.length === 0 && (
                <p className="text-muted-foreground">
                  No patient found.{' '}
                  <Link className="underline" href="/patients/new">
                    Register a new patient
                  </Link>
                </p>
              )}
            </>
          )}
        </div>

        <div className="space-y-2">
          <p className="font-semibold">2. Doctor</p>
          <div className="flex flex-wrap gap-2">
            {doctors.map((doctor) => (
              <Button
                key={doctor.id}
                size="lg"
                variant={doctorId === doctor.id ? 'default' : 'outline'}
                aria-pressed={doctorId === doctor.id}
                onClick={() => setDoctorId(doctor.id)}
              >
                Dr. {fullName(doctor).replace(/^Dr\.?\s*/i, '')}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-semibold">
            3. Treatment{chosen.length > 0 && ` (${chosen.length} chosen)`}
          </p>
          <Input
            aria-label="Find treatment"
            placeholder="Type to find a treatment"
            value={treatmentSearch}
            onChange={(event) => setTreatmentSearch(event.target.value)}
          />
          <div className="grid max-h-64 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
            {listed.map((procedure) => (
              <label key={procedure.id} className="flex cursor-pointer items-center gap-2 p-1.5">
                <Checkbox
                  checked={chosen.includes(procedure.id)}
                  onCheckedChange={(checked) =>
                    setChosen((current) =>
                      checked
                        ? [...current, procedure.id]
                        : current.filter((id) => id !== procedure.id)
                    )
                  }
                />
                {procedure.name}
              </label>
            ))}
          </div>
        </div>

        <Button
          size="lg"
          className="w-full"
          disabled={!patient || !doctorId || chosen.length === 0 || saving}
          onClick={send}
        >
          {saving ? 'Sending…' : 'Send to doctor'}
        </Button>
      </CardContent>
    </Card>
  )
}

export default function TreatmentQueuePage() {
  const { toast } = useToast()
  const [items, setItems] = useState<Item[] | null>(null)
  const [canAssign, setCanAssign] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    getJson('/api/treatment-queue')
      .then((body) => {
        setItems(body.items)
        setCanAssign(body.canAssign)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])

  // New patients appear on the doctor's screen without reloading the page.
  useEffect(() => {
    load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [load])

  const act = async (group: Item[], action: 'start' | 'done' | 'cancel') => {
    const response = await fetch('/api/treatment-queue', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: group.map((item) => item.id), action }),
    })
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      toast({ variant: 'destructive', title: body.error || 'Could not save' })
    }
    load()
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Treatment Queue</h1>
        <p className="text-muted-foreground">
          {canAssign ? 'All doctors. The list refreshes by itself.' : 'Your patients, in order.'}
        </p>
      </div>
      {failed && <p className="text-destructive">Could not refresh. Trying again…</p>}
      {canAssign && <AssignForm onAssigned={load} />}

      {items &&
        SECTIONS.map((section) => {
          const cards = visits(items.filter((item) => item.status === section.status))
          return (
            <section key={section.status} className="space-y-2">
              <h2 className="text-lg font-semibold">
                {section.title} ({cards.length})
              </h2>
              {cards.length === 0 && <p className="text-muted-foreground">Nobody.</p>}
              {cards.map((group, index) => (
                <Card key={group[0].id} className={`border-l-4 ${section.color}`}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <Link
                        className="text-lg font-semibold hover:underline"
                        href={`/patients/${group[0].patient.id}`}
                      >
                        {section.status === 'PLANNED' && `${index + 1}. `}
                        {fullName(group[0].patient)}
                      </Link>
                      <p>{group.map((item) => item.procedure.name).join(', ')}</p>
                      <p className="text-muted-foreground text-sm">
                        {group[0].patient.patientId}
                        {canAssign &&
                          ` · Dr. ${fullName(group[0].doctor).replace(/^Dr\.?\s*/i, '')}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {section.status === 'PLANNED' && (
                        <Button size="lg" onClick={() => act(group, 'start')}>
                          Start
                        </Button>
                      )}
                      {section.status === 'IN_PROGRESS' && (
                        <Button size="lg" onClick={() => act(group, 'done')}>
                          Done
                        </Button>
                      )}
                      {canAssign && section.status === 'PLANNED' && (
                        <Button size="lg" variant="outline" onClick={() => act(group, 'cancel')}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </section>
          )
        })}
    </div>
  )
}
