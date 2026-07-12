import { describe, it, expect } from 'vitest'
import { computeLeaveBy, getPostMatchNote, computeMatchCountdown, computeTypicalArrivalAdvice } from '@/lib/timing'

describe('timing', () => {
  it('computes a leave-by time before kickoff using the venue arrival buffer', () => {
    const result = computeLeaveBy('2026-07-10T18:00:00.000Z', 'metlife')
    expect(result).toBeDefined()
    expect(result?.arriveMinutesBefore).toBe(120)
    expect(new Date(result!.leaveByISO).getTime()).toBe(
      new Date('2026-07-10T18:00:00.000Z').getTime() - 120 * 60_000
    )
  })

  it('returns undefined when kickoff time is not set', () => {
    expect(computeLeaveBy(undefined, 'metlife')).toBeUndefined()
  })

  it('returns undefined for an unknown venue', () => {
    expect(computeLeaveBy('2026-07-10T18:00:00.000Z', 'nonexistent')).toBeUndefined()
  })

  it('returns undefined for an invalid kickoff string', () => {
    expect(computeLeaveBy('not-a-date', 'metlife')).toBeUndefined()
  })

  it('returns the post-match note for a known venue', () => {
    expect(getPostMatchNote('azteca')).toMatch(/Tren Ligero|Mexico City/)
  })

  it('returns undefined post-match note for an unknown venue', () => {
    expect(getPostMatchNote('nonexistent')).toBeUndefined()
  })

  it('computes hours/minutes remaining until kickoff', () => {
    const now = new Date('2026-07-10T15:30:00.000Z')
    const result = computeMatchCountdown('2026-07-10T18:00:00.000Z', now)
    expect(result).toEqual({ hours: 2, minutes: 30 })
  })

  it('returns undefined countdown once kickoff has passed', () => {
    const now = new Date('2026-07-10T19:00:00.000Z')
    expect(computeMatchCountdown('2026-07-10T18:00:00.000Z', now)).toBeUndefined()
  })

  it('returns undefined countdown when kickoff time is not set', () => {
    expect(computeMatchCountdown(undefined)).toBeUndefined()
  })

  it('computes the typical-arrival advice time from the venue heaviest-window start', () => {
    const result = computeTypicalArrivalAdvice('2026-07-10T18:00:00.000Z', 'metlife')
    expect(result).toBeDefined()
    expect(result?.heaviestStartMinutesBefore).toBe(60)
    expect(result?.heaviestEndMinutesBefore).toBe(45)
    expect(new Date(result!.arriveBeforeISO).getTime()).toBe(
      new Date('2026-07-10T18:00:00.000Z').getTime() - 60 * 60_000
    )
  })

  it('returns undefined typical-arrival advice when kickoff time is not set', () => {
    expect(computeTypicalArrivalAdvice(undefined, 'metlife')).toBeUndefined()
  })
})
