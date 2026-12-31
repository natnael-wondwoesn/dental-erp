'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { GoldenOrthoCardForm } from '@/components/patients/golden-ortho-card-form'
import {
  goldenAssessmentDate,
  parseGoldenOrthoCard,
  type GoldenOrthoCard,
} from '@/lib/golden-ortho-card'

interface Row {
  id: string
  treatmentNo: string
  card: string | null
  createdAt: string
  doctor?: { firstName: string; lastName: string } | null
}

const day = goldenAssessmentDate

/** Saved examination cards, newest first. Each one opens read-only with its own original date. */
export function GoldenAssessmentsSection({
  patientId,
  canAdd,
  orthodontic = false,
}: {
  patientId: string
  canAdd: boolean
  /** Shown under Orthodontics: card history wording, and a new card returns there. */
  orthodontic?: boolean
}) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<{ row: Row; card: GoldenOrthoCard } | null>(null)

  useEffect(() => {
    fetch(`/api/patients/${patientId}/assessments`, { cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json()
        if (!r.ok) throw new Error(body.error || 'Failed to load')
        setRows((body.assessments as Row[]).filter((a) => a.card))
      })
      .catch((e) => setError(e.message))
  }, [patientId])

  return (
    <section className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-[0_8px_30px_rgba(28,55,90,.06)] sm:p-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {orthodontic ? 'Examination Card History' : 'Assessments'}
        </h2>
        {canAdd && (
          <Button asChild size="sm">
            <Link
              href={`/patients/${patientId}/assessment/new${orthodontic ? '?from=orthodontics' : ''}`}
            >
              {orthodontic ? 'New Examination Card' : 'New Assessment'}
            </Link>
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!rows && !error && <Loader2 className="h-4 w-4 animate-spin" />}
      {rows?.length === 0 && (
        <p className="text-sm text-slate-500">
          {orthodontic ? 'No examination cards yet.' : 'No assessments yet.'}
        </p>
      )}
      <ul className="divide-y">
        {rows?.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-medium">
                {r.treatmentNo} · {day(r.createdAt)}
              </div>
              <div className="text-slate-500">
                Dr. {r.doctor?.firstName} {r.doctor?.lastName}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const card = parseGoldenOrthoCard(r.card)
                if (card) setOpen({ row: r, card })
              }}
            >
              View
            </Button>
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-6xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>Orthodontic Examination Card · {open.row.treatmentNo}</DialogTitle>
                <DialogDescription>Saved {day(open.row.createdAt)}. Read-only.</DialogDescription>
              </DialogHeader>
              <Button asChild variant="outline" size="sm" className="w-fit">
                <Link
                  href={`/golden-orthodontic-print/${patientId}/${open.row.id}`}
                  target="_blank"
                >
                  Print card
                </Link>
              </Button>
              <GoldenOrthoCardForm value={open.card} readOnly dateLabel={day(open.row.createdAt)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
