export interface Venue {
  id: string
  name: string
  city: string
  country: 'USA' | 'Canada' | 'Mexico'
  /** IANA time zone identifier for the stadium's real-world location, e.g. "America/New_York". */
  timezone: string
  lat: number
  lng: number
  parking: { available: boolean; note: string }
  transit: TransitOption[]
  gates: Gate[]
  prohibitedItems: string[]
  permittedNotes: string[]
  accessibility: string[]
  timingGuidance: { arriveMinutesBefore: number; postMatchNote: string }
  amenities: Amenity[]
  typicalArrival: { heaviestStartMinutesBefore: number; heaviestEndMinutesBefore: number }
  modeled?: boolean
  sources: string[]
}

export interface TransitOption {
  mode: 'rail' | 'shuttle' | 'bus' | 'rideshare' | 'walk'
  label: string
  fromPoint: string
  toPoint: string
  lat?: number
  lng?: number
  note: string
  rideDurationMin?: number
}

export interface Gate {
  id: string
  label: string
  lat: number
  lng: number
  note: string
}

export interface Amenity {
  type: 'food' | 'prayer' | 'firstaid' | 'accessibility' | 'family'
  label: string
  note: string
}

export interface Language {
  code: string
  label: string
  rtl: boolean
}

export interface FanPrefs {
  venueId: string
  languageCode: string
  fixtureId: string
}

export interface Fixture {
  fixtureId: string
  venueId: string
  round: string
  team1: string
  team2: string
  team1IsTbd: boolean
  team2IsTbd: boolean
  kickoffISO: string
  status: 'upcoming' | 'past'
}
