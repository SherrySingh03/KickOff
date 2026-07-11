import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { VisualAnswerBody } from '@/components/VisualAnswerBody'
import type { VisualAssistResult } from '@/lib/assist'

const result: VisualAssistResult = {
  format: 'visual',
  questionInStaffLanguage: 'How do I get there?',
  titleInFanLanguage: 'Getting to MetLife Stadium',
  titleInStaffLanguage: 'Getting to MetLife Stadium (EN)',
  introInFanLanguage: 'Take the rail line, then walk to the gate.',
  introInStaffLanguage: 'Take the rail line, then walk to the gate. (EN)',
  steps: [
    {
      iconType: 'walk',
      labelInFanLanguage: 'Walk to Secaucus Junction',
      labelInStaffLanguage: 'Walk to Secaucus Junction (EN)',
    },
    {
      iconType: 'train',
      labelInFanLanguage: 'NJ Transit Meadowlands Rail Line',
      labelInStaffLanguage: 'NJ Transit Meadowlands Rail Line (EN)',
      metaInFanLanguage: '~10 min',
      metaInStaffLanguage: '~10 min (EN)',
    },
    {
      iconType: 'cancelCircle',
      labelInFanLanguage: 'Backpacks not allowed',
      labelInStaffLanguage: 'Backpacks not allowed (EN)',
      status: 'warn',
    },
  ],
  grounded: true,
}

describe('VisualAnswerBody', () => {
  it('renders the fan-language title, intro, and step labels by default', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Getting to MetLife Stadium')).toBeInTheDocument()
    expect(screen.getByText('Take the rail line, then walk to the gate.')).toBeInTheDocument()
    expect(screen.getByText('Walk to Secaucus Junction')).toBeInTheDocument()
    expect(screen.getByText('~10 min')).toBeInTheDocument()
  })

  it('renders the staff-language content when toggled', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={true} />)
    expect(screen.getByText('Getting to MetLife Stadium (EN)')).toBeInTheDocument()
    expect(screen.getByText('~10 min (EN)')).toBeInTheDocument()
  })

  it('omits the meta line for a step with no meta', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Walk to Secaucus Junction')).toBeInTheDocument()
    expect(screen.queryByText('undefined')).not.toBeInTheDocument()
  })

  it('renders a warn-status step', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Backpacks not allowed')).toBeInTheDocument()
  })
})
