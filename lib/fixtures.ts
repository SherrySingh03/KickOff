import type { Fixture } from '@/types'
import { createSessionCache } from './sessionCache'

const CACHE_KEY = 'kickoff:fixtures'
const cache = createSessionCache<Fixture[]>(15 * 60 * 1000)

function isValidFixture(value: unknown): value is Fixture {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.fixtureId === 'string' &&
    typeof candidate.venueId === 'string' &&
    typeof candidate.round === 'string' &&
    typeof candidate.team1 === 'string' &&
    typeof candidate.team2 === 'string' &&
    typeof candidate.team1IsTbd === 'boolean' &&
    typeof candidate.team2IsTbd === 'boolean' &&
    typeof candidate.kickoffISO === 'string' &&
    (candidate.status === 'upcoming' || candidate.status === 'past')
  )
}

function isValidFixtureList(value: unknown): value is Fixture[] {
  return Array.isArray(value) && value.every(isValidFixture)
}

export async function getFixtures(): Promise<Fixture[]> {
  const cached = cache.read(CACHE_KEY, isValidFixtureList)
  if (cached) return cached

  try {
    const response = await fetch('/api/fixtures')
    if (!response.ok) return []
    const json: unknown = await response.json()
    if (!Array.isArray(json)) return []
    const fixtures = json.filter(isValidFixture)
    cache.write(CACHE_KEY, fixtures)
    return fixtures
  } catch {
    return []
  }
}

export function getFixtureById(fixtures: Fixture[], fixtureId: string): Fixture | undefined {
  return fixtures.find((f) => f.fixtureId === fixtureId)
}
