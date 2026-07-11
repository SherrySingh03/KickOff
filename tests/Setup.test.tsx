import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Setup } from '@/components/Setup'
import type { Fixture } from '@/types'

const fixtures: Fixture[] = [
  {
    fixtureId: 'metlife:2026-07-19',
    venueId: 'metlife',
    round: 'Final',
    team1: 'W101',
    team2: 'W102',
    team1IsTbd: true,
    team2IsTbd: true,
    kickoffISO: '2026-07-19T15:00:00-04:00',
    status: 'upcoming',
  },
  {
    fixtureId: 'azteca:2026-06-11',
    venueId: 'azteca',
    round: 'Matchday 1',
    team1: 'Mexico',
    team2: 'South Africa',
    team1IsTbd: false,
    team2IsTbd: false,
    kickoffISO: '2026-06-11T13:00:00-06:00',
    status: 'past',
  },
]

describe('Setup', () => {
  beforeEach(() => {
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
    sessionStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => fixtures,
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows fixtures grouped into upcoming and past sections once loaded', async () => {
    render(<Setup onComplete={() => {}} />)
    await waitFor(() => expect(screen.getByText('Upcoming')).toBeInTheDocument())
    expect(screen.getByText('Past')).toBeInTheDocument()
    expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument()
  })

  it('renders TBD teams as the translated placeholder, never the raw code', async () => {
    render(<Setup onComplete={() => {}} />)
    await waitFor(() => expect(screen.getByText('TBD vs TBD')).toBeInTheDocument())
    expect(screen.queryByText(/W101/)).not.toBeInTheDocument()
    expect(screen.queryByText(/W102/)).not.toBeInTheDocument()
  })

  it('disables Continue until a fixture is selected', async () => {
    render(<Setup onComplete={() => {}} />)
    await waitFor(() => expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()

    fireEvent.click(screen.getByText('Mexico vs South Africa'))
    expect(screen.getByRole('button', { name: 'Continue' })).not.toBeDisabled()
  })

  it('saves venueId derived from the selected fixture, plus fixtureId and languageCode', async () => {
    const onComplete = vi.fn()
    render(<Setup onComplete={onComplete} />)
    await waitFor(() => expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Mexico vs South Africa'))
    fireEvent.click(screen.getByText('Français'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(onComplete).toHaveBeenCalledWith({
      venueId: 'azteca',
      languageCode: 'fr',
      fixtureId: 'azteca:2026-06-11',
    })
  })

  it('applies RTL immediately for a first-time fan, without waiting for a reload', async () => {
    render(<Setup onComplete={() => {}} />)
    await waitFor(() => expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Mexico vs South Africa'))
    fireEvent.click(screen.getByText('العربية'))
    fireEvent.click(screen.getByRole('button', { name: 'متابعة' }))

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('pre-fills language and pre-selects the matching fixture from initialPrefs', async () => {
    render(
      <Setup
        onComplete={() => {}}
        initialPrefs={{ venueId: 'azteca', languageCode: 'fr', fixtureId: 'azteca:2026-06-11' }}
      />
    )
    await waitFor(() => expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument())
    expect(screen.getByRole('radio', { name: /Mexico vs South Africa/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Français' })).toHaveAttribute('aria-checked', 'true')
  })
})
