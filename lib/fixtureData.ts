import type { Fixture } from '@/types'

export interface RawStadium {
  name: string
  city: string
  country: string
  timezone: string
  capacity: number
}

export interface RawMatch {
  round: string
  num?: number
  date: string // "YYYY-MM-DD"
  time: string // "HH:MM UTC±N"
  team1: string
  team2: string
  group?: string
  ground: string // host city, NOT a stadium name
}

// Our venues' real names — deliberately NOT whatever alias the tournament data
// might use for a stadium (sponsor-driven renames are common in FIFA events).
// If the dataset ever stops carrying an exact match for one of these, this
// throws instead of silently returning no fixtures for that venue.
const VENUE_ID_BY_STADIUM_NAME: Record<string, string> = {
  'MetLife Stadium': 'metlife',
  'Estadio Azteca': 'azteca',
  'BMO Field': 'bmo-field',
  'AT&T Stadium': 'att-stadium',
  'Mercedes-Benz Stadium': 'mercedes-benz-stadium',
  'Hard Rock Stadium': 'hard-rock-stadium',
}

/**
 * Resolves each of our supported venues' real stadium name to the exact
 * host-city string the match data uses in its "ground" field, by
 * cross-referencing worldcup.stadiums.json's own city field for that stadium
 * — never hand-typed, so both sides of the lookup come from the same source
 * and can't drift apart. Throws if a stadium name isn't found, is duplicated,
 * or two of our venues' cities collide (defensive — not expected, but must
 * fail loud, not silent).
 */
export function resolveGroundToVenueId(stadiums: RawStadium[]): Map<string, string> {
  const groundToVenueId = new Map<string, string>()

  for (const [stadiumName, venueId] of Object.entries(VENUE_ID_BY_STADIUM_NAME)) {
    const matches = stadiums.filter((s) => s.name === stadiumName)
    if (matches.length === 0) {
      throw new Error(`Fixture resolution failed: no stadium named "${stadiumName}" in worldcup.stadiums.json`)
    }
    if (matches.length > 1) {
      throw new Error(`Fixture resolution failed: "${stadiumName}" matched ${matches.length} stadium entries`)
    }

    const city = matches[0]!.city
    const existingVenueId = groundToVenueId.get(city)
    if (existingVenueId && existingVenueId !== venueId) {
      throw new Error(
        `Fixture resolution failed: host city "${city}" resolves to both "${existingVenueId}" and "${venueId}"`
      )
    }
    groundToVenueId.set(city, venueId)
  }

  return groundToVenueId
}

const TBD_PATTERN = /^[WL]\d+$/ // e.g. "W101" (winner of match 101), "L73" (loser of match 73)

export function isTbdTeam(team: string): boolean {
  return TBD_PATTERN.test(team)
}

/** Extracts the referenced match number from a TBD code like "W101" -> 101. Throws if not a TBD code. */
export function tbdMatchNumber(team: string): number {
  const match = team.match(/^[WL](\d+)$/)
  if (!match) throw new Error(`"${team}" is not a TBD placeholder code`)
  return Number(match[1])
}

/** Parses "HH:MM UTC±N" + "YYYY-MM-DD" into a real ISO 8601 instant with explicit offset. */
export function parseKickoffISO(date: string, time: string): string {
  const match = time.match(/^(\d{2}):(\d{2}) UTC([+-]\d+)$/)
  if (!match) throw new Error(`Unrecognized fixture time format: "${time}"`)
  const [, hh, mm, offset] = match as unknown as [string, string, string, string]
  const offsetNum = Number(offset)
  const sign = offsetNum >= 0 ? '+' : '-'
  const absOffset = Math.abs(offsetNum).toString().padStart(2, '0')
  return `${date}T${hh}:${mm}:00${sign}${absOffset}:00`
}

/** Deterministic, stable ID — independent of team names, which can change as TBD slots resolve. */
export function buildFixtureId(venueId: string, date: string): string {
  return `${venueId}:${date}`
}

export function getFixtureStatus(kickoffISO: string, now: Date = new Date()): 'upcoming' | 'past' {
  return new Date(kickoffISO).getTime() > now.getTime() ? 'upcoming' : 'past'
}

/** Resolves every match at one of our supported venues into our internal Fixture shape. Matches at other venues are dropped. */
export function resolveFixtures(matches: RawMatch[], stadiums: RawStadium[], now: Date = new Date()): Fixture[] {
  const groundToVenueId = resolveGroundToVenueId(stadiums)
  const fixtures: Fixture[] = []

  for (const match of matches) {
    const venueId = groundToVenueId.get(match.ground)
    if (!venueId) continue // not one of our supported venues

    const kickoffISO = parseKickoffISO(match.date, match.time)
    fixtures.push({
      fixtureId: buildFixtureId(venueId, match.date),
      venueId,
      round: match.round,
      team1: match.team1,
      team2: match.team2,
      team1IsTbd: isTbdTeam(match.team1),
      team2IsTbd: isTbdTeam(match.team2),
      kickoffISO,
      status: getFixtureStatus(kickoffISO, now),
    })
  }

  return fixtures
}
