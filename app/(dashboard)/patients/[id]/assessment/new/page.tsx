'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoldenOrthoCardForm } from '@/components/patients/golden-ortho-card-form'
import { emptyGoldenOrthoCard, type GoldenOrthoCard } from '@/lib/golden-ortho-card'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'
import { useTenantAccess } from '@/components/saas/tenant-access'

const ageOf = (dob?: string | null) => {
  if (!dob) return ''
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) age -= 1
  return age >= 0 ? String(age) : ''
}

/** Golden's Orthodontic Examination Card. Opens blank; only registration details are filled in. */
export default function NewGoldenAssessmentPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const isGolden = useGoldenClinic()
  const [card, setCard] = useState<GoldenOrthoCard>(emptyGoldenOrthoCard)
  const [date, setDate] = useState('')
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const hasHms = useTenantAccess()?.modules.includes('hms' as never) === true
  const [diseases, setDiseases] = useState<{ id: string; code: string; name: string }[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (isGolden !== true) return
    Promise.all([
      fetch(`/api/patients/${id}`, { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json()),
      fetch(`/api/patients/${id}/follow-ups/context`, { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([patientRes, me, ctx]) => {
        const p = patientRes.patient ?? patientRes
        setDate(ctx?.date ?? '')
        setCard((c) => ({
          ...c,
          patientId: p.patientId ?? '',
          patientName: `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim(),
          // Patients are often registered with an age and no birth date.
          age: p.age != null ? String(p.age) : ageOf(p.dateOfBirth),
          sex: p.gender === 'MALE' ? 'M' : p.gender === 'FEMALE' ? 'F' : '',
          address: p.address ?? '',
          tel: p.phone ?? '',
          doctorName: me?.name ? `Dr. ${me.name}` : '',
        }))
        setReady(true)
      })
      .catch(() => setError('Could not load the patient.'))
  }, [id, isGolden])

  useEffect(() => {
    if (!hasHms) return
    fetch('/api/hms/diseases', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { diseases: [] }))
      .then((b) => setDiseases((b.diseases as any[]).filter((d) => d.isActive)))
      .catch(() => setDiseases([]))
  }, [hasHms])

  if (isGolden === null) return <Loader2 className="h-5 w-5 animate-spin" />
  if (isGolden === false) {
    return <p className="p-6 text-sm text-muted-foreground">This page is not available.</p>
  }

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/patients/${id}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card, hmsDiseaseIds: picked }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save the examination card')
      const orthodontic = window.location.search.includes('from=orthodontics')
      router.push(orthodontic ? `/patients/${id}/braces` : `/patients/${id}?assessmentSaved=1`)
    } catch (e: any) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <button
        type="button"
        onClick={() => router.push(`/patients/${id}`)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#086be6]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to patient
      </button>
      <div>
        <h1 className="text-2xl font-semibold">Orthodontic Examination Card</h1>
        <p className="text-sm text-muted-foreground">Patient Record</p>
      </div>
      {ready ? (
        <GoldenOrthoCardForm value={card} onChange={setCard} dateLabel={date} />
      ) : (
        !error && <Loader2 className="h-5 w-5 animate-spin" />
      )}
      {hasHms && diseases.length > 0 && (
        <section className="space-y-2 rounded-lg border p-3" data-testid="hms-diagnoses">
          <h2 className="text-sm font-semibold">Diagnosis for the Ministry (HMS) report</h2>
          <p className="text-xs text-muted-foreground">
            Ticked diseases are counted on the monthly OPD disease report when you save.
          </p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {diseases.map((d) => (
              <li key={d.id}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(d.id)}
                    onChange={(e) =>
                      setPicked(
                        e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id)
                      )
                    }
                  />
                  {d.code ? `${d.code} · ` : ''}
                  {d.name}
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button onClick={save} disabled={saving || !ready}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Assessment
      </Button>
    </div>
  )
}
