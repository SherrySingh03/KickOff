import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { VolunteerModeScreen } from '@/components/VolunteerModeScreen'
import type { AssistResult, VisualAssistResult } from '@/lib/assist'

const proseResult: AssistResult = {
  format: 'prose',
  questionInStaffLanguage: '¿Cómo llego al estadio desde aquí?',
  answerInFanLanguage: 'Take the NJ Transit rail line, then a short walk to Gate C.',
  answerInStaffLanguage: 'Toma la línea de tren NJ Transit, luego una breve caminata hasta la Puerta C.',
  grounded: true,
}

const visualResult: VisualAssistResult = {
  format: 'visual',
  questionInStaffLanguage: '¿Cómo llego al estadio desde aquí?',
  titleInFanLanguage: 'Getting to MetLife Stadium',
  titleInStaffLanguage: 'Llegar a MetLife Stadium',
  introInFanLanguage: 'Take the rail line.',
  introInStaffLanguage: 'Toma la línea de tren.',
  steps: [
    {
      iconType: 'train',
      labelInFanLanguage: 'Ride the rail line',
      labelInStaffLanguage: 'Toma la línea de tren',
      metaInFanLanguage: '~10 min',
      metaInStaffLanguage: '~10 min',
    },
  ],
  grounded: true,
}

const notGroundedResult: AssistResult = {
  format: 'prose',
  questionInStaffLanguage: '¿Hay un cajero automático cerca?',
  answerInFanLanguage: "I don't have that on file — please check with venue staff.",
  answerInStaffLanguage: 'No tengo esa información — por favor consulta con el personal del recinto.',
  grounded: false,
}

let speakMock: ReturnType<typeof vi.fn>

describe('VolunteerModeScreen', () => {
  beforeEach(() => {
    speakMock = vi.fn()
    vi.stubGlobal('speechSynthesis', { speak: speakMock, cancel: vi.fn() })
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      vi.fn().mockImplementation((text: string) => ({ text, lang: '' }))
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the question and answer entirely in the staff language', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={proseResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('¿Cómo llego al estadio desde aquí?')).toBeInTheDocument()
    expect(
      screen.getByText('Toma la línea de tren NJ Transit, luego una breve caminata hasta la Puerta C.')
    ).toBeInTheDocument()
    expect(screen.queryByText(proseResult.answerInFanLanguage)).not.toBeInTheDocument()
  })

  it('renders the banner and chrome text in the staff language', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={proseResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('Por favor, ayuda a este aficionado')).toBeInTheDocument()
    expect(screen.getByText('La pregunta')).toBeInTheDocument()
    expect(screen.getByText('La respuesta')).toBeInTheDocument()
  })

  it('renders the exit button and footer caption in the fan language', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={proseResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByRole('button', { name: 'Return to English' })).toBeInTheDocument()
  })

  it('calls onClose when the exit button is tapped', () => {
    const onClose = vi.fn()
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={proseResult}
        onClose={onClose}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Return to English' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('reads the staff-language question aloud when the speaker button is tapped', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={proseResult}
        onClose={() => {}}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Read the question aloud' }))
    expect(speakMock).toHaveBeenCalledTimes(1)
    const utterance = speakMock.mock.calls[0]![0]
    expect(utterance.text).toBe('¿Cómo llego al estadio desde aquí?')
    expect(utterance.lang).toBe('es')
  })

  it('renders a visual-format result with steps in the staff language', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={visualResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('Llegar a MetLife Stadium')).toBeInTheDocument()
    expect(screen.getByText('Toma la línea de tren')).toBeInTheDocument()
    expect(screen.queryByText('Ride the rail line')).not.toBeInTheDocument()
  })

  it('shows a leave-by chip and source note when kickoff time is known', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        kickoffISO="2099-07-19T19:00:00.000Z"
        result={proseResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByText(/Sal antes de las/)).toBeInTheDocument()
    expect(screen.getByText(/MetLife Stadium/)).toBeInTheDocument()
  })

  it('shows a not-grounded indicator for a not-grounded result', () => {
    render(
      <VolunteerModeScreen
        fanLanguageCode="en"
        staffLanguageCode="es"
        venueId="metlife"
        result={notGroundedResult}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('No confirmado — consulta al personal')).toBeInTheDocument()
  })
})
