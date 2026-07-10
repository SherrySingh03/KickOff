import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import Page from '@/app/page'
import { savePrefs } from '@/lib/storage'

describe('Page', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders Setup when no preferences are saved', async () => {
    render(<Page />)
    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
  })

  it('renders Home when preferences are already saved', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })

  it('returns to Setup pre-filled when the change-match button is tapped, and back to Home on completion', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))

    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
    expect(screen.getByRole('radio', { name: /BMO Field/ })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })
})
