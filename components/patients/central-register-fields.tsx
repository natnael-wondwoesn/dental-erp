'use client'

import { useState } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DISABILITY_OPTIONS, PAYMENT_OPTIONS } from '@/lib/hms/central-register'

const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm'

/** The two central register questions asked at registration. Values are the codes on the form. */
export function CentralRegisterFields({
  disabilityStatus,
  paymentType,
  onChange,
}: {
  disabilityStatus: string
  paymentType: string
  onChange: (field: 'disabilityStatus' | 'paymentType', value: string) => void
}) {
  const listed = DISABILITY_OPTIONS.some((o) => o.code === disabilityStatus)
  const [other, setOther] = useState(false)
  const showOther = other || (disabilityStatus !== '' && !listed)

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="disabilityStatus">Disability status</Label>
        <select
          id="disabilityStatus"
          className={selectClass}
          value={showOther ? 'other' : disabilityStatus}
          onChange={(e) => {
            setOther(e.target.value === 'other')
            onChange('disabilityStatus', e.target.value === 'other' ? '' : e.target.value)
          }}
        >
          <option value="">Select</option>
          {DISABILITY_OPTIONS.map((o) => (
            <option key={o.code} value={o.code}>
              {o.code} = {o.label}
            </option>
          ))}
          <option value="other">Other (specify)</option>
        </select>
        {showOther && (
          <Input
            aria-label="Other disability"
            placeholder="Specify the disability"
            maxLength={100}
            value={disabilityStatus}
            onChange={(e) => onChange('disabilityStatus', e.target.value)}
          />
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="paymentType">Payment type</Label>
        <select
          id="paymentType"
          className={selectClass}
          value={paymentType}
          onChange={(e) => onChange('paymentType', e.target.value)}
        >
          <option value="">Select</option>
          {PAYMENT_OPTIONS.map((o) => (
            <option key={o.code} value={o.code}>
              {o.code} = {o.label}
            </option>
          ))}
        </select>
      </div>
    </>
  )
}
