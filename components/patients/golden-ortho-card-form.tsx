'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { SignaturePad } from '@/components/ui/signature-pad'
import {
  LOWER_TEETH,
  MULTI_FIELDS,
  RADIO_FIELDS,
  UPPER_TEETH,
  type GoldenOrthoCard,
} from '@/lib/golden-ortho-card'
import styles from './golden-ortho-card-form.module.css'

type TextKey = {
  [K in keyof GoldenOrthoCard]: GoldenOrthoCard[K] extends string ? K : never
}[keyof GoldenOrthoCard]
type RadioKey = keyof typeof RADIO_FIELDS
type MultiKey = keyof typeof MULTI_FIELDS

const REFERENCE = '/assets/golden-ortho-card-reference.jpg'

function Section({
  title,
  icon,
  children,
  className = '',
}: {
  title: string
  icon?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`${styles.section} ${className}`}>
      <h3 className={styles.sectionTitle}>
        {icon && <span className={styles.sectionIcon} data-icon={icon} aria-hidden="true" />}
        {title}
      </h3>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  )
}

/** An editable, print sized copy of Golden's paper examination card. */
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
  const [signatureOpen, setSignatureOpen] = useState<'doctor' | 'patient' | null>(null)
  const set = (patch: Partial<GoldenOrthoCard>) => onChange?.({ ...value, ...patch })
  const field = (k: TextKey, width?: string, label?: string) => (
    <input
      aria-label={k}
      className={styles.line}
      style={width ? { width } : undefined}
      value={value[k]}
      disabled={readOnly}
      onChange={(e) => set({ [k]: e.target.value } as Partial<GoldenOrthoCard>)}
      title={label}
    />
  )
  const area = (k: TextKey, height?: string) => (
    <textarea
      aria-label={k}
      className={styles.writing}
      style={height ? { height } : undefined}
      value={value[k]}
      disabled={readOnly}
      onChange={(e) => set({ [k]: e.target.value } as Partial<GoldenOrthoCard>)}
    />
  )
  const pick = (k: RadioKey) =>
    RADIO_FIELDS[k].map((option) => (
      <label key={option} className={styles.choice}>
        <input
          type="checkbox"
          aria-label={`${k}: ${option}`}
          checked={value[k] === option}
          disabled={readOnly}
          onChange={(e) => set({ [k]: e.target.checked ? option : '' } as Partial<GoldenOrthoCard>)}
        />
        {option}
      </label>
    ))
  const multi = (k: MultiKey, options: readonly string[] = MULTI_FIELDS[k]) =>
    options.map((option) => (
      <label key={option} className={styles.choice}>
        <input
          type="checkbox"
          aria-label={`${k}: ${option}`}
          checked={(value[k] as string[]).includes(option)}
          disabled={readOnly}
          onChange={(e) => {
            const list = value[k] as string[]
            set({
              [k]: e.target.checked ? [...list, option] : list.filter((o) => o !== option),
            } as Partial<GoldenOrthoCard>)
          }}
        />
        {option}
      </label>
    ))
  const row = (label: string, children: ReactNode) => (
    <div className={styles.row}>
      <span>{label}</span>
      {children}
    </div>
  )
  const history = (k: 'medicalConditions' | 'medications' | 'allergies', label: string) =>
    row(
      label,
      <>
        {pick(k)}
        {field(`${k}Details` as TextKey)}
      </>
    )
  const toothRow = (
    k: 'teethPresentUpper' | 'teethPresentLower',
    teeth: readonly string[],
    label: string
  ) => (
    <div className={styles.toothRow}>
      <span className={styles.toothRowLabel}>{label}</span>
      {teeth.map((tooth) => (
        <label key={tooth} className={styles.tooth}>
          {k === 'teethPresentUpper' && <span>{tooth}</span>}
          <input
            type="checkbox"
            aria-label={`${k}: ${tooth}`}
            checked={(value[k] as string[]).includes(tooth)}
            disabled={readOnly}
            onChange={(e) => {
              const list = value[k] as string[]
              set({
                [k]: e.target.checked ? [...list, tooth] : list.filter((o) => o !== tooth),
              } as Partial<GoldenOrthoCard>)
            }}
          />
          {k === 'teethPresentLower' && <span>{tooth}</span>}
        </label>
      ))}
    </div>
  )
  const signature = (kind: 'doctor' | 'patient') => {
    const data = value[kind === 'doctor' ? 'doctorSignature' : 'patientSignature']
    return (
      <span className={styles.signatureLine}>
        {data && (
          <Image
            src={data}
            alt={kind === 'doctor' ? "Doctor's signature" : 'Patient or guardian signature'}
            width={180}
            height={21}
            unoptimized
          />
        )}
      </span>
    )
  }

  return (
    <div className={styles.scroll}>
      <article className={styles.card} data-testid="golden-ortho-card">
        <header className={styles.brandHeader}>
          <Image
            src={REFERENCE}
            alt=""
            aria-hidden="true"
            width={853}
            height={1280}
            unoptimized
            priority
          />
          <h2 className={styles.srOnly}>
            Golden Speciality Dental Clinic — Orthodontic Examination Card — Patient Record
          </h2>
        </header>

        <div className={styles.patientBlock}>
          <div className={styles.patientTop}>
            {row('Patient ID:', field('patientId'))}
            {row(
              'Date:',
              <span className={styles.dateLine} data-testid="card-date">
                {dateLabel}
              </span>
            )}
            {row('Age:', field('age'))}
            <div className={styles.row}>
              <span>Sex:</span>
              {pick('sex')}
            </div>
            {row('Case No.:', field('caseNo'))}
          </div>
          {row('Patient Name:', field('patientName'))}
          <div className={styles.patientBottom}>
            {row('Address:', field('address'))}
            {row('Tel.:', field('tel'))}
          </div>
        </div>

        <div className={styles.topSections}>
          <Section title="Medical History" icon="▤">
            {history('medicalConditions', 'Medical Conditions:')}
            {history('medications', 'Medications:')}
            {history('allergies', 'Allergies:')}
            <div className={styles.habits}>
              <span>Habits:</span>
              <div className={styles.habitRows}>
                <div>{multi('habits', MULTI_FIELDS.habits.slice(0, 2))}</div>
                <div>
                  {multi('habits', MULTI_FIELDS.habits.slice(2))}
                  {field('habitsOther')}
                </div>
              </div>
            </div>
            {row('Ankyloses suspected:', pick('ankylosesSuspected'))}
            {row('TMJ symptoms:', pick('tmjSymptoms'))}
            {row(
              'Trauma history:',
              <>
                {pick('traumaHistory')}
                <span>Details:</span>
                {field('traumaDetails')}
              </>
            )}
          </Section>
          <Section title="Facial Analysis" icon="♙">
            <div className={styles.facialContent}>
              <div className={styles.profileDrawing} aria-hidden="true">
                <Image src={REFERENCE} alt="" width={853} height={1280} unoptimized priority />
              </div>
              <div className={styles.facialRows}>
                {row('Facial Form:', field('facialForm'))}
                {row('Profile:', pick('profile'))}
                {row('Nasolabial Angle:', <>{field('nasolabialAngle')}°</>)}
                {row('Lip Competence:', pick('lipCompetence'))}
                {row('Smile Line:', pick('smileLine'))}
                {row('Mentolabial sulcus:', pick('mentolabialSulcus'))}
                {row('Other observations:', field('facialOtherObservations'))}
                <div className={styles.blankLine} />
              </div>
            </div>
          </Section>
        </div>

        <Section
          title="Extra-oral & Intra-oral Examination"
          icon="♜"
          className={styles.examSection}
        >
          <div className={styles.relations}>
            <div>
              <strong>MOLAR RELATION</strong>
              {row('Right:', pick('molarRight'))}
              {row('Left:', pick('molarLeft'))}
            </div>
            <div>
              <strong>CANINE RELATION</strong>
              {row('Right:', pick('canineRight'))}
              {row('Left:', pick('canineLeft'))}
            </div>
            <div>
              {row('OVERJET', <>{field('overjet')} mm</>)}
              {row('OVERBITE', <>{field('overbite')} mm</>)}
              <strong>CROSSBITE</strong>
              <div>{multi('crossbite')}</div>
            </div>
            <div>
              <strong>MIDLINE</strong>
              {row('Maxillary', <>{field('midlineMaxillary')} mm</>)}
              {row('Mandibular', <>{field('midlineMandibular')} mm</>)}
              <strong>Deviation</strong>
              <div>{pick('deviation')}</div>
            </div>
          </div>
          <div className={styles.teethArea}>
            <div className={styles.teethChart}>
              <strong>TEETH PRESENT</strong>
              {toothRow('teethPresentUpper', UPPER_TEETH, 'U')}
              {toothRow('teethPresentLower', LOWER_TEETH, 'L')}
            </div>
            <div className={styles.teethNotes}>
              {row('Missing Teeth:', field('missingTeeth'))}
              {row('Supernumerary Teeth:', field('supernumeraryTeeth'))}
              {row('Impacted Teeth:', field('impactedTeeth'))}
              <div className={styles.row}>
                <span>Peg Laterals:</span>
                {pick('pegLaterals')}
                <span>Teeth Shape Anomaly:</span>
                {field('teethShapeAnomaly')}
              </div>
              {row('Other:', field('examOther'))}
            </div>
          </div>
        </Section>

        <div className={styles.middleSections}>
          <Section title="Intra-oral Examination" icon="♧">
            {(['oralMucosa', 'tongue', 'frenum'] as const).map((k) => (
              <div key={k} className={styles.row}>
                <span>
                  {k === 'oralMucosa' ? 'Oral Mucosa:' : k === 'tongue' ? 'Tongue:' : 'Frenum:'}
                </span>
                {pick(k)}
                <span>Details:</span>
                {field(`${k}Details` as TextKey)}
              </div>
            ))}
            {row('Tonsils:', pick('tonsils'))}
            {row('Oral Hygiene:', pick('oralHygiene'))}
            {row('Caries Activity:', pick('cariesActivity'))}
            {row('Gingiva:', pick('gingiva'))}
            {row('Other Findings:', field('intraOralOtherFindings'))}
            <div className={styles.blankLine} />
          </Section>
          <Section title="Occlusal Analysis" icon="♧">
            {row('Occlusal Plane:', pick('occlusalPlane'))}
            {row('Curve of Spee:', pick('curveOfSpee'))}
            {row('Curve of Wilson:', pick('curveOfWilson'))}
            {row('Occlusal Cant:', pick('occlusalCant'))}
            {row('Posterior Interference:', pick('posteriorInterference'))}
            {row('Anterior Interference:', pick('anteriorInterference'))}
            {row('Other:', field('occlusalOther'))}
            <div className={styles.blankLine} />
          </Section>
          <div className={styles.rightMiddle}>
            <Section title="Periodontal Status" icon="♧">
              <table className={styles.periodontal}>
                <thead>
                  <tr>
                    <th>Index</th>
                    <th>Score</th>
                    <th>Remarks</th>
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
                      <td>{label}</td>
                      <td>{field(`${k}Score` as TextKey)}</td>
                      <td>{field(`${k}Remarks` as TextKey)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
            <Section title="TMJ Evaluation" icon="♧">
              {row('Pain:', pick('tmjPain'))}
              {row('Clicking/Popping:', pick('tmjClicking'))}
              {row('Limitation of Movement:', pick('tmjLimitation'))}
              {row('Others:', field('tmjOthers'))}
            </Section>
          </div>
        </div>

        <Section title="Radiographic Examination" icon="▧" className={styles.radiographic}>
          <div>
            {multi('radiographs', MULTI_FIELDS.radiographs.slice(0, -1))}
            <span>Other:</span>
            {field('radiographsOther')}
          </div>
        </Section>

        <div className={styles.planSections}>
          <Section title="Diagnosis" className={styles.diagnosis}>
            {area('diagnosis', '112px')}
          </Section>
          <Section title="Treatment Plan" className={styles.treatmentPlan}>
            {row('Treatment Objectives:', field('treatmentObjectives'))}
            {row('Proposed Treatment:', field('proposedTreatment'))}
            {row('Appliances:', field('appliances'))}
            {row('Treatment Duration (Estimated):', field('treatmentDuration'))}
            {row('Retention Plan:', field('retentionPlan'))}
          </Section>
        </div>
        <div className={styles.progressSection}>
          <div>
            <h3>Treatment Done / Progress Notes</h3>
            {area('treatmentDone', '40px')}
          </div>
          <div>
            <h3>Next Appointment</h3>
            <div className={styles.row}>
              <span>Date:</span>
              <input
                type="date"
                aria-label="nextAppointmentDate"
                value={value.nextAppointmentDate}
                readOnly={readOnly}
                onChange={(e) => set({ nextAppointmentDate: e.target.value })}
              />
              <span>Time:</span>
              <input
                type="time"
                aria-label="nextAppointmentTime"
                value={value.nextAppointmentTime}
                readOnly={readOnly}
                onChange={(e) => set({ nextAppointmentTime: e.target.value })}
              />
            </div>
          </div>
        </div>
        <div className={styles.signatures}>
          {row("Doctor's Name:", field('doctorName'))}
          <div className={styles.row}>
            <span>Signature:</span>
            {signature('doctor')}
          </div>
          <div className={styles.row}>
            <span>Patient/Guardian Signature:</span>
            {signature('patient')}
          </div>
          {row('Date:', <span className={styles.dateLine}>{dateLabel}</span>)}
        </div>
        <footer className={styles.brandFooter}>
          <Image
            src={REFERENCE}
            alt=""
            aria-hidden="true"
            width={853}
            height={1280}
            unoptimized
            priority
          />
        </footer>
      </article>
      {!readOnly && (
        <div className={styles.signatureEditor}>
          <div className={styles.signatureButtons}>
            <button
              type="button"
              onClick={() => setSignatureOpen(signatureOpen === 'doctor' ? null : 'doctor')}
            >
              Draw doctor signature
            </button>
            <button
              type="button"
              onClick={() => setSignatureOpen(signatureOpen === 'patient' ? null : 'patient')}
            >
              Draw patient/guardian signature
            </button>
          </div>
          {signatureOpen && (
            <SignaturePad
              height={100}
              value={value[signatureOpen === 'doctor' ? 'doctorSignature' : 'patientSignature']}
              onChange={(signature) =>
                set({
                  [signatureOpen === 'doctor' ? 'doctorSignature' : 'patientSignature']: signature,
                })
              }
            />
          )}
        </div>
      )}
    </div>
  )
}
