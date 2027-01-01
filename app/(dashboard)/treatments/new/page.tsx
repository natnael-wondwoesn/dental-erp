'use client'

import { SignaturePad } from '@/components/ui/signature-pad'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArrowLeft, Search, User, Stethoscope, Save, AlertCircle, Plus, Minus } from 'lucide-react'
import { DentalChart } from '@/components/treatments/dental-chart'
import { AbiyExamCardForm, ExamHistoryFields } from '@/components/treatments/abiy-exam-card'
import { EMPTY_ABIY_EXAM_CARD, isAbiyClinic, type AbiyExamCard } from '@/lib/abiy-exam-card'
import { useClinicMatch } from '@/hooks/use-clinic-match'
import { EMPTY_DENTAL_HISTORY, type DentalHistory } from '@/lib/dental-history'
import {
  isGoldenClinicName,
  isMegenagnaClinicName,
  isMelodyClinicName,
  isGoodNewsClinicName,
} from '@/lib/clinic-flags'
import { procedureCategoryConfig, formatCurrency } from '@/lib/treatment-utils'
import { VoiceInput } from '@/components/clinical/voice-input'
import { HandwritingPad } from '@/components/clinical/handwriting-pad'
import type { ClinicalInkDocument } from '@/lib/clinical-ink'
import {
  EMPTY_TREATMENT_CLINICAL_SHEET,
  type TreatmentClinicalSheet,
} from '@/lib/treatment-clinical-sheet'

interface Patient {
  id: string
  patientId: string
  firstName: string
  lastName: string
  phone: string
  email: string | null
  gender?: string | null
  age?: number | null
  address?: string | null
}

interface Doctor {
  id: string
  firstName: string
  lastName: string
  specialization: string | null
}

interface Procedure {
  id: string
  code: string
  name: string
  category: string
  description: string | null
  defaultDuration: number
  basePrice: string | number
}

const COST_STEP = 100 // ETB

