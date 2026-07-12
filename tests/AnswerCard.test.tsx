import { describe, it, expect, vi } from 'vitest'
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

describe('AnswerCard', () => {
  it('always renders the fan-language answer, never the staff-language answer inline', () => {
    render(
      <AnswerCard
        languageCode="fr"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        onOpenVolunteerMode={() => {}}
      />
    )
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
    expect(screen.queryByText('Take the train.')).not.toBeInTheDocument()
  })

  it('fires onOpenVolunteerMode when the dark bar is tapped', () => {
    const onOpenVolunteerMode = vi.fn()
    render(
      <AnswerCard
        languageCode="fr"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        onOpenVolunteerMode={onOpenVolunteerMode}
      />
    )
    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(onOpenVolunteerMode).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('hides the volunteer bar when the fan language already is the staff language', () => {
    render(
      <AnswerCard
        languageCode="en"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        onOpenVolunteerMode={() => {}}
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
        onOpenVolunteerMode={() => {}}
      />
    )
    expect(screen.getByText('Show a volunteer · Español')).toBeInTheDocument()
  })

  it('renders a visual-format result as a title, intro, and step list, in the fan language', () => {
    render(
      <AnswerCard
        languageCode="es"
        result={visualResult}
        error={false}
        onRetry={() => {}}
        onOpenVolunteerMode={() => {}}
      />
    )
    expect(screen.getByText('Llegar a Estadio Azteca')).toBeInTheDocument()
    expect(screen.getByText('Toma el Tren Ligero.')).toBeInTheDocument()
    expect(screen.getByText('Tren Ligero a Estadio Azteca')).toBeInTheDocument()
    expect(screen.queryByText('Llegar a Estadio Azteca (staff)')).not.toBeInTheDocument()
  })

  it('renders the fail-closed error state and fires onRetry', () => {
    const onRetry = vi.fn()
    render(
      <AnswerCard
        languageCode="en"
        result={null}
        error={true}
        onRetry={onRetry}
        onOpenVolunteerMode={() => {}}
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
        onOpenVolunteerMode={() => {}}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
