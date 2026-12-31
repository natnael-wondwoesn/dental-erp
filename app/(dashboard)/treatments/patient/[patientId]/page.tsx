'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { GoldenAssessmentsSection } from '@/components/patients/golden-assessments'
import { VisitHistorySection } from '@/components/patients/golden-visit-history'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'

/** One patient's treatment record: the assessment(s), then today's box and the visit history. */
export default function PatientTreatmentRecordPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const isGolden = useGoldenClinic()
  const [name, setName] = useState('')

  useEffect(() => {
    if (isGolden !== true) return
    fetch(`/api/patients/${patientId}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((body) => {
        const p = body.patient ?? body
        setName(`${p.firstName ?? ''} ${p.lastName ?? ''}`.trim())
      })
      .catch(() => setName(''))
  }, [patientId, isGolden])

  if (isGolden === null) return <Loader2 className="h-5 w-5 animate-spin" />
  if (isGolden === false) {
    return <p className="p-6 text-sm text-muted-foreground">This page is not available.</p>
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link
        href="/treatments"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#086be6]"
      >
        <ArrowLeft className="h-4 w-4" /> All treatment records
      </Link>
      <h1 className="text-2xl font-semibold">{name || 'Treatment record'}</h1>
      <VisitHistorySection patientId={patientId} canAdd />
      <GoldenAssessmentsSection patientId={patientId} canAdd />
    </div>
  )
}
