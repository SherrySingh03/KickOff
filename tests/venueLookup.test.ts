import { describe, it, expect } from 'vitest'
import { getVenue, getStaffLanguageForVenue } from '@/lib/venueLookup'

describe('venueLookup', () => {
  it('resolves a known venue by id', () => {
    expect(getVenue('metlife')?.name).toBe('MetLife Stadium')
  })

  it('returns undefined for an unknown venue id', () => {
    expect(getVenue('nonexistent')).toBeUndefined()
  })

  it('derives the staff language from the venue country', () => {
    expect(getStaffLanguageForVenue('metlife')).toBe('en')
    expect(getStaffLanguageForVenue('azteca')).toBe('es')
    expect(getStaffLanguageForVenue('bmo-field')).toBe('en')
  })

  it('falls back to English for an unknown venue', () => {
    expect(getStaffLanguageForVenue('nonexistent')).toBe('en')
  })
})
