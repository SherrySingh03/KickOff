import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AnswerCard } from '@/components/AnswerCard'
import type { AssistResult, VisualAssistResult } from '@/lib/assist'

const proseResult: AssistResult = {
  format: 'prose',
  questionInStaffLanguage: 'How do I get there?',
  answerInFanLanguage: 'Prends le train.',
  answerInStaffLanguage: 'Take the train.',
  grounded: true,
}

const visualResult: VisualAssistResult = {
  format: 'visual',
  questionInStaffLanguage: 'How do I get there?',
  titleInFanLanguage: 'Llegar a Estadio Azteca',
  titleInStaffLanguage: 'Llegar a Estadio Azteca (staff)',
  introInFanLanguage: 'Toma el Tren Ligero.',
  introInStaffLanguage: 'Toma el Tren Ligero. (staff)',
  steps: [
    {
      iconType: 'train',
      labelInFanLanguage: 'Tren Ligero a Estadio Azteca',
      labelInStaffLanguage: 'Tren Ligero a Estadio Azteca (staff)',
    },
  ],
  grounded: true,
}

function ControlledAnswerCard(props: Omit<Parameters<typeof AnswerCard>[0], 'showingStaffLanguage' | 'onToggleStaffLanguage'>) {
  const [showingStaffLanguage, setShowingStaffLanguage] = useState(false)
  return (
    <AnswerCard
      {...props}
      showingStaffLanguage={showingStaffLanguage}
      onToggleStaffLanguage={() => setShowingStaffLanguage((current) => !current)}
    />
  )
}

describe('AnswerCard', () => {
  it('renders the fan-language answer by default', () => {
    render(
      <AnswerCard
        languageCode="fr"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('toggles to the staff-language answer and back', () => {
    render(<ControlledAnswerCard languageCode="fr" result={proseResult} error={false} onRetry={() => {}} />)
    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(screen.getByText('Take the train.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Masquer'))
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('hides the volunteer toggle when the fan language already is the staff language', () => {
    render(
      <AnswerCard
        languageCode="en"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.queryByText(/Show a volunteer/)).not.toBeInTheDocument()
  })

  it('names the actual staff language in the volunteer bar for a Spanish-staffed venue', () => {
    render(
      <AnswerCard
        languageCode="en"
        staffLanguageCode="es"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Show a volunteer · Español')).toBeInTheDocument()
  })

  it('renders a visual-format result as a title, intro, and step list', () => {
    render(
      <AnswerCard
        languageCode="es"
        result={visualResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Llegar a Estadio Azteca')).toBeInTheDocument()
    expect(screen.getByText('Toma el Tren Ligero.')).toBeInTheDocument()
    expect(screen.getByText('Tren Ligero a Estadio Azteca')).toBeInTheDocument()
  })

  it('renders the fail-closed error state and fires onRetry', () => {
    const onRetry = vi.fn()
    render(
      <AnswerCard
        languageCode="en"
        result={null}
        error={true}
        onRetry={onRetry}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText("Couldn't get an answer. Please try again.")).toBeInTheDocument()
    fireEvent.click(screen.getByText('Try again'))
    expect(onRetry).toHaveBeenCalled()
  })

  it('renders nothing when there is no result and no error', () => {
    const { container } = render(
      <AnswerCard
        languageCode="en"
        result={null}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
