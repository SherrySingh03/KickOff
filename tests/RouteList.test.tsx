import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RouteList } from '@/components/RouteList'
import { venues } from '@/data/venues'

describe('RouteList', () => {
  it('lists every transit option and gate label as always-visible accessible text', () => {
    const venue = venues.find((v) => v.id === 'azteca')!
    render(<RouteList venue={venue} languageCode="en" />)
    for (const option of venue.transit) {
      expect(screen.getByText(new RegExp(option.label.replace(/[()]/g, '\\$&')))).toBeInTheDocument()
    }
    for (const gate of venue.gates) {
      expect(screen.getByText(new RegExp(gate.label.replace(/[()]/g, '\\$&')))).toBeInTheDocument()
    }
  })

  it('keeps each transit option concise (collapsed) by default and expands to reveal its full note', () => {
    const venue = venues.find((v) => v.id === 'azteca')!
    const option = venue.transit[0]!
    render(<RouteList venue={venue} languageCode="en" />)

    expect(screen.queryByText(option.note)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: new RegExp(option.label.replace(/[()]/g, '\\$&')) }))

    expect(screen.getByText(option.note)).toBeInTheDocument()
  })

  it('keeps each gate concise (collapsed) by default and expands to reveal its full note', () => {
    const venue = venues.find((v) => v.id === 'azteca')!
    const gate = venue.gates[0]!
    render(<RouteList venue={venue} languageCode="en" />)

    expect(screen.queryByText(gate.note)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: new RegExp(gate.label.replace(/[()]/g, '\\$&')) }))

    expect(screen.getByText(gate.note)).toBeInTheDocument()
  })
})
