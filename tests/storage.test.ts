import { describe, it, expect, beforeEach, vi } from 'vitest'
import { savePrefs, getPrefs, clearPrefs } from '@/lib/storage'

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('round-trips fan preferences through localStorage', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'es', fixtureId: 'metlife:2026-07-19' })
    expect(getPrefs()).toEqual({ venueId: 'metlife', languageCode: 'es', fixtureId: 'metlife:2026-07-19' })
  })

  it('returns null when nothing has been saved', () => {
    expect(getPrefs()).toBeNull()
  })

  it('clears saved preferences', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'es', fixtureId: 'metlife:2026-07-19' })
    clearPrefs()
    expect(getPrefs()).toBeNull()
  })

  it('falls back to in-memory storage when localStorage throws', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    savePrefs({ venueId: 'azteca', languageCode: 'fr', fixtureId: 'azteca:2026-06-11' })
    setSpy.mockRestore()

    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled')
    })
    expect(getPrefs()).toEqual({ venueId: 'azteca', languageCode: 'fr', fixtureId: 'azteca:2026-06-11' })
    getSpy.mockRestore()
  })
})
