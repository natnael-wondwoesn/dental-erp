'use client'

import { CentralRegisterFields } from '@/components/patients/central-register-fields'
import { useState } from 'react'
import { useTenantAccess } from '@/components/saas/tenant-access'
import { requiredAge, requiredGender } from '@/lib/hms/registration'
import { useBtfanaClinic } from '@/hooks/use-btfana-clinic'
import { useGoldenClinic } from '@/hooks/use-golden-clinic'
import { useClinicMatch } from '@/hooks/use-clinic-match'
import {
  isAbiyClinicName,
  usesAbiyWorkflow,
  isGoodNewsClinicName,
  isMelodyClinicName,
} from '@/lib/clinic-flags'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { ArrowLeft, Loader2, Save } from 'lucide-react'

const BLOOD_GROUPS = [
  { value: 'A_POSITIVE', label: 'A+' },
  { value: 'A_NEGATIVE', label: 'A-' },
  { value: 'B_POSITIVE', label: 'B+' },
  { value: 'B_NEGATIVE', label: 'B-' },
  { value: 'AB_POSITIVE', label: 'AB+' },
  { value: 'AB_NEGATIVE', label: 'AB-' },
  { value: 'O_POSITIVE', label: 'O+' },
  { value: 'O_NEGATIVE', label: 'O-' },
]

