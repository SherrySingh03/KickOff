import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MatchHeader } from '@/components/MatchHeader'
import type { Fixture } from '@/types'

const upcomingFixture: Fixture = {
  fixtureId: 'metlife:2026-07-19',
  venueId: 'metlife',
  round: 'Final',
  team1: 'Mexico',
  team2: 'South Africa',
  team1IsTbd: false,
  team2IsTbd: false,
  kickoffISO: '2099-07-10T18:00:00.000Z',
  status: 'upcoming',
}

const pastFixture: Fixture = {
  ...upcomingFixture,
  kickoffISO: '2020-01-01T18:00:00.000Z',
  status: 'past',
}

describe('MatchHeader', () => {
  it('renders the venue name and city', () => {
    render(<MatchHeader venueId="bmo-field" languageCode="en" fixture={undefined} onChangeMatch={() => {}} />)
    expect(screen.getByText('BMO Field')).toBeInTheDocument()
    expect(screen.getByText(/Toronto/)).toBeInTheDocument()
  })

  it('renders nothing for an unknown venue', () => {
    const { container } = render(
      <MatchHeader venueId="nonexistent" languageCode="en" fixture={undefined} onChangeMatch={() => {}} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows kickoff and gates times for an upcoming fixture', () => {
    render(
      <MatchHeader venueId="metlife" languageCode="en" fixture={upcomingFixture} onChangeMatch={() => {}} />
    )
    expect(screen.getByText('Kickoff')).toBeInTheDocument()
    expect(screen.getByText('Gates')).toBeInTheDocument()
  })

  it('shows the typical-arrival advisory for an upcoming fixture', () => {
    render(
      <MatchHeader venueId="metlife" languageCode="en" fixture={upcomingFixture} onChangeMatch={() => {}} />
    )
    expect(screen.getByText(/Typically busiest/)).toBeInTheDocument()
  })

  it('does not show kickoff/gates when there is no fixture yet', () => {
    render(<MatchHeader venueId="metlife" languageCode="en" fixture={undefined} onChangeMatch={() => {}} />)
    expect(screen.queryByText('Kickoff')).not.toBeInTheDocument()
  })

  it('shows team names and round for any fixture', () => {
    render(
      <MatchHeader venueId="metlife" languageCode="en" fixture={upcomingFixture} onChangeMatch={() => {}} />
    )
    expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument()
    expect(screen.getByText(/Final/)).toBeInTheDocument()
  })

  it('suppresses the entire time-sensitive band for a past fixture', () => {
    render(<MatchHeader venueId="metlife" languageCode="en" fixture={pastFixture} onChangeMatch={() => {}} />)
    expect(screen.queryByText('Kickoff')).not.toBeInTheDocument()
    expect(screen.queryByText('Gates')).not.toBeInTheDocument()
    expect(screen.queryByText(/Typically busiest/)).not.toBeInTheDocument()
    expect(screen.getByText(/Played/)).toBeInTheDocument()
    expect(screen.getByText('Mexico vs South Africa')).toBeInTheDocument()
  })

  it('fires onChangeMatch when the edit button is tapped', () => {
    const onChangeMatch = vi.fn()
    render(<MatchHeader venueId="metlife" languageCode="en" fixture={undefined} onChangeMatch={onChangeMatch} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))
    expect(onChangeMatch).toHaveBeenCalledTimes(1)
  })
})
