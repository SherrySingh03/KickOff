import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MatchHeader } from '@/components/MatchHeader'

describe('MatchHeader', () => {
  it('renders the venue name and city', () => {
    render(<MatchHeader venueId="bmo-field" languageCode="en" onChangeMatch={() => {}} />)
    expect(screen.getByText('BMO Field')).toBeInTheDocument()
    expect(screen.getByText(/Toronto/)).toBeInTheDocument()
  })

  it('renders nothing for an unknown venue', () => {
    const { container } = render(
      <MatchHeader venueId="nonexistent" languageCode="en" onChangeMatch={() => {}} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows kickoff and gates times when a kickoff time is provided', () => {
    render(
      <MatchHeader
        venueId="metlife"
        languageCode="en"
        kickoffISO="2026-07-10T18:00:00.000Z"
        onChangeMatch={() => {}}
      />
    )
    expect(screen.getByText('Kickoff')).toBeInTheDocument()
    expect(screen.getByText('Gates')).toBeInTheDocument()
  })

  it('shows the typical-arrival advisory when a kickoff time is provided', () => {
    render(
      <MatchHeader
        venueId="metlife"
        languageCode="en"
        kickoffISO="2026-07-10T18:00:00.000Z"
        onChangeMatch={() => {}}
      />
    )
    expect(screen.getByText(/Typically busiest/)).toBeInTheDocument()
  })

  it('does not show kickoff/gates when no kickoff time is provided', () => {
    render(<MatchHeader venueId="metlife" languageCode="en" onChangeMatch={() => {}} />)
    expect(screen.queryByText('Kickoff')).not.toBeInTheDocument()
  })

  it('fires onChangeMatch when the edit button is tapped', () => {
    const onChangeMatch = vi.fn()
    render(<MatchHeader venueId="metlife" languageCode="en" onChangeMatch={onChangeMatch} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))
    expect(onChangeMatch).toHaveBeenCalledTimes(1)
  })
})
