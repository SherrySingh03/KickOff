import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ChatInput } from '@/components/ChatInput'

describe('ChatInput', () => {
  it('submits the trimmed question and clears the field', () => {
    const onSubmit = vi.fn()
    render(<ChatInput languageCode="en" onSubmit={onSubmit} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '  How do I get there?  ' } })
    fireEvent.click(screen.getByText('Send'))
    expect(onSubmit).toHaveBeenCalledWith('How do I get there?')
    expect(input).toHaveValue('')
  })

  it('does not submit an empty or whitespace-only question', () => {
    const onSubmit = vi.fn()
    render(<ChatInput languageCode="en" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByText('Send'))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
