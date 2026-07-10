import { describe, it, expect } from 'vitest'
import { venues } from '@/data/venues'

describe('venues', () => {
  it('has exactly 3 starter venues, one per host country', () => {
    expect(venues).toHaveLength(3)
    const countries = venues.map((v) => v.country).sort()
    expect(countries).toEqual(['Canada', 'Mexico', 'USA'])
  })

  it('every venue cites at least one https source for its real data', () => {
    for (const venue of venues) {
      expect(venue.sources.length).toBeGreaterThan(0)
      for (const source of venue.sources) {
        expect(source).toMatch(/^https:\/\//)
      }
    }
  })

  it('every venue has at least one transit option and one gate', () => {
    for (const venue of venues) {
      expect(venue.transit.length).toBeGreaterThan(0)
      expect(venue.gates.length).toBeGreaterThan(0)
    }
  })

  it('every venue has a positive arrival buffer', () => {
    for (const venue of venues) {
      expect(venue.timingGuidance.arriveMinutesBefore).toBeGreaterThan(0)
    }
  })

  it('has unique venue ids', () => {
    const ids = venues.map((v) => v.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("MetLife's rail option has a structured ride duration matching its sourced note", () => {
    const metlife = venues.find((v) => v.id === 'metlife')!
    const rail = metlife.transit.find((t) => t.mode === 'rail')!
    expect(rail.rideDurationMin).toBe(10)
  })
})
