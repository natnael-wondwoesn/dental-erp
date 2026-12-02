import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it } from 'vitest'

import { GoldenOrthoCardForm } from '@/components/patients/golden-ortho-card-form'
import { emptyGoldenOrthoCard, type GoldenOrthoCard } from '@/lib/golden-ortho-card'

let latest: GoldenOrthoCard = emptyGoldenOrthoCard()
function Harness({ readOnly = false }: { readOnly?: boolean }) {
  const [card, setCard] = useState(emptyGoldenOrthoCard)
  latest = card
  return (
    <GoldenOrthoCardForm
      value={card}
      onChange={setCard}
      readOnly={readOnly}
      dateLabel="2026-12-02"
    />
  )
}

const ticked = () =>
  screen.getAllByRole('checkbox').filter((c) => c.getAttribute('aria-checked') === 'true')

it('shows the card sections in the paper order with nothing ticked and the date filled in', () => {
  render(<Harness />)
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Medical History',
    'Facial Analysis',
    'Extra-oral & Intra-oral Examination',
    'Intra-oral Examination',
    'Occlusal Analysis',
    'Periodontal Status',
    'TMJ Evaluation',
    'Radiographic Examination',
    'Diagnosis',
    'Treatment Plan',
    'Treatment Done / Progress Notes',
    'Next Appointment',
  ])
  expect(ticked()).toHaveLength(0)
  expect(screen.getByTestId('card-date')).toHaveTextContent('2026-12-02')
  expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(100)
})

it('ticks one choice per group and clears it when ticked again', () => {
  render(<Harness />)
  fireEvent.click(screen.getByLabelText('profile: Convex'))
  fireEvent.click(screen.getByLabelText('profile: Concave'))
  expect(latest.profile).toBe('Concave')
  fireEvent.click(screen.getByLabelText('profile: Concave'))
  expect(latest.profile).toBe('')
})

it('ticks several teeth and habits independently', () => {
  render(<Harness />)
  fireEvent.click(screen.getByLabelText('teethPresentUpper: 11'))
  fireEvent.click(screen.getByLabelText('teethPresentLower: 48'))
  fireEvent.click(screen.getByLabelText('habits: Nail biting'))
  expect(latest.teethPresentUpper).toEqual(['11'])
  expect(latest.teethPresentLower).toEqual(['48'])
  expect(latest.habits).toEqual(['Nail biting'])
})

it('is fully disabled when read-only', () => {
  render(<Harness readOnly />)
  expect(screen.getByLabelText('diagnosis')).toBeDisabled()
  expect(screen.getByLabelText('profile: Convex')).toBeDisabled()
})
