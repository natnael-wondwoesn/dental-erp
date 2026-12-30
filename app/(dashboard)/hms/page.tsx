'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getCurrentUser } from '@/lib/api-client'
import { hmsReportToCsv } from '@/lib/hms/csv'
import { ETH_MONTHS, reportingPeriod, toEthiopian } from '@/lib/hms/ethiopian-calendar'
import type { HmsReport } from '@/lib/hms/report'
import type { CentralRegister } from '@/lib/hms/central-register'
import { CentralRegisterTable } from '@/components/patients/central-register-table'
import { STANDARD_DISEASES } from '@/lib/hms/standard-diseases'

interface Disease {
  id: string
  code: string
  name: string
  isActive: boolean
}
interface PatientHit {
  id: string
  patientId: string
  firstName: string
  lastName: string
}

/** The Ethiopian reporting month (21st to 20th) that today falls in. */
function currentPeriodKey() {
  const today = new Date().toISOString().slice(0, 10)
  const e = toEthiopian(today)
  if (e.day >= 21 && e.month <= 12) return { year: e.year, month: e.month }
  if (e.month === 13) return { year: e.year, month: 12 }
  return e.month === 1 ? { year: e.year - 1, month: 12 } : { year: e.year, month: e.month - 1 }
}

const th = 'border border-slate-400 bg-slate-100 px-2 py-1 text-center text-xs font-semibold'
const td = 'border border-slate-300 px-2 py-1 text-center text-sm tabular-nums'

