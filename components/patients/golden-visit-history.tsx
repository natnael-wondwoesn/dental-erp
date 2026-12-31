'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface Visit {
  id: string
  followUpNo: string
  clinicalNotes: string
  progressNotes: string
  signature: string
  createdAt: string
  doctor?: { firstName: string; lastName: string } | null
}

const dateTime = (v: string) => {
  const d = new Date(v)
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

/**
 * Golden's return visits: a blank box for today's visit, then every earlier visit, newest first.
 * Each save is a new record; earlier ones are never changed or removed.
 */
export function VisitHistorySection({ patientId, canAdd }: { patientId: string; canAdd: boolean }) {
  const [visits, setVisits] = useState<Visit[] | null>(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/patients/${patientId}/follow-ups`, { cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to load visits')
      setVisits(body.followUps)
    } catch (e: any) {
      setError(e.message)
    }
  }, [patientId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/patients/${patientId}/follow-ups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitNotes: notes }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save the visit')
      setNotes('')
      await load()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-4 rounded-[22px] border border-slate-100 bg-white p-5 shadow-[0_8px_30px_rgba(28,55,90,.06)] sm:p-7">
      <h2 className="text-lg font-semibold">Visit History</h2>
      {canAdd && (
        <div className="space-y-2">
          <Textarea
            aria-label="Visit notes and treatment details"
            placeholder="Visit notes and treatment details for today"
            rows={5}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <Button onClick={save} disabled={saving || !notes.trim()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Visit
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!visits && !error && <Loader2 className="h-4 w-4 animate-spin" />}
      {visits?.length === 0 && <p className="text-sm text-slate-500">No return visits yet.</p>}
      <ul className="divide-y">
        {visits?.map((v) => (
          <li key={v.id} className="space-y-1 py-3 text-sm">
            <div className="font-medium">
              {dateTime(v.createdAt)} · Dr. {v.doctor?.firstName} {v.doctor?.lastName}
              <span className="ml-2 text-slate-400">{v.followUpNo}</span>
            </div>
            {/* Notes saved with the earlier two-box form still show their first box and signature. */}
            {v.clinicalNotes && <p className="whitespace-pre-wrap">{v.clinicalNotes}</p>}
            <p className="whitespace-pre-wrap">{v.progressNotes}</p>
            {v.signature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.signature} alt="Doctor's signature" className="h-16 rounded border" />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