export default function NewPatientPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const isBtfana = useBtfanaClinic()
  // Clinics with the HMS module must record age and sex: the Ministry reports are grouped by both.
  const hasHms = useTenantAccess()?.modules.includes('hms' as never) === true
  // Golden registers name, age, gender, phone and address only, with age and gender required.
  const golden = useGoldenClinic()
  const ageRequired = hasHms || golden === true
  // Good News registers without alternate phone, email, region and postal code.
  const goodNews = useClinicMatch(isGoodNewsClinicName)
  const lean = goodNews === true
  // btFana and Melody register only the essentials (phone and address; no birth date, blood group,
  // email, emergency contact...).
  const melody = useClinicMatch(isMelodyClinicName)
  // Abiy registers name, age, phone and address (with sub-city and woreda) and nothing else.
  const abiy = useClinicMatch(usesAbiyWorkflow)
  const slim = isBtfana === true || melody === true || abiy === true || golden === true
  // Abiy first asks which kind of patient this is: each kind has its own run of card numbers.
  const twoKinds = useClinicMatch(isAbiyClinicName)
  const [patientType, setPatientType] = useState<'standard' | 'brace' | null>(null)

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    age: '',
    gender: '',
    bloodGroup: '',
    phone: '',
    alternatePhone: '',
    email: '',
    address: '',
    subCity: '',
    woreda: '',
    city: '',
    state: 'Addis Ababa',
    pincode: '',
    aadharNumber: '',
    occupation: '',
    referredBy: '',
    disabilityStatus: '',
    paymentType: '',
    referralCode: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
  })

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.firstName || !form.lastName || !form.phone) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'First name, last name, and phone are required.',
      })
      return
    }

    if (abiy && (!form.age || !form.address.trim())) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Age and address are required.',
      })
      return
    }

    if (abiy && !form.gender) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Gender is required.',
      })
      return
    }

    if (ageRequired) {
      const age = requiredAge(form.age, form.dateOfBirth)
      if (!age.ok) {
        toast({ variant: 'destructive', title: 'Validation Error', description: age.error })
        return
      }
      const sex = requiredGender(form.gender)
      if (!sex.ok) {
        toast({ variant: 'destructive', title: 'Validation Error', description: sex.error })
        return
      }
    }

    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        ...(patientType && { patientType }),
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
      }

      if (form.dateOfBirth) payload.dateOfBirth = form.dateOfBirth
      if (form.age) payload.age = parseInt(form.age)
      if (form.gender) payload.gender = form.gender
      if (form.bloodGroup) payload.bloodGroup = form.bloodGroup
      if (form.alternatePhone) payload.alternatePhone = form.alternatePhone
      if (form.email) payload.email = form.email
      if (form.address) payload.address = form.address
      if (form.subCity) payload.subCity = form.subCity
      if (form.woreda) payload.woreda = form.woreda
      if (form.city) payload.city = form.city
      if (form.state) payload.state = form.state
      if (form.pincode) payload.pincode = form.pincode
      if (form.aadharNumber) payload.aadharNumber = form.aadharNumber
      if (form.occupation) payload.occupation = form.occupation
      if (form.referredBy) payload.referredBy = form.referredBy
      if (form.disabilityStatus) payload.disabilityStatus = form.disabilityStatus
      if (form.paymentType) payload.paymentType = form.paymentType
      if (form.referralCode) payload.referralCode = form.referralCode
      if (form.emergencyContactName) payload.emergencyContactName = form.emergencyContactName
      if (form.emergencyContactPhone) payload.emergencyContactPhone = form.emergencyContactPhone
      if (form.emergencyContactRelation)
        payload.emergencyContactRelation = form.emergencyContactRelation

      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(data.error || `Failed to create patient (${response.status})`)
      }

      const patient = await response.json()

      toast({
        title: 'Patient Created',
        description: `Patient ${form.firstName} ${form.lastName} has been registered successfully.`,
      })

      router.push(`/patients/${patient.id}`)
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to create patient',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (twoKinds && !patientType) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-center text-2xl font-bold">What kind of patient?</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ['standard', 'Standard Patient', 'Regular dental care'],
              ['brace', 'Brace Patient', 'Braces treatment'],
            ] as const
          ).map(([kind, title, text]) => (
            <button
              key={kind}
              type="button"
              onClick={() => setPatientType(kind)}
              className="bg-card hover:border-primary hover:bg-primary/5 focus-visible:ring-ring flex aspect-square flex-col items-center justify-center gap-3 rounded-xl border-2 p-6 text-center focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="text-2xl font-bold">{title}</span>
              <span className="text-muted-foreground">{text}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/patients">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">New Patient</h1>
          <p className="text-muted-foreground">Register a new patient</p>
        </div>
      </div>

      {isBtfana === null ||
      golden === null ||
      goodNews === null ||
      melody === null ||
      abiy === null ? (
        <div className="h-64" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Basic details of the patient</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) => updateField('firstName', e.target.value)}
                  placeholder="Enter first name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) => updateField('lastName', e.target.value)}
                  placeholder="Enter last name"
                  required
                />
              </div>
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="age">Age{ageRequired || abiy ? ' *' : ''}</Label>
                <Input
                  id="age"
                  type="number"
                  required={ageRequired || abiy === true}
                  value={form.age}
                  onChange={(e) => updateField('age', e.target.value)}
                  placeholder="Age"
                  min="0"
                  max="150"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender{ageRequired || abiy ? ' *' : ''}</Label>
                <Select
                  value={form.gender}
                  onValueChange={(v) => updateField('gender', v)}
                  required={ageRequired || abiy === true}
                >
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    {!ageRequired && !abiy && <SelectItem value="OTHER">Other</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="bloodGroup">Blood Group</Label>
                  <Select
                    value={form.bloodGroup}
                    onValueChange={(v) => updateField('bloodGroup', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((bg) => (
                        <SelectItem key={bg.value} value={bg.value}>
                          {bg.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>
                {slim ? 'Phone and address' : 'Phone, email, and address details'}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="Enter phone number"
                  required
                />
              </div>
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="alternatePhone">Alternate Phone</Label>
                  <Input
                    id="alternatePhone"
                    value={form.alternatePhone}
                    onChange={(e) => updateField('alternatePhone', e.target.value)}
                    placeholder="Alternate phone number"
                  />
                </div>
              )}
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="Enter email address"
                  />
                </div>
              )}
              <div className="space-y-2 md:col-span-2 lg:col-span-3">
                <Label htmlFor="address">Address{abiy ? ' *' : ''}</Label>
                <Textarea
                  id="address"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Enter full address"
                  required={abiy === true}
                  rows={2}
                />
              </div>
              {abiy && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="subCity">Sub-city</Label>
                    <Input
                      id="subCity"
                      value={form.subCity}
                      onChange={(e) => updateField('subCity', e.target.value)}
                      placeholder="Sub-city"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="woreda">Woreda</Label>
                    <Input
                      id="woreda"
                      value={form.woreda}
                      onChange={(e) => updateField('woreda', e.target.value)}
                      placeholder="Woreda"
                    />
                  </div>
                </>
              )}
              {!slim && (
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="City"
                  />
                </div>
              )}
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="state">Region</Label>
                  <Input
                    id="state"
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="Region"
                  />
                </div>
              )}
              {!slim && !lean && (
                <div className="space-y-2">
                  <Label htmlFor="pincode">Postal Code</Label>
                  <Input
                    id="pincode"
                    value={form.pincode}
                    onChange={(e) => updateField('pincode', e.target.value)}
                    placeholder="1000"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {lean && (
            <Card>
              <CardHeader>
                <CardTitle>Central Register</CardTitle>
                <CardDescription>Ask the patient</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <CentralRegisterFields
                  disabilityStatus={form.disabilityStatus}
                  paymentType={form.paymentType}
                  onChange={updateField}
                />
              </CardContent>
            </Card>
          )}

          {/* Additional Details */}
          {!lean && melody !== true && abiy !== true && golden !== true && (
            <Card>
              <CardHeader>
                <CardTitle>Additional Details</CardTitle>
                <CardDescription>ID, occupation, and referral information</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="aadharNumber">National ID</Label>
                  <Input
                    id="aadharNumber"
                    value={form.aadharNumber}
                    onChange={(e) => updateField('aadharNumber', e.target.value)}
                    placeholder="Enter national ID"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input
                    id="occupation"
                    value={form.occupation}
                    onChange={(e) => updateField('occupation', e.target.value)}
                    placeholder="Enter occupation"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="referredBy">Referred By</Label>
                  <Input
                    id="referredBy"
                    value={form.referredBy}
                    onChange={(e) => updateField('referredBy', e.target.value)}
                    placeholder="Referral source"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="referralCode">Referral Code</Label>
                  <Input
                    id="referralCode"
                    value={form.referralCode}
                    onChange={(e) => updateField('referralCode', e.target.value)}
                    placeholder="e.g. REF-A3B2K9"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Emergency Contact */}
          {!slim && !lean && (
            <Card>
              <CardHeader>
                <CardTitle>Emergency Contact</CardTitle>
                <CardDescription>Emergency contact information</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactName">Contact Name</Label>
                  <Input
                    id="emergencyContactName"
                    value={form.emergencyContactName}
                    onChange={(e) => updateField('emergencyContactName', e.target.value)}
                    placeholder="Emergency contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactPhone">Contact Phone</Label>
                  <Input
                    id="emergencyContactPhone"
                    value={form.emergencyContactPhone}
                    onChange={(e) => updateField('emergencyContactPhone', e.target.value)}
                    placeholder="Emergency contact phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactRelation">Relation</Label>
                  <Input
                    id="emergencyContactRelation"
                    value={form.emergencyContactRelation}
                    onChange={(e) => updateField('emergencyContactRelation', e.target.value)}
                    placeholder="e.g. Spouse, Parent"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <Link href="/patients">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Create Patient
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
