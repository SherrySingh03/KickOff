import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LanguagePicker } from '@/components/LanguagePicker'

describe('LanguagePicker', () => {
  it('renders a button for every supported language', () => {
    render(<LanguagePicker value="en" onChange={() => {}} />)
    expect(screen.getByText('العربية')).toBeInTheDocument()
    expect(screen.getByText('日本語')).toBeInTheDocument()
  })

  it('marks the active language as checked', () => {
    render(<LanguagePicker value="fr" onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'Français' })).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onChange with the selected language code', () => {
    const onChange = vi.fn()
    render(<LanguagePicker value="en" onChange={onChange} />)
    fireEvent.click(screen.getByText('한국어'))
    expect(onChange).toHaveBeenCalledWith('ko')
  })

  it('renders every option as a real button with type="button"', () => {
    render(<LanguagePicker value="en" onChange={() => {}} />)
    for (const button of screen.getAllByRole('radio')) {
      expect(button.tagName).toBe('BUTTON')
      expect(button).toHaveAttribute('type', 'button')
    }
  })
})
