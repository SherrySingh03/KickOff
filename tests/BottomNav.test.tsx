import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BottomNav } from '@/components/BottomNav'

describe('BottomNav', () => {
  it('renders Home and Venue tabs only', () => {
    render(<BottomNav venueId="metlife" languageCode="en" />)
    expect(screen.getByText('Home')).toBeInTheDocument()
    expect(screen.getByText('Venue')).toBeInTheDocument()
    expect(screen.queryByText('Ticket')).not.toBeInTheDocument()
    expect(screen.queryByText('Help')).not.toBeInTheDocument()
  })

  it('links the Venue tab to the given venue id', () => {
    render(<BottomNav venueId="bmo-field" languageCode="en" />)
    expect(screen.getByText('Venue').closest('a')).toHaveAttribute('href', '/venue/bmo-field')
  })
})
