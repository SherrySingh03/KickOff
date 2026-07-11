import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import Page from '@/app/page'
import { savePrefs } from '@/lib/storage'
import type { Fixture } from '@/types'

const bmoFixture: Fixture = {
  fixtureId: 'bmo-field:2026-06-22',
  venueId: 'bmo-field',
  round: 'Matchday 2',
  team1: 'Canada',
  team2: 'Bosnia & Herzegovina',
  team1IsTbd: false,
  team2IsTbd: false,
  kickoffISO: '2020-01-01T18:00:00.000Z',
  status: 'past',
}

describe('Page', () => {
  beforeEach(() => {
    window.localStorage.clear()
    sessionStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [bmoFixture],
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders Setup when no preferences are saved', async () => {
    render(<Page />)
    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
  })

  it('renders Home when preferences are already saved', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en', fixtureId: 'bmo-field:2026-06-22' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })

  it('returns to Setup pre-filled when the change-match button is tapped, and back to Home on completion', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en', fixtureId: 'bmo-field:2026-06-22' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))

    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
    expect(screen.getByRole('radio', { name: /Canada vs Bosnia/ })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })
})
