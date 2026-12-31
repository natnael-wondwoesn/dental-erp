'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { GoldenAssessmentsSection } from '@/components/patients/golden-assessments'
import { getCurrentUser } from '@/lib/api-client'

/** One patient's orthodontic record: a new examination card per visit, earlier ones below. */
export function GoldenOrthoRecord({ patientId }: { patientId: string }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState<string | null>(null)

  useEffect(() => {
    getCurrentUser().then((user) => setRole(user?.roles[0] || null))
    fetch(`/api/patients/${patientId}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((body) => {
        const p = body.patient ?? body
        setName(`${p.firstName ?? ''} ${p.lastName ?? ''}`.trim())
      })
      .catch(() => setName(''))
  }, [patientId])

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link
        href="/braces"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#086be6]"
      >
        <ArrowLeft className="h-4 w-4" /> All orthodontic records
      </Link>
      <h1 className="text-2xl font-semibold">{name || 'Orthodontic record'}</h1>
      <GoldenAssessmentsSection
        patientId={patientId}
        canAdd={['ADMIN', 'DOCTOR'].includes(role || '')}
        orthodontic
      />
    </div>
  )
}