export default function NewTreatmentPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedPatientId = searchParams.get('patientId')
  const preselectedAppointmentId = searchParams.get('appointmentId')

  const [patients, setPatients] = useState<Patient[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [patientSearch, setPatientSearch] = useState('')
  const [handwritingEnabled, setHandwritingEnabled] = useState(false)
  const [diagnosisInk, setDiagnosisInk] = useState<ClinicalInkDocument | null>(null)
  const [clinicalSheet, setClinicalSheet] = useState<TreatmentClinicalSheet>(() => ({
    ...EMPTY_TREATMENT_CLINICAL_SHEET,
    treatmentDate: new Date().toLocaleDateString('en-CA', {
      timeZone: 'Africa/Addis_Ababa',
    }),
  }))

  // D/R Abiy follows its paper Examination Card instead of the generic clinical notes.
  const compact = useClinicMatch(isGoodNewsClinicName) === true
  const [useExamCard, setUseExamCard] = useState(false)
  const [isGoldenClinic, setIsGoldenClinic] = useState<boolean | null>(null)
  // Melody uses the Abiy Examination Card, with the dental chart after it.
  const [isMelodyClinic, setIsMelodyClinic] = useState(false)
  const isMegenagna = useClinicMatch(isMegenagnaClinicName)
  // Megenagna ticks history boxes instead of writing clinical notes and the assessment sheet.
  const [history, setHistory] = useState<DentalHistory>(EMPTY_DENTAL_HISTORY)
  const [examCard, setExamCard] = useState<AbiyExamCard>(() => ({
    ...EMPTY_ABIY_EXAM_CARD,
    date: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Addis_Ababa' }),
  }))

  useEffect(() => {
    fetch('/api/tenant-branding', { cache: 'no-store' })
      .then((r) => r.json())
      .then((profile) => {
        const melody = isMelodyClinicName(profile?.name)
        setIsMelodyClinic(melody)
        setUseExamCard(
          melody ||
            isGoldenClinicName(profile?.name) ||
            isGoodNewsClinicName(profile?.name) ||
            isAbiyClinic(window.location.hostname, profile?.name || '')
        )
        setIsGoldenClinic(isGoldenClinicName(profile?.name))
      })
      .catch(() => setIsGoldenClinic(false))
  }, [])

  // Form state
  const [formData, setFormData] = useState({
    patientId: preselectedPatientId || '',
    doctorId: '',
    procedureId: '',
    appointmentId: preselectedAppointmentId || '',
    toothNumbers: [] as number[],
    chiefComplaint: '',
    diagnosis: '',
    findings: '',
    procedureNotes: '',
    materialsUsed: '',
    followUpRequired: false,
    followUpDate: '',
    cost: '',
  })

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null)

  // Identity details come from the patient's record. Medical information is never filled in.
  useEffect(() => {
    if (!useExamCard || !selectedPatient) return
    const age = selectedPatient.age != null ? String(selectedPatient.age) : ''
    const sex =
      selectedPatient.gender === 'MALE'
        ? 'Male'
        : selectedPatient.gender === 'FEMALE'
          ? 'Female'
          : ''
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExamCard((c) => ({
      ...c,
      patientName: `${selectedPatient.firstName} ${selectedPatient.lastName}`.trim(),
      cardNo: selectedPatient.patientId,
      sex,
      age,
      address: selectedPatient.address || '',
      tel: selectedPatient.phone || '',
    }))
  }, [useExamCard, selectedPatient])

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientsRes, doctorsRes, proceduresRes, featuresRes] = await Promise.all([
          fetch('/api/patients?limit=100'),
          fetch('/api/staff/doctors'),
          fetch('/api/procedures?all=true&isActive=true'),
          fetch('/api/features'),
        ])

        if (patientsRes.ok) {
          const data = await patientsRes.json()
          setPatients(data.patients)
          // Set preselected patient if available
          if (preselectedPatientId) {
            const patient = data.patients.find((p: Patient) => p.id === preselectedPatientId)
            if (patient) setSelectedPatient(patient)
          }
        }

        if (doctorsRes.ok) {
          const data = await doctorsRes.json()
          setDoctors(data.doctors || data)
        }

        if (proceduresRes.ok) {
          const data = await proceduresRes.json()
          setProcedures(data.procedures)
        }

        if (featuresRes.ok) {
          const data = await featuresRes.json()
          setHandwritingEnabled(data.features?.handwrittenDiagnosis === true)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      }
    }

    fetchData()
  }, [preselectedPatientId])

  // Filter patients by search
  const filteredPatients = patients.filter((patient) => {
    const searchLower = patientSearch.toLowerCase()
    return (
      patient.firstName.toLowerCase().includes(searchLower) ||
      patient.lastName.toLowerCase().includes(searchLower) ||
      patient.phone.includes(patientSearch) ||
      patient.patientId.toLowerCase().includes(searchLower)
    )
  })

  // Group procedures by category
  const groupedProcedures = procedures.reduce(
    (acc, proc) => {
      if (!acc[proc.category]) {
        acc[proc.category] = []
      }
      acc[proc.category].push(proc)
      return acc
    },
    {} as Record<string, Procedure[]>
  )

  const handlePatientSelect = (patientId: string) => {
    const patient = patients.find((p) => p.id === patientId)
    setSelectedPatient(patient || null)
    setFormData({ ...formData, patientId })
  }

  const handleProcedureSelect = (procedureId: string) => {
    const procedure = procedures.find((p) => p.id === procedureId)
    setSelectedProcedure(procedure || null)
    setFormData({
      ...formData,
      procedureId,
      cost: procedure ? procedure.basePrice.toString() : '',
    })
  }

  const adjustCost = (delta: number) =>
    setFormData((prev) => ({
      ...prev,
      cost: String(Math.max(0, (parseFloat(prev.cost) || 0) + delta)),
    }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!formData.patientId) {
      setError('Please select a patient')
      return
    }
    if (!formData.doctorId) {
      setError('Please select a doctor')
      return
    }
    if (!formData.procedureId) {
      setError('Please select a procedure')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/treatments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          toothNumbers: formData.toothNumbers.length > 0 ? formData.toothNumbers.join(',') : null,
          cost: formData.cost ? parseFloat(formData.cost) : null,
          diagnosisInk: diagnosisInk?.strokes.length ? diagnosisInk : null,
          diagnosisInkDevice: navigator.userAgent,
          clinicalSheet: useExamCard || isMegenagna ? null : clinicalSheet,
          ...(isMegenagna ? { history } : {}),
          ...(useExamCard
            ? {
                examCard,
                chiefComplaint: examCard.chiefComplaint,
                diagnosis: examCard.diagnosis,
                procedureNotes: examCard.treatmentDone,
                followUpRequired: Boolean(examCard.appointedDate),
                followUpDate: examCard.appointedDate || null,
                followUpNotes: examCard.appointedDetails || null,
              }
            : {}),
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create treatment')
      }

      const treatment = await response.json()
      if (formData.patientId) {
        localStorage.removeItem(`diagnosis-ink:${formData.patientId}:new-treatment`)
      }
      router.push(`/treatments/${treatment.id}`)
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const treatmentDetailsCard = (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Treatment Details
          </CardTitle>
          <CardDescription>Select the doctor and procedure</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="doctor">Doctor *</Label>
              <Select
                value={formData.doctorId}
                onValueChange={(value) => setFormData({ ...formData, doctorId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      Dr. {doctor.firstName} {doctor.lastName}
                      {doctor.specialization && ` - ${doctor.specialization}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="procedure">Procedure *</Label>
              <Select value={formData.procedureId} onValueChange={handleProcedureSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select procedure" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(groupedProcedures).map(([category, procs]) => (
                    <div key={category}>
                      <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                        {procedureCategoryConfig[category]?.label || category}
                      </div>
                      {procs.map((proc) => (
                        <SelectItem key={proc.id} value={proc.id}>
                          {proc.code} - {proc.name} ({formatCurrency(proc.basePrice)})
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedProcedure && (
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="font-medium">{selectedProcedure.name}</div>
              {selectedProcedure.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedProcedure.description}
                </p>
              )}
              <div className="flex gap-4 mt-2 text-sm">
                <span>Duration: {selectedProcedure.defaultDuration} min</span>
                <span>Base Price: {formatCurrency(selectedProcedure.basePrice)}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="cost">Treatment Cost</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Decrease treatment cost by 100 ETB"
                onClick={() => adjustCost(-COST_STEP)}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                id="cost"
                type="number"
                min="0"
                step="any"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault()
                    adjustCost(e.key === 'ArrowUp' ? COST_STEP : -COST_STEP)
                  }
                }}
                placeholder="Enter treatment cost"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Increase treatment cost by 100 ETB"
                onClick={() => adjustCost(COST_STEP)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
  // Megenagna works without the dental chart.
  const dentalChart = isMegenagna === false &&
    selectedPatient &&
    (!useExamCard || isMelodyClinic) && (
      <DentalChart
        patientId={selectedPatient.id}
        selectedTeeth={formData.toothNumbers}
        onTeethSelect={(teeth) => setFormData({ ...formData, toothNumbers: teeth })}
      />
    )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/treatments">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Treatment</h1>
          <p className="text-muted-foreground">Record a new treatment for a patient</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        // Good News asked for a short treatment page.
        className={
          compact
            ? 'space-y-3 [&_.p-6]:p-3 [&_button[role=combobox]]:h-8 [&_input]:h-8'
            : 'space-y-6'
        }
      >
        {/* Patient Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Patient Information
            </CardTitle>
            <CardDescription>Select the patient for this treatment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedPatient ? (
              <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium">
                      {selectedPatient.firstName} {selectedPatient.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {selectedPatient.patientId} | {selectedPatient.phone}
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedPatient(null)
                    setFormData({ ...formData, patientId: '' })
                  }}
                >
                  Change
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search patients by name, phone, or ID..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto border rounded-lg">
                  {filteredPatients.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">No patients found</div>
                  ) : (
                    filteredPatients.slice(0, 10).map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => handlePatientSelect(patient.id)}
                        className="w-full flex items-center gap-4 p-3 hover:bg-muted/50 border-b last:border-b-0 text-left"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">
                            {patient.firstName} {patient.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {patient.patientId} | {patient.phone}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {!useExamCard && treatmentDetailsCard}

        {/* Dental Chart */}
        {isGoldenClinic === false && !isMelodyClinic && dentalChart}

        {useExamCard ? (
          <>
            <Card>
              <CardContent className="pt-6">
                <AbiyExamCardForm value={examCard} onChange={setExamCard} compact={compact} />
              </CardContent>
            </Card>
            {(isMelodyClinic || isGoldenClinic) && dentalChart}
            {treatmentDetailsCard}
          </>
        ) : isMegenagna === true ? (
          <Card>
            <CardContent className="space-y-5 pt-6">
              <ExamHistoryFields value={history} onChange={setHistory} />
              <div className="space-y-2">
                <Label htmlFor="others">Others</Label>
                <Textarea
                  id="others"
                  rows={5}
                  value={formData.findings}
                  onChange={(e) => setFormData({ ...formData, findings: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Clinical Notes */}
            <Card>
              <CardHeader>
                <CardTitle>Clinical Notes</CardTitle>
                <CardDescription>
                  Document the clinical findings and treatment notes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="diagnosis">Diagnosis</Label>
                  <Textarea
                    id="diagnosis"
                    value={formData.diagnosis}
                    onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                    placeholder="Clinical diagnosis..."
                    rows={2}
                  />
                </div>

                <div className="space-y-5 rounded-xl border bg-muted/20 p-4">
                  <div>
                    <h3 className="font-semibold">Clinical Assessment Sheet</h3>
                    <p className="text-sm text-muted-foreground">
                      Complete the fields from the clinic treatment sheet.
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="treatmentDate">Date</Label>
                      <Input
                        id="treatmentDate"
                        type="date"
                        value={clinicalSheet.treatmentDate}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, treatmentDate: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clinicalTreatment">Treatment</Label>
                      <Input
                        id="clinicalTreatment"
                        value={selectedProcedure?.name || ''}
                        placeholder="Select a procedure above"
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-2">
                      <Label htmlFor="temperatureC">T°C</Label>
                      <Input
                        id="temperatureC"
                        inputMode="decimal"
                        value={clinicalSheet.temperatureC}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, temperatureC: e.target.value })
                        }
                        placeholder="36.8"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bloodPressure">BP</Label>
                      <Input
                        id="bloodPressure"
                        value={clinicalSheet.bloodPressure}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, bloodPressure: e.target.value })
                        }
                        placeholder="120/80"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="spo2">SpO₂ (%)</Label>
                      <Input
                        id="spo2"
                        inputMode="numeric"
                        value={clinicalSheet.spo2}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, spo2: e.target.value })
                        }
                        placeholder="98"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pulseRate">PR (bpm)</Label>
                      <Input
                        id="pulseRate"
                        inputMode="numeric"
                        value={clinicalSheet.pulseRate}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, pulseRate: e.target.value })
                        }
                        placeholder="72"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="chiefComplaint">C/C — Chief Complaint</Label>
                    <Textarea
                      id="chiefComplaint"
                      value={formData.chiefComplaint}
                      onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
                      placeholder="Patient's main concern or reason for visit..."
                      rows={2}
                    />
                  </div>

                  {(
                    [
                      [
                        'historyPresentIllness',
                        'HPI — History of Present Illness',
                        'History and progression of the current complaint...',
                      ],
                      [
                        'pastMedicalHistory',
                        'PMX — Past Medical History',
                        'Relevant medical history...',
                      ],
                      [
                        'provisionalDiagnosis',
                        'PDX — Provisional Diagnosis',
                        'Provisional clinical diagnosis...',
                      ],
                      [
                        'extraoralExamination',
                        'EOE — Extraoral Examination',
                        'Extraoral examination findings...',
                      ],
                      [
                        'intraoralExamination',
                        'IOE — Intraoral Examination',
                        'Intraoral examination findings...',
                      ],
                      ['assessment', 'ASS — Assessment', 'Clinical assessment...'],
                      [
                        'prescriptionPlan',
                        'RXP — Prescription / Treatment Plan',
                        'Prescription and treatment plan...',
                      ],
                    ] as const
                  ).map(([field, label, placeholder]) => (
                    <div key={field} className="space-y-2">
                      <Label htmlFor={field}>{label}</Label>
                      <Textarea
                        id={field}
                        value={clinicalSheet[field]}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, [field]: e.target.value })
                        }
                        placeholder={placeholder}
                        rows={2}
                      />
                    </div>
                  ))}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nextAppointment">APPT — Next Appointment</Label>
                      <Input
                        id="nextAppointment"
                        type="date"
                        value={clinicalSheet.nextAppointment}
                        onChange={(e) =>
                          setClinicalSheet({ ...clinicalSheet, nextAppointment: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clinicalDoctor">Dr.</Label>
                      <Input
                        id="clinicalDoctor"
                        value={
                          formData.doctorId
                            ? `Dr. ${doctors.find((doctor) => doctor.id === formData.doctorId)?.firstName || ''} ${doctors.find((doctor) => doctor.id === formData.doctorId)?.lastName || ''}`.trim()
                            : ''
                        }
                        placeholder="Select a doctor above"
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Doctor Signature</Label>
                    <SignaturePad
                      value={clinicalSheet.doctorSignature}
                      onChange={(doctorSignature) =>
                        setClinicalSheet({ ...clinicalSheet, doctorSignature })
                      }
                    />
                  </div>
                </div>

                {handwritingEnabled && selectedPatient && (
                  <div className="space-y-2">
                    <div>
                      <Label>Handwritten diagnosis</Label>
                      <p className="text-sm text-muted-foreground">
                        Write naturally with an S Pen or stylus. Keep the typed diagnosis above for
                        search and reports.
                      </p>
                    </div>
                    <HandwritingPad
                      value={diagnosisInk}
                      onChange={setDiagnosisInk}
                      draftKey={`diagnosis-ink:${selectedPatient.id}:new-treatment`}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="findings">Clinical Findings</Label>
                  <Textarea
                    id="findings"
                    value={formData.findings}
                    onChange={(e) => setFormData({ ...formData, findings: e.target.value })}
                    placeholder="Examination findings..."
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="procedureNotes">Procedure Notes</Label>
                    <VoiceInput
                      onTranscript={(text) =>
                        setFormData((prev) => ({
                          ...prev,
                          procedureNotes: prev.procedureNotes
                            ? prev.procedureNotes + ' ' + text
                            : text,
                        }))
                      }
                    />
                  </div>
                  <Textarea
                    id="procedureNotes"
                    value={formData.procedureNotes}
                    onChange={(e) => setFormData({ ...formData, procedureNotes: e.target.value })}
                    placeholder="Details of the procedure performed... (use mic for voice dictation)"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="materialsUsed">Materials Used</Label>
                  <Textarea
                    id="materialsUsed"
                    value={formData.materialsUsed}
                    onChange={(e) => setFormData({ ...formData, materialsUsed: e.target.value })}
                    placeholder="List of materials and supplies used..."
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!useExamCard && (
          <>
            {/* Follow-up */}
            <Card>
              <CardHeader>
                <CardTitle>Follow-up</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="followUpRequired"
                    checked={formData.followUpRequired}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, followUpRequired: checked as boolean })
                    }
                  />
                  <Label htmlFor="followUpRequired">Follow-up required</Label>
                </div>

                {formData.followUpRequired && (
                  <div className="space-y-2">
                    <Label htmlFor="followUpDate">Follow-up Date</Label>
                    <Input
                      id="followUpDate"
                      type="date"
                      value={formData.followUpDate}
                      onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Link href="/treatments">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={loading}>
            {loading ? (
              'Creating...'
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Create Treatment
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
