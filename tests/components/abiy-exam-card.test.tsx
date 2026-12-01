import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it } from 'vitest'

import { AbiyExamCardForm } from '@/components/treatments/abiy-exam-card'
import { EMPTY_ABIY_EXAM_CARD, type AbiyExamCard } from '@/lib/abiy-exam-card'

let latest: AbiyExamCard = EMPTY_ABIY_EXAM_CARD
function Harness() {
  const [card, setCard] = useState(EMPTY_ABIY_EXAM_CARD)
  latest = card
  return <AbiyExamCardForm value={card} onChange={setCard} />
}

it('has the card sections in order, with only the two medical history options and nothing ticked', () => {
  render(<Harness />)
  const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
  expect(headings).toEqual([
    'Examination Card',
    'Patient Information',
    'Examination and Treatment',
    'Medical History',
    'Dental History',
    'Diagnosis and Treatment',
  ])
  expect(screen.getByLabelText('Drug Allergy')).toBeInTheDocument()
  expect(screen.getByLabelText('GI Problem')).toBeInTheDocument()
  expect(screen.queryByLabelText(/diabetes|hypertension/i)).toBeNull()
  expect(
    screen.getAllByRole('checkbox').filter((c) => c.getAttribute('aria-checked') === 'true')
  ).toHaveLength(0)
})

it('uses the specified input types', () => {
  render(<Harness />)
  expect(screen.getByLabelText('Age')).toHaveAttribute('type', 'number')
  expect(screen.getByLabelText('Telephone (Tel.)')).toHaveAttribute('type', 'tel')
  expect(screen.getByLabelText('Date')).toHaveAttribute('type', 'date')
  expect(screen.getByLabelText('Appointed')).toHaveAttribute('type', 'date')
  expect(screen.getByLabelText('T/F (°C)')).toHaveAttribute('type', 'number')
  expect(screen.getByLabelText('B/P (mmHg)')).not.toHaveAttribute('type', 'number')
  expect(screen.getByLabelText('Diabetic (mg/dl)')).toHaveAttribute('type', 'number')
  expect(screen.getByLabelText('Remarks').tagName).toBe('TEXTAREA')
  expect(screen.getByLabelText('Treatment Plane').tagName).toBe('TEXTAREA')
  expect(screen.getAllByRole('radio')).toHaveLength(2)
})

it('allows several mobile-teeth and caries selections', () => {
  render(<Harness />)
  fireEvent.click(screen.getByLabelText('1st Degree'))
  fireEvent.click(screen.getByLabelText('3rd Degree'))
  fireEvent.click(screen.getByLabelText('Class II'))
  fireEvent.click(screen.getByLabelText('Class V'))
  fireEvent.click(screen.getByLabelText('RCT Done'))
  expect(latest.mobileTeeth).toEqual(['1st Degree', '3rd Degree'])
  expect(latest.dentalCaries).toEqual(['II', 'V'])
  expect(latest.rctDone).toBe(true)
  fireEvent.click(screen.getByLabelText('1st Degree'))
  expect(latest.mobileTeeth).toEqual(['3rd Degree'])
})
