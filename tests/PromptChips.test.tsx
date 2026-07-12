import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PromptChips } from '@/components/PromptChips'

describe('PromptChips', () => {
  it('renders the four anticipated questions for the active language', () => {
    render(<PromptChips languageCode="es" onSelect={() => {}} />)
    expect(screen.getByText('¿Cómo llego?')).toBeInTheDocument()
  })

  it('fires onSelect with the chip text when tapped', () => {
    const onSelect = vi.fn()
    render(<PromptChips languageCode="en" onSelect={onSelect} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    expect(onSelect).toHaveBeenCalledWith('How do I get there?')
  })
})
