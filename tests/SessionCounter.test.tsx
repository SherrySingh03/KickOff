import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SessionCounter } from '@/components/SessionCounter'

describe('SessionCounter', () => {
  it('renders the honest count with no inferred impact language', () => {
    render(<SessionCounter languageCode="en" count={3} />)
    expect(screen.getByText('3 questions answered this session')).toBeInTheDocument()
  })

  it('renders nothing before any question has been answered', () => {
    const { container } = render(<SessionCounter languageCode="en" count={0} />)
    expect(container).toBeEmptyDOMElement()
  })
})
