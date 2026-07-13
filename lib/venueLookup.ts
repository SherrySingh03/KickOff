import { venues } from '@/data/venues'
import type { Venue } from '@/types'

const VENUE_BY_ID = new Map(venues.map((v) => [v.id, v]))

export function getVenue(id: string): Venue | undefined {
  return VENUE_BY_ID.get(id)
}

const STAFF_LANGUAGE_BY_COUNTRY: Record<Venue['country'], string> = {
  USA: 'en',
  Canada: 'en',
  Mexico: 'es',
}

export function getStaffLanguageForVenue(venueId: string): string {
  const venue = getVenue(venueId)
  return venue ? STAFF_LANGUAGE_BY_COUNTRY[venue.country] : 'en'
}
