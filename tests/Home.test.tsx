import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Home } from '@/components/Home'
import type { FanPrefs } from '@/types'

const prefs: FanPrefs = { venueId: 'metlife', languageCode: 'en', fixtureId: 'metlife:2026-07-19' }

describe('Home', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    sessionStorage.clear()
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        format: 'prose',
        questionInStaffLanguage: 'How do I get there?',
        answerInFanLanguage: 'Take the train.',
        answerInStaffLanguage: 'Take the train.',
        grounded: true,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the normal Home view by default', () => {
    render(<Home prefs={prefs} onChangeMatch={() => {}} />)
    expect(screen.getByText('How do I get there?')).toBeInTheDocument()
  })

  it('navigates to the answer screen when a prompt chip is tapped, and back returns to Home', async () => {
    render(<Home prefs={prefs} onChangeMatch={() => {}} />)

    fireEvent.click(screen.getByText('How do I get there?'))

    expect(screen.queryByRole('heading', { name: 'MetLife Stadium' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())
    expect(screen.getAllByText('How do I get there?').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('How do I get there?')).toBeInTheDocument()
    expect(screen.queryByText('Take the train.')).not.toBeInTheDocument()
  })

  it('offers the other three common questions as follow-ups on the answer screen', async () => {
    render(<Home prefs={prefs} onChangeMatch={() => {}} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    expect(screen.getByText('What can I bring in?')).toBeInTheDocument()
    expect(screen.getByText('When should I leave?')).toBeInTheDocument()
    expect(screen.getByText('Getting back after the match')).toBeInTheDocument()
  })

  it('opens the full-screen volunteer mode with the answer in the staff language when the dark bar is tapped', async () => {
    const frPrefs: FanPrefs = { venueId: 'metlife', languageCode: 'fr', fixtureId: 'metlife:2026-07-19' }
    render(<Home prefs={frPrefs} onChangeMatch={() => {}} />)

    fireEvent.click(screen.getByText("Comment s'y rendre ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))

    expect(screen.getByText('Please help this fan')).toBeInTheDocument()
    expect(screen.getByText('How do I get there?')).toBeInTheDocument()
    expect(screen.getAllByText('Take the train.').length).toBeGreaterThan(0)
  })

  it('closes volunteer mode via its exit button, back to the normal answer screen', async () => {
    const frPrefs: FanPrefs = { venueId: 'metlife', languageCode: 'fr', fixtureId: 'metlife:2026-07-19' }
    render(<Home prefs={frPrefs} onChangeMatch={() => {}} />)

    fireEvent.click(screen.getByText("Comment s'y rendre ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(screen.getByText('Please help this fan')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retour au Français' }))
    expect(screen.queryByText('Please help this fan')).not.toBeInTheDocument()
  })

  it('closes volunteer mode when a new question is asked', async () => {
    const frPrefs: FanPrefs = { venueId: 'metlife', languageCode: 'fr', fixtureId: 'metlife:2026-07-19' }
    render(<Home prefs={frPrefs} onChangeMatch={() => {}} />)

    fireEvent.click(screen.getByText("Comment s'y rendre ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(screen.getByText('Please help this fan')).toBeInTheDocument()

    fireEvent.click(screen.getByText("Qu'est-ce que je peux apporter ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    expect(screen.queryByText('Please help this fan')).not.toBeInTheDocument()
  })

  it('fires onChangeMatch when the MatchHeader edit button is tapped', () => {
    const onChangeMatch = vi.fn()
    render(<Home prefs={prefs} onChangeMatch={onChangeMatch} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))
    expect(onChangeMatch).toHaveBeenCalledTimes(1)
  })

  it('sends the matching questionKey for a known common question', async () => {
    const bmoPrefs: FanPrefs = { venueId: 'bmo-field', languageCode: 'en', fixtureId: 'bmo-field:2026-06-22' }
    render(<Home prefs={bmoPrefs} onChangeMatch={() => {}} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    const assistCall = fetchMock.mock.calls.find(
      (call): call is [string, RequestInit] => typeof call[0] === 'string' && call[0].includes('/api/assist')
    )
    const sentBody = JSON.parse(assistCall![1].body as string)
    expect(sentBody.questionKey).toBe('transit')
  })

  it('sends no questionKey for a free-typed question that matches none of the 4 known ones', async () => {
    const bmoPrefs: FanPrefs = { venueId: 'bmo-field', languageCode: 'en', fixtureId: 'bmo-field:2026-06-22' }
    render(<Home prefs={bmoPrefs} onChangeMatch={() => {}} />)
    const input = screen.getByPlaceholderText('Ask anything about today...')
    fireEvent.change(input, { target: { value: 'Is there a cash machine nearby?' } })
    fireEvent.click(screen.getByText('Send'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    const assistCall = fetchMock.mock.calls.find(
      (call): call is [string, RequestInit] => typeof call[0] === 'string' && call[0].includes('/api/assist')
    )
    const sentBody = JSON.parse(assistCall![1].body as string)
    expect(sentBody.questionKey).toBeUndefined()
  })
})
