import { getVenue } from './venueLookup'

function parseKickoff(kickoffISO: string | undefined): Date | undefined {
  if (!kickoffISO) return undefined
  const kickoff = new Date(kickoffISO)
  if (Number.isNaN(kickoff.getTime())) return undefined
  return kickoff
}

export interface LeaveByResult {
  leaveByISO: string
  arriveMinutesBefore: number
}

export function computeLeaveBy(kickoffISO: string | undefined, venueId: string): LeaveByResult | undefined {
  const kickoff = parseKickoff(kickoffISO)
  if (!kickoff) return undefined
  const venue = getVenue(venueId)
  if (!venue) return undefined
  const arriveMinutesBefore = venue.timingGuidance.arriveMinutesBefore
  const leaveBy = new Date(kickoff.getTime() - arriveMinutesBefore * 60_000)
  return { leaveByISO: leaveBy.toISOString(), arriveMinutesBefore }
}

export function getPostMatchNote(venueId: string): string | undefined {
  return getVenue(venueId)?.timingGuidance.postMatchNote
}

export interface MatchCountdown {
  hours: number
  minutes: number
}

export function computeMatchCountdown(kickoffISO: string | undefined, now: Date = new Date()): MatchCountdown | undefined {
  const kickoff = parseKickoff(kickoffISO)
  if (!kickoff) return undefined
  const diffMinutes = Math.floor((kickoff.getTime() - now.getTime()) / 60_000)
  if (diffMinutes < 0) return undefined
  return { hours: Math.floor(diffMinutes / 60), minutes: diffMinutes % 60 }
}

export interface TypicalArrivalAdvice {
  heaviestStartMinutesBefore: number
  heaviestEndMinutesBefore: number
  arriveBeforeISO: string
}

export function computeTypicalArrivalAdvice(
  kickoffISO: string | undefined,
  venueId: string
): TypicalArrivalAdvice | undefined {
  const kickoff = parseKickoff(kickoffISO)
  if (!kickoff) return undefined
  const venue = getVenue(venueId)
  if (!venue) return undefined
  const { heaviestStartMinutesBefore, heaviestEndMinutesBefore } = venue.typicalArrival
  const arriveBefore = new Date(kickoff.getTime() - heaviestStartMinutesBefore * 60_000)
  return { heaviestStartMinutesBefore, heaviestEndMinutesBefore, arriveBeforeISO: arriveBefore.toISOString() }
}