export default function HmsPage() {
  const initial = useMemo(() => currentPeriodKey(), [])
  const [year, setYear] = useState(initial.year)
  const [month, setMonth] = useState(initial.month)
  const [custom, setCustom] = useState(false)
  const preset = useMemo(() => reportingPeriod(year, month), [year, month])
  const [from, setFrom] = useState(preset.from)
  const [to, setTo] = useState(preset.to)
  const [report, setReport] = useState<(HmsReport & { register?: CentralRegister }) | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState<string | null>(null)
  const [diseases, setDiseases] = useState<Disease[]>([])

  useEffect(() => {
    if (!custom) {
      setFrom(preset.from)
      setTo(preset.to)
    }
  }, [custom, preset])

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/hms/report?from=${from}&to=${to}`, { cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to build the report')
      setReport(body.report)
    } catch (e: any) {
      setError(e.message)
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [from, to])

  const loadDiseases = useCallback(async () => {
    const res = await fetch('/api/hms/diseases', { cache: 'no-store' })
    if (res.ok) setDiseases((await res.json()).diseases)
  }, [])

  useEffect(() => {
    void loadReport()
  }, [loadReport])
  useEffect(() => {
    void loadDiseases()
    getCurrentUser().then((u) => setRole(u?.roles[0] || null))
  }, [loadDiseases])

  const download = () => {
    if (!report) return
    const blob = new Blob(['﻿' + hmsReportToCsv(report)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `hms-report-${from}-to-${to}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const eth = report?.period
  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">HMS Report</h1>
          <p className="text-sm text-muted-foreground">
            Ministry of Health figures, calculated from this clinic&apos;s records.
          </p>
        </div>
        <Button variant="outline" onClick={download} disabled={!report}>
          <Download className="mr-2 h-4 w-4" /> Download CSV
        </Button>
      </div>

      <section className="flex flex-wrap items-end gap-3 rounded-lg border p-3">
        <div className="space-y-1">
          <Label htmlFor="hms-year">Ethiopian year</Label>
          <Input
            id="hms-year"
            type="number"
            className="w-24"
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || year)}
            disabled={custom}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hms-month">Report starts 21st of</Label>
          <select
            id="hms-month"
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            disabled={custom}
          >
            {ETH_MONTHS.slice(0, 12).map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={custom} onChange={(e) => setCustom(e.target.checked)} />
          Custom dates
        </label>
        <div className="space-y-1">
          <Label htmlFor="hms-from">From</Label>
          <Input
            id="hms-from"
            type="date"
            value={from}
            disabled={!custom}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hms-to">To</Label>
          <Input
            id="hms-to"
            type="date"
            value={to}
            disabled={!custom}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        {loading && <Loader2 className="mb-2 h-4 w-4 animate-spin" />}
      </section>
      {error && <p className="text-sm text-red-600">{error}</p>}

      {report && eth && (
        <>
          <p className="text-sm" data-testid="hms-period">
            Period {eth.ethFrom.day}/{eth.ethFrom.month}/{eth.ethFrom.year} - {eth.ethTo.day}/
            {eth.ethTo.month}/{eth.ethTo.year} (EFY) · {eth.from} to {eth.to}
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Patient/Client Attendance Tally Sheet</h2>
            <table className="w-full max-w-xl border-collapse" data-testid="hms-attendance">
              <thead>
                <tr>
                  <th className={`${th} text-left`}>Data element</th>
                  <th className={th}>Male</th>
                  <th className={th}>Female</th>
                  <th className={th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {report.attendance.bands.map((b) => {
                  const c = report.attendance.cells[b.key]
                  return (
                    <tr key={b.key}>
                      <td className={`${td} text-left`}>{b.label}</td>
                      <td className={td}>{c.male}</td>
                      <td className={td}>{c.female}</td>
                      <td className={td}>{c.male + c.female}</td>
                    </tr>
                  )
                })}
                <tr className="font-semibold">
                  <td className={`${td} text-left`}>Total</td>
                  <td className={td}>{report.attendance.totals.male}</td>
                  <td className={td}>{report.attendance.totals.female}</td>
                  <td className={td}>{report.attendance.totals.all}</td>
                </tr>
              </tbody>
            </table>
            {report.attendance.unclassified > 0 && (
              <p className="text-sm text-amber-700">
                {report.attendance.unclassified} attendance(s) are not in the table because the
                patient has no birth date or no male/female sex on record.
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">OPD Disease Classification</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse" data-testid="hms-diseases">
                <thead>
                  <tr>
                    <th rowSpan={2} className={th}>
                      NCoD
                    </th>
                    <th rowSpan={2} className={th}>
                      Disease Classification
                    </th>
                    <th colSpan={report.diseases.bands.length} className={th}>
                      Male
                    </th>
                    <th colSpan={report.diseases.bands.length} className={th}>
                      Female
                    </th>
                    <th rowSpan={2} className={th}>
                      Total
                    </th>
                  </tr>
                  <tr>
                    {(['male', 'female'] as const).flatMap((sex) =>
                      report.diseases.bands.map((b) => (
                        <th key={`${sex}-${b.key}`} className={th}>
                          {b.label}
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.diseases.rows.map((r) => (
                    <tr key={r.id}>
                      <td className={td}>{r.code}</td>
                      <td className={`${td} text-left`}>{r.name}</td>
                      {(['male', 'female'] as const).flatMap((sex) =>
                        report.diseases.bands.map((b) => (
                          <td key={`${sex}-${b.key}`} className={td}>
                            {r.cells[b.key][sex]}
                          </td>
                        ))
                      )}
                      <td className={`${td} font-semibold`}>{r.totals.all}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold">
                    <td className={td} colSpan={2}>
                      Total
                    </td>
                    <td className={td} colSpan={report.diseases.bands.length}>
                      {report.diseases.totals.male}
                    </td>
                    <td className={td} colSpan={report.diseases.bands.length}>
                      {report.diseases.totals.female}
                    </td>
                    <td className={td}>{report.diseases.totals.all}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {report.diseases.rows.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No disease lines yet. Add the lines of your paper form below.
              </p>
            )}
            {report.diseases.unclassified > 0 && (
              <p className="text-sm text-amber-700">
                {report.diseases.unclassified} diagnosis(es) are not in the table because the
                patient has no birth date or no male/female sex on record.
              </p>
            )}
          </section>

          {report.register && <CentralRegisterTable register={report.register} />}
        </>
      )}

      <RecordDiagnosis diseases={diseases} onSaved={loadReport} />
      {role === 'ADMIN' && (
        <ManageDiseases
          diseases={diseases}
          onChanged={() => {
            void loadDiseases()
            void loadReport()
          }}
        />
      )}
    </div>
  )
}

function RecordDiagnosis({ diseases, onSaved }: { diseases: Disease[]; onSaved: () => void }) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<PatientHit[]>([])
  const [patient, setPatient] = useState<PatientHit | null>(null)
  const [diseaseId, setDiseaseId] = useState('')
  const [message, setMessage] = useState('')
  const active = diseases.filter((d) => d.isActive)
  const shownHits = query.trim().length < 2 || patient ? [] : hits

  useEffect(() => {
    if (query.trim().length < 2 || patient) return
    const t = setTimeout(() => {
      fetch(`/api/patients?search=${encodeURIComponent(query.trim())}&limit=5`, {
        cache: 'no-store',
      })
        .then((r) => r.json())
        .then((b) => setHits(b.patients ?? []))
        .catch(() => setHits([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query, patient])

  const save = async () => {
    setMessage('')
    const res = await fetch('/api/hms/diagnoses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId: patient?.id, diseaseId }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return setMessage(body.error || 'Failed to record the diagnosis')
    setMessage(`Recorded for ${patient?.firstName} ${patient?.lastName}.`)
    setPatient(null)
    setQuery('')
    setDiseaseId('')
    onSaved()
  }

  return (
    <section className="space-y-3 rounded-lg border p-3">
      <h2 className="text-lg font-semibold">Record a diagnosis</h2>
      <p className="text-sm text-muted-foreground">
        Diagnoses recorded here are counted on the disease report for the day they are recorded.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative space-y-1">
          <Label htmlFor="hms-patient">Patient</Label>
          <Input
            id="hms-patient"
            className="w-64"
            placeholder="Search name, phone or ID"
            value={patient ? `${patient.firstName} ${patient.lastName}` : query}
            onChange={(e) => {
              setPatient(null)
              setQuery(e.target.value)
            }}
          />
          {shownHits.length > 0 && (
            <ul className="absolute z-10 mt-1 w-64 rounded-md border bg-background shadow">
              {shownHits.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-1 text-left text-sm hover:bg-muted"
                    onClick={() => {
                      setPatient(h)
                      setHits([])
                    }}
                  >
                    {h.firstName} {h.lastName} · {h.patientId}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="hms-disease">Disease</Label>
          <select
            id="hms-disease"
            className="h-9 w-72 rounded-md border bg-background px-2 text-sm"
            value={diseaseId}
            onChange={(e) => setDiseaseId(e.target.value)}
          >
            <option value="">Select…</option>
            {active.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code ? `${d.code} · ` : ''}
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={save} disabled={!patient || !diseaseId}>
          Record diagnosis
        </Button>
      </div>
      {message && <p className="text-sm">{message}</p>}
    </section>
  )
}

function ManageDiseases({ diseases, onChanged }: { diseases: Disease[]; onChanged: () => void }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const have = new Set(diseases.map((d) => d.name.toLowerCase()))
  const available = STANDARD_DISEASES.filter((d) => !have.has(d.name.toLowerCase()))

  const addPicked = async () => {
    setError('')
    const lines = available
      .filter((d) => picked.has(d.name))
      .map(({ code, name }) => ({ code, name }))
    const res = await fetch('/api/hms/diseases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ diseases: lines }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return setError(body.error || 'Failed to add')
    setPicked(new Set())
    onChanged()
  }

  const add = async () => {
    setError('')
    const res = await fetch('/api/hms/diseases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, code }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return setError(body.error || 'Failed to add')
    setName('')
    setCode('')
    onChanged()
  }
  const toggle = async (d: Disease) => {
    await fetch(`/api/hms/diseases/${d.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !d.isActive }),
    })
    onChanged()
  }

  return (
    <section className="space-y-3 rounded-lg border p-3">
      <h2 className="text-lg font-semibold">Disease lines of the OPD form</h2>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="hms-code">NCoD code</Label>
          <Input
            id="hms-code"
            className="w-32"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hms-name">Disease classification</Label>
          <Input
            id="hms-name"
            className="w-72"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button onClick={add} disabled={!name.trim()}>
          Add line
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {available.length > 0 && (
        <details className="rounded-md border p-2 text-sm">
          <summary className="cursor-pointer font-medium">Add from the standard list</summary>
          <p className="my-2 text-xs text-muted-foreground">
            Golden&apos;s paper form lines first, then the oral and dental entries of the Ethiopia
            Simplified ICD-11 (ESV-ICD-11). Tick what your form reports.
          </p>
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {available.map((d) => (
              <li key={d.name}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={picked.has(d.name)}
                    onChange={(e) => {
                      const next = new Set(picked)
                      if (e.target.checked) next.add(d.name)
                      else next.delete(d.name)
                      setPicked(next)
                    }}
                  />
                  <span>
                    {d.code ? `${d.code} · ` : ''}
                    {d.name}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <Button className="mt-2" size="sm" onClick={addPicked} disabled={picked.size === 0}>
            Add {picked.size || ''} selected
          </Button>
        </details>
      )}
      <ul className="divide-y text-sm">
        {diseases.map((d) => (
          <li key={d.id} className="flex items-center justify-between py-2">
            <span className={d.isActive ? '' : 'text-muted-foreground line-through'}>
              {d.code ? `${d.code} · ` : ''}
              {d.name}
            </span>
            <Button variant="outline" size="sm" onClick={() => toggle(d)}>
              {d.isActive ? 'Hide' : 'Show'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
