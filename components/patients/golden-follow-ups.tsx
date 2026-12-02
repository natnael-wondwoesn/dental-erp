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

interface FollowUp {
  id: string
  followUpNo: string
  clinicalNotes: string
  progressNotes: string
  signature: string
  createdAt: string
  doctor?: { firstName: string; lastName: string } | null
  appointment?: { appointmentNo: string; scheduledDate: string; scheduledTime: string } | null
}

const dateTime = (v: string) => {
  const d = new Date(v)
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

/** Follow-up Notes inside the patient's profile: newest first, each openable read-only. */
export function FollowUpNotesSection({
  patientId,
  canAdd,
  refreshKey = 0,
}: {
  patientId: string
  canAdd: boolean
  refreshKey?: number
}) {
  const [items, setItems] = useState<FollowUp[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<FollowUp | null>(null)

  useEffect(() => {
    fetch(`/api/patients/${patientId}/follow-ups`, { cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json()
        if (!r.ok) throw new Error(body.error || 'Failed to load')
        setItems(body.followUps)
      })
      .catch((e) => setError(e.message))
  }, [patientId, refreshKey])

  return (
    <section className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-[0_8px_30px_rgba(28,55,90,.06)] sm:p-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Follow-up Notes</h2>
        {canAdd && (
          <Button asChild size="sm">
            <Link href={`/patients/${patientId}/follow-up/new`}>Add Follow-up Note</Link>
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!items && !error && <Loader2 className="h-4 w-4 animate-spin" />}
      {items?.length === 0 && <p className="text-sm text-slate-500">No follow-up notes yet.</p>}
      <ul className="divide-y">
        {items?.map((f) => (
          <li key={f.id} className="flex items-center justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-medium">
                {f.followUpNo} · {dateTime(f.createdAt)}
              </div>
              <div className="text-slate-500">
                Dr. {f.doctor?.firstName} {f.doctor?.lastName}
                {f.appointment ? ` · Appointment ${f.appointment.appointmentNo}` : ''}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setOpen(f)}>
              View
            </Button>
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>Follow-up {open.followUpNo}</DialogTitle>
                <DialogDescription>
                  {dateTime(open.createdAt)} · Dr. {open.doctor?.firstName} {open.doctor?.lastName}
                  {open.appointment
                    ? ` · Appointment ${open.appointment.appointmentNo} (${open.appointment.scheduledDate.slice(0, 10)} ${open.appointment.scheduledTime})`
                    : ''}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <div className="font-semibold">Clinical Notes / Patient Updates</div>
                  <p className="whitespace-pre-wrap">{open.clinicalNotes}</p>
                </div>
                <div>
                  <div className="font-semibold">Treatment / Progress Notes</div>
                  <p className="whitespace-pre-wrap">{open.progressNotes}</p>
                </div>
                <div>
                  <div className="font-semibold">Doctor&apos;s Signature</div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={open.signature}
                    alt="Doctor's signature"
                    className="h-24 rounded border bg-white"
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
