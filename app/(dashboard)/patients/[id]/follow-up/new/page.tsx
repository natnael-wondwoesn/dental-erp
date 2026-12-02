'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SignaturePad } from '@/components/ui/signature-pad'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'

interface Context {
  patient: { id: string; patientId: string; firstName: string; lastName: string }
  date: string
  appointment: {
    appointmentNo: string
    scheduledDate: string
    scheduledTime: string
    appointmentType: string
    status: string
    doctor: { firstName: string; lastName: string }
  } | null
}

export default function NewFollowUpNotePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const isGolden = useGoldenClinic()
  const [ctx, setCtx] = useState<Context | null>(null)
  const [loadError, setLoadError] = useState('')
  const [clinicalNotes, setClinicalNotes] = useState('')
  const [progressNotes, setProgressNotes] = useState('')
  const [signature, setSignature] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isGolden !== true) return
    fetch(`/api/patients/${id}/follow-ups/context`, { cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json()
        if (!r.ok) throw new Error(body.error || 'Failed to load')
        setCtx(body)
      })
      .catch((e) => setLoadError(e.message))
  }, [id, isGolden])

  if (isGolden === null) return <Loader2 className="h-5 w-5 animate-spin" />
  if (isGolden === false) {
    return <p className="p-6 text-sm text-muted-foreground">This page is not available.</p>
  }

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/patients/${id}/follow-ups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinicalNotes, progressNotes, signature }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save follow-up note')
      router.push(`/patients/${id}?followUpSaved=1`)
    } catch (e: any) {
      setError(e.message)
      setSaving(false)
    }
  }

  const appt = ctx?.appointment
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <button
        type="button"
        onClick={() => router.push(`/patients/${id}`)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#086be6]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to patient
      </button>
      <h1 className="text-2xl font-semibold">Add Follow-up Note</h1>
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Patient Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <div className="text-muted-foreground">Patient Name</div>
            <div className="font-medium" data-testid="followup-patient">
              {ctx ? `${ctx.patient.firstName} ${ctx.patient.lastName}` : '…'}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Date</div>
            <div className="font-medium" data-testid="followup-date">
              {ctx?.date ?? '…'}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Appointment</div>
            <div className="font-medium" data-testid="followup-appointment">
              {!ctx
                ? '…'
                : appt
                  ? `${appt.appointmentNo} · ${appt.scheduledDate} ${appt.scheduledTime} · ${appt.appointmentType.replace(/_/g, ' ')} · Dr. ${appt.doctor.firstName} ${appt.doctor.lastName}`
                  : 'No related appointment'}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Follow-up Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="clinical">Clinical Notes / Patient Updates</Label>
            <Textarea
              id="clinical"
              rows={8}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Current observations, patient complaints, condition updates and discussions"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="progress">Treatment / Progress Notes</Label>
            <Textarea
              id="progress"
              rows={8}
              value={progressNotes}
              onChange={(e) => setProgressNotes(e.target.value)}
              placeholder="Treatment provided, progress, recommendations and next steps"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Doctor&apos;s Signature</CardTitle>
        </CardHeader>
        <CardContent>
          <SignaturePad value={signature} onChange={setSignature} />
        </CardContent>
      </Card>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button
        onClick={save}
        disabled={saving || !ctx || !clinicalNotes.trim() || !progressNotes.trim() || !signature}
      >
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Follow-up Note
      </Button>
    </div>
  )
}
