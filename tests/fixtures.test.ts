import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getFixtures, getFixtureById } from '@/lib/fixtures'
import type { Fixture } from '@/types'

const sampleFixture: Fixture = {
  fixtureId: 'metlife:2026-07-19',
  venueId: 'metlife',
  round: 'Final',
  team1: 'W101',
  team2: 'W102',
  team1IsTbd: true,
  team2IsTbd: true,
  kickoffISO: '2026-07-19T15:00:00-04:00',
  status: 'upcoming',
}

describe('getFixtures caching', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [sampleFixture],
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('fetches from the network on the first call', async () => {
    const result = await getFixtures()
    expect(result).toEqual([sampleFixture])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('serves the cached result on a second call within the TTL', async () => {
    await getFixtures()
    await getFixtures()
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('returns an empty array on a network failure without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))
    const result = await getFixtures()
    expect(result).toEqual([])
  })

  it('filters out malformed entries rather than returning them', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [sampleFixture, { fixtureId: 'bad' }],
      })
    )
    const result = await getFixtures()
    expect(result).toEqual([sampleFixture])
  })
})

describe('getFixtureById', () => {
  it('finds a fixture by id', () => {
    expect(getFixtureById([sampleFixture], 'metlife:2026-07-19')).toEqual(sampleFixture)
  })

  it('returns undefined when no fixture matches', () => {
    expect(getFixtureById([sampleFixture], 'azteca:2026-06-11')).toBeUndefined()
  })
})
