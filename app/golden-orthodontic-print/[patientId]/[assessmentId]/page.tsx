'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { GoldenOrthoCardForm } from '@/components/patients/golden-ortho-card-form'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'
import {
  goldenAssessmentDate,
  parseGoldenOrthoCard,
  type GoldenOrthoCard,
} from '@/lib/golden-ortho-card'

interface Assessment {
  id: string
  card: string | null
  createdAt: string
}

export default function GoldenOrthodonticPrintPage() {
  const { patientId, assessmentId } = useParams<{ patientId: string; assessmentId: string }>()
  const isGolden = useGoldenClinic()
  const [record, setRecord] = useState<{ card: GoldenOrthoCard; date: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isGolden !== true) return
    fetch(`/api/patients/${patientId}/assessments`, { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'Could not load the examination card')
        const item = (body.assessments as Assessment[]).find((row) => row.id === assessmentId)
        const card = item && parseGoldenOrthoCard(item.card)
        if (!item || !card) throw new Error('Examination card not found')
        setRecord({ card, date: goldenAssessmentDate(item.createdAt) })
      })
      .catch((cause) => setError(cause.message))
  }, [assessmentId, isGolden, patientId])

  if (isGolden === false) return <p>This page is available only for Golden.</p>
  if (error) return <p role="alert">{error}</p>
  if (!record) return <p>Loading examination card…</p>

  return (
    <main>
      <div className="golden-print-toolbar mx-auto max-w-[853px] p-3">
        <button type="button" onClick={() => window.print()}>
          Print card
        </button>
      </div>
      <GoldenOrthoCardForm value={record.card} dateLabel={record.date} readOnly />
    </main>
  )
}
