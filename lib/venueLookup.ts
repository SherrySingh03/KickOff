import { venues } from '@/data/venues'
import type { Venue, TransitOption, Gate, Amenity } from '@/types'

export function getVenue(id: string): Venue | undefined {
  return venues.find((v) => v.id === id)
}

export function getTransit(id: string): TransitOption[] {
  return getVenue(id)?.transit ?? []
}

export function getPolicies(id: string): { prohibitedItems: string[]; permittedNotes: string[] } {
  const venue = getVenue(id)
  return {
    prohibitedItems: venue?.prohibitedItems ?? [],
    permittedNotes: venue?.permittedNotes ?? [],
  }
}

export function getGates(id: string): Gate[] {
  return getVenue(id)?.gates ?? []
}

export function getAmenities(id: string): Amenity[] {
  return getVenue(id)?.amenities ?? []
}

export function getTypicalArrival(
  id: string
): { heaviestStartMinutesBefore: number; heaviestEndMinutesBefore: number } | undefined {
  return getVenue(id)?.typicalArrival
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
