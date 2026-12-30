'use client'

import { useCallback, useEffect, useState } from 'react'
import { ClipboardList, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useClinicMatch } from '@/hooks/use-clinic-match'
import { isMegenagnaClinicName } from '@/lib/clinic-flags'
import { ExamHistoryFields } from '@/components/treatments/abiy-exam-card'
import {
  dentalHistoryRows,
  EMPTY_DENTAL_HISTORY,
  hasDentalHistory,
  parseDentalHistory,
  type DentalHistory,
} from '@/lib/dental-history'

export interface AssessmentRecord {
  id: string
  treatmentNo: string
  vitalSigns: string | null
  card?: string | null
  others: string | null
  procedure: string | null
  procedureCategory: string | null
  cost: string | number | null
  createdAt: string
  doctor?: { firstName: string; lastName: string } | null
  patient?: { firstName: string; lastName: string; phone: string; patientId: string } | null
}

interface ProcedureOption {
  id: string
  code: string
  name: string
  category: string
  basePrice: string | number
}

const OTHER = '__other'

const dateTime = (value: string) => {
  const d = new Date(value)
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}
const etb = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === ''
    ? '-'
    : `ETB ${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const category = (value: string | null | undefined) =>
  value
    ? value
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase())
    : ''
const doctorName = (d?: { firstName: string; lastName: string } | null) =>
  d ? `Dr. ${d.firstName} ${d.lastName}` : '-'

/**
 * Clinical Assessment screen, opened from "New Assessment" on the patient details page.
 * The patient is the open profile and the doctor is the signed-in user; the form always
 * starts blank. Saving adds a new record; nothing is ever overwritten.
 */
export function ClinicalAssessmentDialog({
  open,
  onOpenChange,
  patientId,
  patientName,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  patientId: string
  patientName: string
  onSaved: () => void
}) {
  const [doctor, setDoctor] = useState('')
  const [procedures, setProcedures] = useState<ProcedureOption[]>([])
  const [procedureKey, setProcedureKey] = useState('')
  const [otherProcedure, setOtherProcedure] = useState('')
  const [cost, setCost] = useState('')
  // Megenagna ticks history boxes where other clinics type vital signs.
  const usesHistoryTicks = useClinicMatch(isMegenagnaClinicName) === true
  const [history, setHistory] = useState<DentalHistory>(EMPTY_DENTAL_HISTORY)
  const [vitalSigns, setVitalSigns] = useState('')
  const [others, setOthers] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  // Every time the screen opens it is blank and the doctor / procedures are fetched fresh.
  useEffect(() => {
    if (!open) return
    setProcedureKey('')
    setOtherProcedure('')
    setCost('')
    setHistory(EMPTY_DENTAL_HISTORY)
    setVitalSigns('')
    setOthers('')
    setError('')
    setSaved(false)
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((me) => setDoctor(me?.name ? `Dr. ${me.name}` : ''))
      .catch(() => setDoctor(''))
    fetch(`/api/patients/${patientId}/assessments/procedures`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setProcedures(d.procedures ?? []))
      .catch(() => setProcedures([]))
  }, [open, patientId])

  function chooseProcedure(key: string) {
    setProcedureKey(key)
    if (key === OTHER) {
      setCost('')
      return
    }
    const chosen = procedures.find((p) => p.id === key)
    // The cost is pre-filled from the procedure's base price and can still be changed.
    setCost(chosen ? String(Number(chosen.basePrice)) : '')
  }

  const hasProcedure =
    procedureKey !== '' && (procedureKey !== OTHER || otherProcedure.trim() !== '')
  const canSave =
    !busy &&
    !saved &&
    (vitalSigns.trim() !== '' || hasDentalHistory(history) || others.trim() !== '' || hasProcedure)

  async function save() {
    if (!canSave) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/patients/${patientId}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(usesHistoryTicks ? { history } : { vitalSigns }),
          others,
          procedureId: procedureKey && procedureKey !== OTHER ? procedureKey : undefined,
          procedure: procedureKey === OTHER ? otherProcedure : undefined,
          cost,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not save the assessment')
      setSaved(true)
      onSaved()
      window.setTimeout(() => onOpenChange(false), 1200)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the assessment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#086be6]" /> Clinical Assessment
          </DialogTitle>
          <DialogDescription>
            Saved assessments cannot be edited afterwards, so check the notes before saving.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ca-patient">Patient Name</Label>
              <Input id="ca-patient" value={patientName} readOnly disabled />
            </div>
            <div>
              <Label htmlFor="ca-doctor">Doctor</Label>
              <Input id="ca-doctor" value={doctor} readOnly disabled />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <div>
              <Label>Procedure</Label>
              <Select value={procedureKey} onValueChange={chooseProcedure}>
                <SelectTrigger>
                  <SelectValue placeholder="Select procedure" />
                </SelectTrigger>
                <SelectContent>
                  {procedures.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.code} · {p.name} — {etb(p.basePrice)}
                    </SelectItem>
                  ))}
                  <SelectItem value={OTHER}>Other (type the procedure)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="ca-cost">Treatment Cost (ETB)</Label>
              <Input
                id="ca-cost"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </div>
          </div>

          {procedureKey === OTHER && (
            <div>
              <Label htmlFor="ca-other-procedure">Procedure name</Label>
              <Input
                id="ca-other-procedure"
                value={otherProcedure}
                maxLength={191}
                onChange={(e) => setOtherProcedure(e.target.value)}
              />
            </div>
          )}

          {usesHistoryTicks ? (
            <ExamHistoryFields value={history} onChange={setHistory} />
          ) : (
            <div>
              <Label htmlFor="ca-vital">Vital signs</Label>
              <Textarea
                id="ca-vital"
                rows={4}
                value={vitalSigns}
                onChange={(e) => setVitalSigns(e.target.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="ca-others">Others</Label>
            <Textarea
              id="ca-others"
              rows={8}
              value={others}
              onChange={(e) => setOthers(e.target.value)}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {saved && (
            <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
              Assessment saved for {patientName}.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {saved ? 'Close' : 'Cancel'}
          </Button>
          <Button onClick={save} disabled={!canSave}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Previous treatments/assessments for the patient, newest first. The only action is View,
 * which opens the full record read-only.
 */
export function AssessmentHistoryTable({
  patientId,
  refreshKey,
}: {
  patientId: string
  refreshKey: number
}) {
  const [records, setRecords] = useState<AssessmentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [viewing, setViewing] = useState<AssessmentRecord | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/patients/${patientId}/assessments`, { cache: 'no-store' })
      const data = await res.json()
      setRecords(res.ok ? (data.assessments ?? []) : [])
    } catch {
      setRecords([])
    } finally {
      setLoading(false)
    }
  }, [patientId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  return (
    <section className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-[0_8px_30px_rgba(28,55,90,.06)] sm:p-7">
      <h2 className="font-semibold">Treatments &amp; assessments history</h2>

      {loading ? (
        <p className="mt-4 text-sm text-slate-400">Loading…</p>
      ) : records.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-400">
          No assessments recorded yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Treatment</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Procedure</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold">{r.treatmentNo}</div>
                    <div className="text-xs text-slate-400">{dateTime(r.createdAt)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {r.patient ? `${r.patient.firstName} ${r.patient.lastName}` : '-'}
                    </div>
                    <div className="text-xs text-slate-400">{r.patient?.phone}</div>
                  </TableCell>
                  <TableCell>
                    <div>{r.procedure || '-'}</div>
                    {r.procedureCategory && (
                      <Badge variant="secondary" className="mt-1">
                        {category(r.procedureCategory)}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{doctorName(r.doctor)}</TableCell>
                  <TableCell className="whitespace-nowrap">{etb(r.cost)}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setViewing(r)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={viewing !== null} onOpenChange={(next) => !next && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Clinical Assessment</DialogTitle>
            <DialogDescription>
              {viewing ? `${viewing.treatmentNo} · ${dateTime(viewing.createdAt)}` : ''}
            </DialogDescription>
          </DialogHeader>
          {viewing && (
            <dl className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-400">Patient</dt>
                  <dd className="mt-1">
                    {viewing.patient
                      ? `${viewing.patient.firstName} ${viewing.patient.lastName}`
                      : '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-400">Doctor</dt>
                  <dd className="mt-1">{doctorName(viewing.doctor)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-400">Procedure</dt>
                  <dd className="mt-1">{viewing.procedure || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-400">Treatment cost</dt>
                  <dd className="mt-1">{etb(viewing.cost)}</dd>
                </div>
              </div>
              {dentalHistoryRows(parseDentalHistory(viewing.card) ?? EMPTY_DENTAL_HISTORY).map(
                ([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-semibold uppercase text-slate-400">{label}</dt>
                    <dd className="mt-1">{value}</dd>
                  </div>
                )
              )}
              {(viewing.vitalSigns || !parseDentalHistory(viewing.card)) && (
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-400">Vital signs</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{viewing.vitalSigns || '-'}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Others</dt>
                <dd className="mt-1 whitespace-pre-wrap">{viewing.others || '-'}</dd>
              </div>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
