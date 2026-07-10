import { describe, it, expect } from 'vitest'
import { getVenue, getTransit, getPolicies, getGates, getAmenities, getStaffLanguageForVenue } from '@/lib/venueLookup'

describe('venueLookup', () => {
  it('resolves a known venue by id', () => {
    expect(getVenue('metlife')?.name).toBe('MetLife Stadium')
  })

  it('returns undefined for an unknown venue id', () => {
    expect(getVenue('nonexistent')).toBeUndefined()
  })

  it('returns transit options for a known venue', () => {
    expect(getTransit('metlife').length).toBeGreaterThan(0)
  })

  it('returns an empty array of transit options for an unknown venue', () => {
    expect(getTransit('nonexistent')).toEqual([])
  })

  it('returns prohibited items and permitted notes for a known venue', () => {
    const policies = getPolicies('azteca')
    expect(policies.prohibitedItems).toContain('Fireworks')
    expect(Array.isArray(policies.permittedNotes)).toBe(true)
  })

  it('returns gates for a known venue', () => {
    expect(getGates('bmo-field').length).toBeGreaterThan(0)
  })

  it('returns amenities for a known venue', () => {
    expect(getAmenities('azteca').some((a) => a.type === 'firstaid')).toBe(true)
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
