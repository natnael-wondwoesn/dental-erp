'use client'

import type { ReactNode } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SignaturePad } from '@/components/ui/signature-pad'
import {
  LOWER_TEETH,
  MULTI_FIELDS,
  RADIO_FIELDS,
  UPPER_TEETH,
  type GoldenOrthoCard,
} from '@/lib/golden-ortho-card'

type TextKey = {
  [K in keyof GoldenOrthoCard]: GoldenOrthoCard[K] extends string ? K : never
}[keyof GoldenOrthoCard]
type RadioKey = keyof typeof RADIO_FIELDS
type MultiKey = keyof typeof MULTI_FIELDS

const GOLD = 'border-[#e0b46a]'

function Box({
  title,
  children,
  className = '',
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-lg border ${GOLD} bg-white ${className}`}>
      <h3 className="inline-block rounded-br-lg rounded-tl-lg bg-[#1f2f5c] px-4 py-1 text-xs font-bold uppercase tracking-wide text-white">
        {title}
      </h3>
      <div className="space-y-2 p-3 text-sm">{children}</div>
    </section>
  )
}

function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {label && (
        <span className="min-w-[8.5rem] text-xs font-semibold text-slate-700">{label}</span>
      )}
      {children}
    </div>
  )
}

/**
 * The whole card, laid out in the order of the paper card. `readOnly` turns every field off for
 * viewing a saved record; nothing is ever ticked or filled in by this component itself.
 */
export function GoldenOrthoCardForm({
  value,
  onChange,
  readOnly = false,
  dateLabel,
}: {
  value: GoldenOrthoCard
  onChange?: (next: GoldenOrthoCard) => void
  readOnly?: boolean
  dateLabel: string
}) {
  const set = (patch: Partial<GoldenOrthoCard>) => onChange?.({ ...value, ...patch })

  const text = (
    k: TextKey,
    props: { className?: string; placeholder?: string; suffix?: string } = {}
  ) => (
    <span className={`inline-flex items-center gap-1 ${props.className ?? 'w-40'}`}>
      <Input
        aria-label={k}
        className="h-7 rounded-none border-0 border-b border-slate-400 px-1 text-sm shadow-none focus-visible:ring-0"
        value={value[k]}
        disabled={readOnly}
        placeholder={props.placeholder}
        onChange={(e) => set({ [k]: e.target.value } as Partial<GoldenOrthoCard>)}
      />
      {props.suffix && <span className="text-xs text-slate-500">{props.suffix}</span>}
    </span>
  )

  const area = (k: TextKey, rows = 3) => (
    <Textarea
      aria-label={k}
      rows={rows}
      value={value[k]}
      disabled={readOnly}
      onChange={(e) => set({ [k]: e.target.value } as Partial<GoldenOrthoCard>)}
    />
  )

  // One choice per group, printed as tick boxes like the paper card; ticking the chosen one clears it.
  const pick = (k: RadioKey, only?: readonly string[]) =>
    (only ?? RADIO_FIELDS[k]).map((option) => (
      <label key={option} className="inline-flex items-center gap-1 text-xs">
        <Checkbox
          aria-label={`${k}: ${option}`}
          checked={value[k] === option}
          disabled={readOnly}
          onCheckedChange={(on) => set({ [k]: on ? option : '' } as Partial<GoldenOrthoCard>)}
        />
        {option}
      </label>
    ))

  const multi = (k: MultiKey, options: readonly string[] = MULTI_FIELDS[k], small = false) =>
    options.map((option) => {
      const list = value[k] as string[]
      return (
        <label
          key={option}
          className={`inline-flex items-center gap-1 ${small ? 'flex-col text-[10px]' : 'text-xs'}`}
        >
          {small && <span>{option}</span>}
          <Checkbox
            aria-label={`${k}: ${option}`}
            checked={list.includes(option)}
            disabled={readOnly}
            onCheckedChange={(on) =>
              set({
                [k]: on ? [...list, option] : list.filter((o) => o !== option),
              } as Partial<GoldenOrthoCard>)
            }
          />
          {!small && option}
        </label>
      )
    })

  const noneYes = (k: 'medicalConditions' | 'medications' | 'allergies', label: string) => (
    <Row label={label}>
      {pick(k)}
      {text(`${k}Details` as TextKey, { className: 'w-56' })}
    </Row>
  )

  return (
    <div className="space-y-3" data-testid="golden-ortho-card">
      <div className={`grid gap-2 border-b ${GOLD} pb-3 text-sm sm:grid-cols-2`}>
        <Row label="Patient ID:">{text('patientId')}</Row>
        <Row label="Date:">
          <span className="font-medium" data-testid="card-date">
            {dateLabel}
          </span>
        </Row>
        <Row label="Age:">{text('age', { className: 'w-20' })}</Row>
        <Row label="Sex:">{pick('sex')}</Row>
        <Row label="Case No.:">{text('caseNo')}</Row>
        <Row label="Patient Name:">{text('patientName', { className: 'w-64' })}</Row>
        <Row label="Address:">{text('address', { className: 'w-64' })}</Row>
        <Row label="Tel.:">{text('tel')}</Row>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="Medical History">
          {noneYes('medicalConditions', 'Medical Conditions:')}
          {noneYes('medications', 'Medications:')}
          {noneYes('allergies', 'Allergies:')}
          <Row label="Habits:">
            {multi('habits')}
            {text('habitsOther', { className: 'w-40', placeholder: 'Other' })}
          </Row>
          <Row label="Ankyloses suspected:">{pick('ankylosesSuspected')}</Row>
          <Row label="TMJ symptoms:">{pick('tmjSymptoms')}</Row>
          <Row label="Trauma history:">
            {pick('traumaHistory')}
            {text('traumaDetails', { className: 'w-48', placeholder: 'Details' })}
          </Row>
        </Box>
        <Box title="Facial Analysis">
          <Row label="Facial Form:">{text('facialForm', { className: 'w-56' })}</Row>
          <Row label="Profile:">{pick('profile')}</Row>
          <Row label="Nasolabial Angle:">
            {text('nasolabialAngle', { className: 'w-24', suffix: '°' })}
          </Row>
          <Row label="Lip Competence:">{pick('lipCompetence')}</Row>
          <Row label="Smile Line:">{pick('smileLine')}</Row>
          <Row label="Mentolabial sulcus:">{pick('mentolabialSulcus')}</Row>
          <Row label="Other observations:">{area('facialOtherObservations', 2)}</Row>
        </Box>
      </div>

      <Box title="Extra-oral & Intra-oral Examination">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#b07b25]">MOLAR RELATION</div>
            <Row label="Right:">{pick('molarRight')}</Row>
            <Row label="Left:">{pick('molarLeft')}</Row>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#b07b25]">CANINE RELATION</div>
            <Row label="Right:">{pick('canineRight')}</Row>
            <Row label="Left:">{pick('canineLeft')}</Row>
          </div>
          <div className="space-y-1">
            <Row label="OVERJET">{text('overjet', { className: 'w-20', suffix: 'mm' })}</Row>
            <Row label="OVERBITE">{text('overbite', { className: 'w-20', suffix: 'mm' })}</Row>
            <div className="text-xs font-bold text-[#b07b25]">CROSSBITE</div>
            <Row>{multi('crossbite')}</Row>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#b07b25]">MIDLINE</div>
            <Row label="Maxillary">
              {text('midlineMaxillary', { className: 'w-20', suffix: 'mm' })}
            </Row>
            <Row label="Mandibular">
              {text('midlineMandibular', { className: 'w-20', suffix: 'mm' })}
            </Row>
            <div className="text-xs font-bold text-[#b07b25]">Deviation</div>
            <Row>{pick('deviation')}</Row>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#b07b25]">TEETH PRESENT</div>
            <div className="flex items-end gap-1">
              <span className="w-4 text-xs font-bold">U</span>
              <div className="flex gap-1 overflow-x-auto">
                {multi('teethPresentUpper', UPPER_TEETH, true)}
              </div>
            </div>
            <div className="flex items-end gap-1">
              <span className="w-4 text-xs font-bold">L</span>
              <div className="flex gap-1 overflow-x-auto">
                {multi('teethPresentLower', LOWER_TEETH, true)}
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <Row label="Missing Teeth:">{text('missingTeeth', { className: 'w-56' })}</Row>
            <Row label="Supernumerary Teeth:">
              {text('supernumeraryTeeth', { className: 'w-56' })}
            </Row>
            <Row label="Impacted Teeth:">{text('impactedTeeth', { className: 'w-56' })}</Row>
            <Row label="Peg Laterals:">
              {pick('pegLaterals')}
              <span className="text-xs font-semibold text-slate-700">Teeth Shape Anomaly:</span>
              {text('teethShapeAnomaly', { className: 'w-40' })}
            </Row>
            <Row label="Other:">{text('examOther', { className: 'w-56' })}</Row>
          </div>
        </div>
      </Box>

      <div className="grid gap-3 lg:grid-cols-3">
        <Box title="Intra-oral Examination">
          {(
            [
              ['oralMucosa', 'Oral Mucosa:'],
              ['tongue', 'Tongue:'],
              ['frenum', 'Frenum:'],
            ] as const
          ).map(([k, label]) => (
            <Row key={k} label={label}>
              {pick(k)}
              {text(`${k}Details` as TextKey, { className: 'w-24', placeholder: 'Details' })}
            </Row>
          ))}
          <Row label="Tonsils:">{pick('tonsils')}</Row>
          <Row label="Oral Hygiene:">{pick('oralHygiene')}</Row>
          <Row label="Caries Activity:">{pick('cariesActivity')}</Row>
          <Row label="Gingiva:">{pick('gingiva')}</Row>
          <Row label="Other Findings:">{area('intraOralOtherFindings', 3)}</Row>
        </Box>
        <Box title="Occlusal Analysis">
          <Row label="Occlusal Plane:">{pick('occlusalPlane')}</Row>
          <Row label="Curve of Spee:">{pick('curveOfSpee')}</Row>
          <Row label="Curve of Wilson:">{pick('curveOfWilson')}</Row>
          <Row label="Occlusal Cant:">{pick('occlusalCant')}</Row>
          <Row label="Posterior Interference:">{pick('posteriorInterference')}</Row>
          <Row label="Anterior Interference:">{pick('anteriorInterference')}</Row>
          <Row label="Other:">{area('occlusalOther', 2)}</Row>
        </Box>
        <div className="space-y-3">
          <Box title="Periodontal Status">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left">
                  <th className="w-1/3 border p-1">Index</th>
                  <th className="border p-1">Score</th>
                  <th className="border p-1">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['plaqueIndex', 'Plaque Index'],
                    ['gingivalIndex', 'Gingival Index'],
                    ['bleedingOnProbing', 'Bleeding on Probing'],
                    ['calculus', 'Calculus'],
                    ['pocketDepth', 'Pocket Depth'],
                  ] as const
                ).map(([k, label]) => (
                  <tr key={k}>
                    <td className="border p-1 font-semibold">{label}</td>
                    <td className="border p-0">
                      {text(`${k}Score` as TextKey, { className: 'w-full' })}
                    </td>
                    <td className="border p-0">
                      {text(`${k}Remarks` as TextKey, { className: 'w-full' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
          <Box title="TMJ Evaluation">
            <Row label="Pain:">{pick('tmjPain')}</Row>
            <Row label="Clicking/Popping:">{pick('tmjClicking')}</Row>
            <Row label="Limitation of Movement:">{pick('tmjLimitation')}</Row>
            <Row label="Others:">{text('tmjOthers', { className: 'w-40' })}</Row>
          </Box>
        </div>
      </div>

      <Box title="Radiographic Examination">
        <Row>
          {multi('radiographs')}
          {text('radiographsOther', { className: 'w-40', placeholder: 'Other' })}
        </Row>
      </Box>

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="Diagnosis">{area('diagnosis', 6)}</Box>
        <Box title="Treatment Plan">
          <Row label="Treatment Objectives:">{area('treatmentObjectives', 2)}</Row>
          <Row label="Proposed Treatment:">{area('proposedTreatment', 2)}</Row>
          <Row label="Appliances:">{text('appliances', { className: 'w-64' })}</Row>
          <Row label="Treatment Duration (Estimated):">
            {text('treatmentDuration', { className: 'w-40' })}
          </Row>
          <Row label="Retention Plan:">{text('retentionPlan', { className: 'w-64' })}</Row>
        </Box>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="Treatment Done / Progress Notes">{area('treatmentDone', 4)}</Box>
        <Box title="Next Appointment">
          <Row label="Date:">
            <Input
              type="date"
              aria-label="nextAppointmentDate"
              className="h-8 w-44"
              value={value.nextAppointmentDate}
              disabled={readOnly}
              onChange={(e) => set({ nextAppointmentDate: e.target.value })}
            />
          </Row>
          <Row label="Time:">
            <Input
              type="time"
              aria-label="nextAppointmentTime"
              className="h-8 w-36"
              value={value.nextAppointmentTime}
              disabled={readOnly}
              onChange={(e) => set({ nextAppointmentTime: e.target.value })}
            />
          </Row>
        </Box>
      </div>

      <div className={`grid gap-3 rounded-lg border ${GOLD} p-3 lg:grid-cols-2`}>
        <div className="space-y-2">
          <Row label="Doctor's Name:">{text('doctorName', { className: 'w-56' })}</Row>
          <div className="text-xs font-semibold text-slate-700">Doctor&apos;s Signature:</div>
          {readOnly ? (
            value.doctorSignature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value.doctorSignature}
                alt="Doctor's signature"
                className="h-20 rounded border"
              />
            )
          ) : (
            <SignaturePad
              value={value.doctorSignature}
              onChange={(v) => set({ doctorSignature: v })}
            />
          )}
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Patient/Guardian Signature:</div>
          {readOnly ? (
            value.patientSignature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value.patientSignature}
                alt="Patient or guardian signature"
                className="h-20 rounded border"
              />
            )
          ) : (
            <SignaturePad
              value={value.patientSignature}
              onChange={(v) => set({ patientSignature: v })}
            />
          )}
          <Row label="Date:">
            <span className="font-medium">{dateLabel}</span>
          </Row>
        </div>
      </div>
    </div>
  )
}
