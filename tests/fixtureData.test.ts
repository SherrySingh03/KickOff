import { describe, it, expect } from 'vitest'
import {
  resolveGroundToVenueId,
  isTbdTeam,
  tbdMatchNumber,
  parseKickoffISO,
  buildFixtureId,
  getFixtureStatus,
  resolveFixtures,
  type RawMatch,
  type RawStadium,
} from '@/lib/fixtureData'

const stadiums: RawStadium[] = [
  { name: 'MetLife Stadium', city: 'New York/New Jersey (East Rutherford)', country: 'us', timezone: 'UTC-4', capacity: 82500 },
  { name: 'Estadio Azteca', city: 'Mexico City', country: 'mx', timezone: 'UTC-6', capacity: 83000 },
  { name: 'BMO Field', city: 'Toronto', country: 'ca', timezone: 'UTC-4', capacity: 45000 },
  { name: 'AT&T Stadium', city: 'Dallas (Arlington)', country: 'us', timezone: 'UTC-5', capacity: 80000 },
  { name: 'Mercedes-Benz Stadium', city: 'Atlanta', country: 'us', timezone: 'UTC-4', capacity: 71000 },
  { name: 'Hard Rock Stadium', city: 'Miami (Miami Gardens)', country: 'us', timezone: 'UTC-4', capacity: 65000 },
]

describe('resolveGroundToVenueId', () => {
  it('resolves all 6 supported venues by cross-referencing stadium name to city', () => {
    const map = resolveGroundToVenueId(stadiums)
    expect(map.get('Mexico City')).toBe('azteca')
    expect(map.get('Toronto')).toBe('bmo-field')
    expect(map.get('New York/New Jersey (East Rutherford)')).toBe('metlife')
    expect(map.get('Dallas (Arlington)')).toBe('att-stadium')
    expect(map.get('Atlanta')).toBe('mercedes-benz-stadium')
    expect(map.get('Miami (Miami Gardens)')).toBe('hard-rock-stadium')
  })

  it('throws if an expected stadium name is missing from the dataset', () => {
    const missingOne = stadiums.filter((s) => s.name !== 'BMO Field')
    expect(() => resolveGroundToVenueId(missingOne)).toThrow(/BMO Field/)
  })

  it('throws if a stadium name appears more than once', () => {
    const duplicated = [...stadiums, { ...stadiums[0]! }]
    expect(() => resolveGroundToVenueId(duplicated)).toThrow(/matched 2 stadium entries/)
  })
})

describe('isTbdTeam / tbdMatchNumber', () => {
  it('detects TBD placeholder codes', () => {
    expect(isTbdTeam('W101')).toBe(true)
    expect(isTbdTeam('L73')).toBe(true)
    expect(isTbdTeam('Mexico')).toBe(false)
    expect(isTbdTeam('South Africa')).toBe(false)
  })

  it('extracts the referenced match number', () => {
    expect(tbdMatchNumber('W101')).toBe(101)
    expect(tbdMatchNumber('L73')).toBe(73)
  })

  it('throws when asked for a match number on a non-TBD team', () => {
    expect(() => tbdMatchNumber('Mexico')).toThrow()
  })
})

describe('parseKickoffISO', () => {
  it('parses a negative UTC offset correctly', () => {
    const iso = parseKickoffISO('2026-06-11', '13:00 UTC-6')
    expect(iso).toBe('2026-06-11T13:00:00-06:00')
    expect(new Date(iso).toISOString()).toBe('2026-06-11T19:00:00.000Z')
  })

  it('parses a double-digit negative offset correctly', () => {
    const iso = parseKickoffISO('2026-07-19', '15:00 UTC-4')
    expect(iso).toBe('2026-07-19T15:00:00-04:00')
  })

  it('throws on an unrecognized time format', () => {
    expect(() => parseKickoffISO('2026-07-19', 'garbage')).toThrow()
  })
})

describe('buildFixtureId', () => {
  it('is stable and independent of team names', () => {
    expect(buildFixtureId('metlife', '2026-07-19')).toBe('metlife:2026-07-19')
  })
})

describe('getFixtureStatus', () => {
  it('is upcoming when kickoff is in the future', () => {
    const now = new Date('2026-07-12T00:00:00Z')
    expect(getFixtureStatus('2026-07-19T15:00:00-04:00', now)).toBe('upcoming')
  })

  it('is past exactly at kickoff (no negative countdown)', () => {
    const kickoffISO = '2026-07-14T14:00:00-05:00'
    const now = new Date(kickoffISO)
    expect(getFixtureStatus(kickoffISO, now)).toBe('past')
  })

  it('is past well after kickoff', () => {
    const now = new Date('2026-07-12T00:00:00Z')
    expect(getFixtureStatus('2026-06-11T13:00:00-06:00', now)).toBe('past')
  })
})

describe('resolveFixtures', () => {
  const matches: RawMatch[] = [
    {
      round: 'Matchday 1',
      date: '2026-06-11',
      time: '13:00 UTC-6',
      team1: 'Mexico',
      team2: 'South Africa',
      group: 'Group A',
      ground: 'Mexico City',
    },
    {
      round: 'Final',
      num: 104,
      date: '2026-07-19',
      time: '15:00 UTC-4',
      team1: 'W101',
      team2: 'W102',
      ground: 'New York/New Jersey (East Rutherford)',
    },
    {
      round: 'Matchday 1',
      date: '2026-06-11',
      time: '20:00 UTC-6',
      team1: 'South Korea',
      team2: 'Czech Republic',
      group: 'Group A',
      ground: 'Guadalajara (Zapopan)', // not one of our 6 venues
    },
  ]

  const now = new Date('2026-07-12T00:00:00Z')

  it('resolves only matches at our 6 supported venues, dropping the rest', () => {
    const fixtures = resolveFixtures(matches, stadiums, now)
    expect(fixtures).toHaveLength(2)
    expect(fixtures.map((f) => f.venueId).sort()).toEqual(['azteca', 'metlife'])
  })

  it('marks TBD teams and computes status correctly', () => {
    const fixtures = resolveFixtures(matches, stadiums, now)
    const final = fixtures.find((f) => f.venueId === 'metlife')!
    expect(final.team1IsTbd).toBe(true)
    expect(final.team2IsTbd).toBe(true)
    expect(final.status).toBe('upcoming')

    const groupMatch = fixtures.find((f) => f.venueId === 'azteca')!
    expect(groupMatch.team1IsTbd).toBe(false)
    expect(groupMatch.status).toBe('past')
    expect(groupMatch.fixtureId).toBe('azteca:2026-06-11')
  })
})
