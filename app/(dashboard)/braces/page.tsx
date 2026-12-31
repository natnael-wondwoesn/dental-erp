'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { GoldenTreatmentRecords } from '@/components/patients/golden-treatment-records'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'
import { Eye, Plus, Search, Smile, User } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface BracesRow {
  id: string
  patientId: string
  bracesType: string | null
  severity: string | null
  planStatus: string
  estimatedMonths: number | null
  removalDate: string | null
  patient: { patientId: string; firstName: string; lastName: string; phone: string }
  visits: { visitDate: string; nextAppointment: string | null }[]
}

interface PatientHit {
  id: string
  patientId: string
  firstName: string
  lastName: string
  phone: string
}

const STATUSES = [
  'ALL',
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
] as const
const label = (value: string) =>
  value === 'ALL' ? 'All' : value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ')
const day = (value?: string | null) => (value ? new Date(value).toLocaleDateString() : '-')

function StandardBracesPage() {
  const [rows, setRows] = useState<BracesRow[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('ALL')
  const [finder, setFinder] = useState('')
  const [hits, setHits] = useState<PatientHit[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (status !== 'ALL') params.set('status', status)
    try {
      const res = await fetch(`/api/braces?${params}`)
      if (!res.ok) throw new Error('failed')
      setRows((await res.json()).cases ?? [])
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [search, status])

  useEffect(() => {
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [load])

  // Starting a case: the full patient list is shown straight away (as on New Treatment) and
  // narrows as you type. Choosing a patient opens that patient's braces record.
  useEffect(() => {
    const timer = setTimeout(
      async () => {
        const q = finder.trim()
        try {
          const res = await fetch(
            `/api/patients?limit=100${q ? `&search=${encodeURIComponent(q)}` : ''}`
          )
          if (res.ok) setHits((await res.json()).patients ?? [])
        } catch {
          setHits([])
        }
      },
      finder ? 250 : 0
    )
    return () => clearTimeout(timer)
  }, [finder])

  const count = (s: string) =>
    rows.filter((r) => r.planStatus === s || (s === 'ACTIVE' && r.planStatus === 'IN_PROGRESS'))
      .length

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--clinic-color,#0769e7)] text-white">
          <Smile className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">Orthodontic Department</h1>
          <p className="text-sm text-muted-foreground">
            Orthodontic assessment, treatment plan, visits and retention for every orthodontic
            patient.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {(['DRAFT', 'APPROVED', 'ACTIVE', 'COMPLETED'] as const).map((s) => (
          <Card key={s}>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">{label(s)}</div>
              <div className="text-2xl font-semibold">{loading ? '-' : count(s)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4" /> Start orthodontic care for a patient
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search patients by name, phone, or ID..."
              value={finder}
              onChange={(e) => setFinder(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="max-h-60 overflow-y-auto rounded-lg border">
            {hits.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">No patients found</div>
            ) : (
              hits.map((p) => (
                <Link
                  key={p.id}
                  href={`/patients/${p.id}/braces`}
                  className="flex items-center gap-4 border-b p-3 text-left last:border-b-0 hover:bg-muted/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium">
                      {p.firstName} {p.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {p.patientId} | {p.phone}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-3">
          <CardTitle className="text-base">Orthodontic patients</CardTitle>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search by name, number or phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={status === s ? 'default' : 'outline'}
                  onClick={() => setStatus(s)}
                >
                  {label(s)}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : failed ? (
            <p className="py-8 text-center text-sm text-destructive">
              Could not load orthodontic patients. Please refresh.
            </p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No braces patients yet. Use “Start orthodontic care for a patient” above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Last visit</TableHead>
                  <TableHead>Next visit</TableHead>
                  <TableHead>Removal</TableHead>
                  <TableHead className="w-16 text-right">View</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Link
                        href={`/patients/${r.patientId}/braces`}
                        className="font-medium text-[#086be6] hover:underline"
                      >
                        {r.patient.firstName} {r.patient.lastName}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {r.patient.patientId} · {r.patient.phone}
                      </div>
                    </TableCell>
                    <TableCell>{r.bracesType ? label(r.bracesType) : '-'}</TableCell>
                    <TableCell>{r.severity ? label(r.severity) : '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{label(r.planStatus)}</Badge>
                    </TableCell>
                    <TableCell>{day(r.visits[0]?.visitDate)}</TableCell>
                    <TableCell>{day(r.visits[0]?.nextAppointment)}</TableCell>
                    <TableCell>{day(r.removalDate)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="icon" variant="outline" className="h-8 w-8">
                        <Link
                          href={`/patients/${r.patientId}/braces`}
                          aria-label={`View braces details for ${r.patient.firstName} ${r.patient.lastName}`}
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function BracesPage() {
  const isGolden = useGoldenClinic()
  if (isGolden === null) return <Skeleton className="h-40 w-full" />
  // Golden records orthodontics on its paper-style examination card, one per visit.
  return isGolden ? <GoldenTreatmentRecords orthodontic /> : <StandardBracesPage />
}
