'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface TreatmentRecord {
  id: string
  patientId: string
  name: string
  phone: string
  sessions: number
  lastVisit: string
}

/** Golden's treatment page: one record per patient, most recently seen first. */
export function GoldenTreatmentRecords() {
  const [query, setQuery] = useState('')
  const [records, setRecords] = useState<TreatmentRecord[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`/api/patients/treatment-records?search=${encodeURIComponent(query.trim())}`, {
        cache: 'no-store',
      })
        .then(async (r) => {
          const body = await r.json()
          if (!r.ok) throw new Error(body.error || 'Failed to load')
          setRecords(body.records)
          setError('')
        })
        .catch((e) => setError(e.message))
    }, 250)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Treatment Records</h1>
        <p className="text-sm text-muted-foreground">
          Open a patient to write today&apos;s visit. A first visit starts with New Assessment on
          the patient&apos;s page.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label="Search treatment records"
          className="max-w-sm"
          placeholder="Search name, phone or ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button asChild variant="outline">
          <Link href="/patients">Go to patients</Link>
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!records && !error && <Loader2 className="h-5 w-5 animate-spin" />}
      {records?.length === 0 && (
        <p className="text-sm text-muted-foreground">No treatment records yet.</p>
      )}
      <ul className="divide-y rounded-xl border bg-white">
        {records?.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div>
              <div className="font-medium">{r.name}</div>
              <div className="text-muted-foreground">
                {r.patientId} · {r.phone}
              </div>
            </div>
            <div className="text-muted-foreground">
              {r.sessions} visit(s) · last {new Date(r.lastVisit).toLocaleDateString()}
            </div>
            <Button asChild size="sm">
              <Link href={`/treatments/patient/${r.id}`}>Open record</Link>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
