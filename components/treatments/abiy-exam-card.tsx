'use client'

import type { ReactNode } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { CARIES_CLASSES, MOBILE_DEGREES, type AbiyExamCard } from '@/lib/abiy-exam-card'
import type { DentalHistory } from '@/lib/dental-history'

const COMPACT_FIELDS =
  '[&_input]:h-8 [&_textarea]:h-9 [&_textarea]:min-h-9 [&_section]:space-y-2 [&_section]:p-3'

const toggle = (list: string[], option: string, on: boolean) =>
  on ? [...list, option] : list.filter((o) => o !== option)

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border bg-muted/20 p-4">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

function Check({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}

/** "Medical History" and "Dental History" tick boxes (exam card and clinical assessment). */
export function ExamHistoryFields({
  value,
  onChange,
}: {
  value: DentalHistory
  onChange: (next: DentalHistory) => void
}) {
  const set = <K extends keyof DentalHistory>(key: K, v: DentalHistory[K]) =>
    onChange({ ...value, [key]: v })

  return (
    <>
      <Section title="Medical History">
        <div className="flex flex-wrap gap-6">
          <Check
            id="ec-drug-allergy"
            label="Drug Allergy"
            checked={value.drugAllergy}
            onChange={(v) => set('drugAllergy', v)}
          />
          <Check
            id="ec-gi"
            label="GI Problem"
            checked={value.giProblem}
            onChange={(v) => set('giProblem', v)}
          />
        </div>
      </Section>

      <Section title="Dental History">
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium">Missed Teeth</div>
            <Check
              id="ec-missed"
              label="Missed Teeth"
              checked={value.missedTeeth}
              onChange={(v) => set('missedTeeth', v)}
            />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">Mobile Teeth</div>
            <div className="flex flex-wrap gap-6">
              {MOBILE_DEGREES.map((d) => (
                <Check
                  key={d}
                  id={`ec-mobile-${d}`}
                  label={d}
                  checked={value.mobileTeeth.includes(d)}
                  onChange={(on) => set('mobileTeeth', toggle(value.mobileTeeth, d, on))}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">Dental Caries</div>
            <div className="grid max-w-md grid-cols-3 gap-x-6 gap-y-3">
              {CARIES_CLASSES.map((c) => (
                <Check
                  key={c}
                  id={`ec-caries-${c}`}
                  label={`Class ${c}`}
                  checked={value.dentalCaries.includes(c)}
                  onChange={(on) => set('dentalCaries', toggle(value.dentalCaries, c, on))}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <Check
              id="ec-filling"
              label="Filling Teeth"
              checked={value.fillingTeeth}
              onChange={(v) => set('fillingTeeth', v)}
            />
            <Check
              id="ec-rct"
              label="RCT Done"
              checked={value.rctDone}
              onChange={(v) => set('rctDone', v)}
            />
            <Check
              id="ec-prosthesis"
              label="Prosthesis"
              checked={value.prosthesis}
              onChange={(v) => set('prosthesis', v)}
            />
          </div>
        </div>
      </Section>
    </>
  )
}

/** The clinic's Examination Card, in the same order and grouping as the paper card. */
export function AbiyExamCardForm({
  value,
  onChange,
  compact,
}: {
  value: AbiyExamCard
  onChange: (next: AbiyExamCard) => void
  /** Short layout: more fields per row and one-line text boxes. */
  compact?: boolean
}) {
  const set = <K extends keyof AbiyExamCard>(key: K, v: AbiyExamCard[K]) =>
    onChange({ ...value, [key]: v })

  return (
    <div
      className={compact ? `space-y-3 ${COMPACT_FIELDS}` : 'space-y-5'}
      data-testid="abiy-exam-card"
    >
      <div>
        <h3 className="text-lg font-semibold">Examination Card</h3>
        <p className="text-sm text-muted-foreground">
          Same fields and order as the clinic&apos;s paper card.
        </p>
      </div>

      <Section title="Patient Information">
        <div
          className={
            compact ? 'grid gap-2 sm:grid-cols-2 lg:grid-cols-4' : 'grid gap-4 md:grid-cols-2'
          }
        >
          <Field id="ec-name" label="Patient Name">
            <Input
              id="ec-name"
              value={value.patientName}
              onChange={(e) => set('patientName', e.target.value)}
            />
          </Field>
          <Field id="ec-cardno" label="Patient Card No.">
            <Input
              id="ec-cardno"
              value={value.cardNo}
              onChange={(e) => set('cardNo', e.target.value)}
            />
          </Field>
          <div className="space-y-2">
            <Label>Sex</Label>
            <RadioGroup
              value={value.sex}
              onValueChange={(v) => set('sex', v as AbiyExamCard['sex'])}
              className="flex gap-6 pt-2"
            >
              {(['Male', 'Female'] as const).map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <RadioGroupItem value={s} id={`ec-sex-${s}`} />
                  <Label htmlFor={`ec-sex-${s}`} className="font-normal">
                    {s}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          <Field id="ec-age" label="Age">
            <Input
              id="ec-age"
              type="number"
              min={0}
              max={130}
              value={value.age}
              onChange={(e) => set('age', e.target.value)}
            />
          </Field>
          <Field id="ec-address" label="Address">
            <Input
              id="ec-address"
              value={value.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </Field>
          <Field id="ec-tel" label="Telephone (Tel.)">
            <Input
              id="ec-tel"
              type="tel"
              value={value.tel}
              onChange={(e) => set('tel', e.target.value)}
            />
          </Field>
          <Field id="ec-date" label="Date">
            <Input
              id="ec-date"
              type="date"
              value={value.date}
              onChange={(e) => set('date', e.target.value)}
            />
          </Field>
        </div>
        <Field id="ec-remarks" label="Remarks">
          <Textarea
            id="ec-remarks"
            rows={2}
            value={value.remarks}
            onChange={(e) => set('remarks', e.target.value)}
          />
        </Field>
      </Section>

      <Section title="Examination and Treatment">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="ec-temp" label="T/F (°C)">
            <Input
              id="ec-temp"
              type="number"
              step="0.1"
              value={value.temperature}
              onChange={(e) => set('temperature', e.target.value)}
            />
          </Field>
          <Field id="ec-bp" label="B/P (mmHg)">
            <Input
              id="ec-bp"
              value={value.bloodPressure}
              onChange={(e) => set('bloodPressure', e.target.value)}
            />
          </Field>
          <Field id="ec-diabetic" label="Diabetic (mg/dl)">
            <Input
              id="ec-diabetic"
              type="number"
              value={value.diabetic}
              onChange={(e) => set('diabetic', e.target.value)}
            />
          </Field>
        </div>
        <div className={compact ? 'grid gap-2 md:grid-cols-3' : 'space-y-4'}>
          <Field id="ec-cc" label="Chief Complaint (c/c)">
            <Textarea
              id="ec-cc"
              rows={2}
              value={value.chiefComplaint}
              onChange={(e) => set('chiefComplaint', e.target.value)}
            />
          </Field>
          <Field id="ec-eo" label="Extra Oral Examination (E/OI)">
            <Textarea
              id="ec-eo"
              rows={2}
              value={value.extraOral}
              onChange={(e) => set('extraOral', e.target.value)}
            />
          </Field>
          <Field id="ec-io" label="Intra Oral Examination (I/OI)">
            <Textarea
              id="ec-io"
              rows={2}
              value={value.intraOral}
              onChange={(e) => set('intraOral', e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <ExamHistoryFields value={value} onChange={(history) => onChange({ ...value, ...history })} />

      <Section title="Diagnosis and Treatment">
        <Field id="ec-with" label="With">
          <Input id="ec-with" value={value.with} onChange={(e) => set('with', e.target.value)} />
        </Field>
        <div className={compact ? 'grid gap-2 md:grid-cols-3' : 'space-y-4'}>
          <Field id="ec-diagnosis" label="Diagnosis">
            <Textarea
              id="ec-diagnosis"
              rows={2}
              value={value.diagnosis}
              onChange={(e) => set('diagnosis', e.target.value)}
            />
          </Field>
          <Field id="ec-plane" label="Treatment Plane">
            <Textarea
              id="ec-plane"
              rows={2}
              value={value.treatmentPlane}
              onChange={(e) => set('treatmentPlane', e.target.value)}
            />
          </Field>
          <Field id="ec-done" label="Treatment Done">
            <Textarea
              id="ec-done"
              rows={2}
              value={value.treatmentDone}
              onChange={(e) => set('treatmentDone', e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <Field id="ec-appt-date" label="Appointed">
            <Input
              id="ec-appt-date"
              type="date"
              value={value.appointedDate}
              onChange={(e) => set('appointedDate', e.target.value)}
            />
          </Field>
          <Field id="ec-appt-details" label="Appointment details">
            <Input
              id="ec-appt-details"
              value={value.appointedDetails}
              onChange={(e) => set('appointedDetails', e.target.value)}
            />
          </Field>
        </div>
      </Section>
    </div>
  )
}

/** Read-only view of a saved card (only what was filled in). */
export function AbiyExamCardView({ card }: { card: AbiyExamCard }) {
  const rows: [string, string][] = [
    ['Patient Name', card.patientName],
    ['Patient Card No.', card.cardNo],
    ['Sex', card.sex],
    ['Age', card.age],
    ['Address', card.address],
    ['Telephone (Tel.)', card.tel],
    ['Date', card.date],
    ['Remarks', card.remarks],
    ['T/F (°C)', card.temperature],
    ['B/P (mmHg)', card.bloodPressure],
    ['Diabetic (mg/dl)', card.diabetic],
    ['Chief Complaint (c/c)', card.chiefComplaint],
    ['Extra Oral Examination (E/OI)', card.extraOral],
    ['Intra Oral Examination (I/OI)', card.intraOral],
    [
      'Medical History',
      [card.drugAllergy && 'Drug Allergy', card.giProblem && 'GI Problem']
        .filter(Boolean)
        .join(', '),
    ],
    ['Missed Teeth', card.missedTeeth ? 'Missed Teeth' : ''],
    ['Mobile Teeth', card.mobileTeeth.join(', ')],
    ['Dental Caries', card.dentalCaries.map((c) => `Class ${c}`).join(', ')],
    [
      'Filling / RCT / Prosthesis',
      [
        card.fillingTeeth && 'Filling Teeth',
        card.rctDone && 'RCT Done',
        card.prosthesis && 'Prosthesis',
      ]
        .filter(Boolean)
        .join(', '),
    ],
    ['With', card.with],
    ['Diagnosis', card.diagnosis],
    ['Treatment Plane', card.treatmentPlane],
    ['Treatment Done', card.treatmentDone],
    ['Appointed', [card.appointedDate, card.appointedDetails].filter(Boolean).join(' · ')],
  ]
  return (
    <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
      <div className="font-semibold">Examination Card</div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {rows
          .filter(([, v]) => v)
          .map(([label, v]) => (
            <div key={label}>
              <dt className="font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1 whitespace-pre-wrap">{v}</dd>
            </div>
          ))}
      </dl>
    </div>
  )
}
