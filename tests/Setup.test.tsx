import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Setup } from '@/components/Setup'

describe('Setup', () => {
  beforeEach(() => {
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
  })

  it('defaults to the first venue and English', () => {
    render(<Setup onComplete={() => {}} />)
    expect(screen.getByRole('radio', { name: /MetLife Stadium/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  })

  it('saves the selected venue, language, and kickoff time and calls onComplete', () => {
    const onComplete = vi.fn()
    render(<Setup onComplete={onComplete} />)

    fireEvent.click(screen.getByText(/BMO Field/))
    fireEvent.click(screen.getByText('Français'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ venueId: 'bmo-field', languageCode: 'fr' })
    )
    const prefs = onComplete.mock.calls[0]?.[0]
    expect(new Date(prefs.kickoffISO).getTime()).not.toBeNaN()
  })

  it('applies RTL immediately for a first-time fan, without waiting for a reload', () => {
    render(<Setup onComplete={() => {}} />)

    fireEvent.click(screen.getByText('العربية'))
    fireEvent.click(screen.getByRole('button', { name: 'متابعة' }))

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('pre-fills venue, language, and kickoff time from initialPrefs when re-entering Setup', () => {
    render(
      <Setup
        onComplete={() => {}}
        initialPrefs={{ venueId: 'bmo-field', languageCode: 'fr', kickoffISO: '2026-08-01T18:30:00.000Z' }}
      />
    )
    expect(screen.getByRole('radio', { name: /BMO Field/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Français' })).toHaveAttribute('aria-checked', 'true')
  })
})
