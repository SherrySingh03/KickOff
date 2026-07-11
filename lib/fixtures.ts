import type { Fixture } from '@/types'

const CACHE_KEY = 'kickoff:fixtures'
const CACHE_TTL_MS = 15 * 60 * 1000

interface CachedFixtures {
  fixtures: Fixture[]
  cachedAt: number
}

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

function readCache(): Fixture[] | undefined {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as Partial<CachedFixtures>
    if (typeof parsed.cachedAt !== 'number' || !Array.isArray(parsed.fixtures)) return undefined
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) return undefined
    if (!parsed.fixtures.every(isValidFixture)) return undefined
    return parsed.fixtures
  } catch {
    return undefined
  }
}

function writeCache(fixtures: Fixture[]): void {
  try {
    const entry: CachedFixtures = { fixtures, cachedAt: Date.now() }
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry))
  } catch {
    // sessionStorage unavailable or full — caching is a best-effort optimization, not required for correctness
  }
}

export async function getFixtures(): Promise<Fixture[]> {
  const cached = readCache()
  if (cached) return cached

  try {
    const response = await fetch('/api/fixtures')
    if (!response.ok) return []
    const json: unknown = await response.json()
    if (!Array.isArray(json)) return []
    const fixtures = json.filter(isValidFixture)
    writeCache(fixtures)
    return fixtures
  } catch {
    return []
  }
}

export function getFixtureById(fixtures: Fixture[], fixtureId: string): Fixture | undefined {
  return fixtures.find((f) => f.fixtureId === fixtureId)
}
