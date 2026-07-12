'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getVenue } from '@/lib/venueLookup'
import { computeLeaveBy, computeMatchCountdown, computeTypicalArrivalAdvice } from '@/lib/timing'
import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { getWeather, type WeatherResult } from '@/lib/weather'
import { formatRoundLabel, teamLabel } from '@/lib/roundLabels'
import { Icon, type IconName } from './Icon'
import type { WeatherCondition } from '@/app/api/weather/route'
import type { Fixture } from '@/types'

interface MatchHeaderProps {
  venueId: string
  languageCode: string
  fixture: Fixture | undefined
  onChangeMatch: () => void
}

const WEATHER_ICONS: Record<WeatherCondition, IconName> = {
  clear: 'weatherClear',
  partlyCloudy: 'weatherCloudy',
  cloudy: 'weatherCloudy',
  fog: 'weatherFog',
  drizzle: 'weatherRain',
  rain: 'weatherRain',
  snow: 'weatherSnow',
  thunderstorm: 'weatherStorm',
}

function weatherLabel(condition: WeatherCondition, strings: ReturnType<typeof getUiStrings>): string {
  const labels: Record<WeatherCondition, string> = {
    clear: strings.weatherClear,
    partlyCloudy: strings.weatherPartlyCloudy,
    cloudy: strings.weatherCloudy,
    fog: strings.weatherFog,
    drizzle: strings.weatherDrizzle,
    rain: strings.weatherRain,
    snow: strings.weatherSnow,
    thunderstorm: strings.weatherThunderstorm,
  }
  return labels[condition]
}

export function MatchHeader({ venueId, languageCode, fixture, onChangeMatch }: MatchHeaderProps) {
  const venue = getVenue(venueId)
  const isUpcoming = fixture?.status === 'upcoming'
  const kickoffISO = isUpcoming ? fixture.kickoffISO : undefined
  const [weather, setWeather] = useState<WeatherResult | undefined>(undefined)

  useEffect(() => {
    if (!isUpcoming) {
      setWeather(undefined)
      return
    }
    let cancelled = false
    getWeather(venueId).then((result) => {
      if (!cancelled) setWeather(result)
    })
    return () => {
      cancelled = true
    }
  }, [venueId, isUpcoming])

  if (!venue) return null

  const strings = getUiStrings(languageCode)
  const gates = computeLeaveBy(kickoffISO, venueId)
  const countdown = computeMatchCountdown(kickoffISO)
  const typicalArrival = computeTypicalArrivalAdvice(kickoffISO, venueId)

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(languageCode, {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: venue.timezone,
    })

  const team1 = fixture ? teamLabel(fixture.team1, fixture.team1IsTbd, strings) : undefined
  const team2 = fixture ? teamLabel(fixture.team2, fixture.team2IsTbd, strings) : undefined

  return (
    <section aria-labelledby="match-header-heading" className="overflow-hidden rounded-2xl bg-ink shadow-card">
      <div className="px-5 py-4">
        {countdown && (
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-on-dark-muted">
            {formatUiString(strings.matchDayEyebrow, { hours: countdown.hours, minutes: countdown.minutes })}
          </p>
        )}
        {fixture && fixture.status === 'past' && (
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-on-dark-muted">
            {strings.pastMatchBadgeLabel} ·{' '}
            {new Date(fixture.kickoffISO).toLocaleDateString(languageCode, {
              month: 'long',
              day: 'numeric',
              timeZone: venue.timezone,
            })}
          </p>
        )}
        <div className="flex items-start justify-between gap-3">
          <div>
            {fixture && (
              <p className="text-sm font-medium text-on-dark-tint">
                {team1} {strings.fixtureVsSeparator} {team2}
              </p>
            )}
            <h1 id="match-header-heading" className="text-xl font-semibold text-on-dark">
              {venue.name}
            </h1>
            <p className="text-sm text-on-dark-muted">
              {venue.city}
              {fixture && ` · ${formatRoundLabel(fixture.round, strings)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onChangeMatch}
            aria-label={strings.changeMatchLabel}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-on-dark-muted"
          >
            <Icon name="edit" size={16} />
          </button>
        </div>

        {kickoffISO && (
          <div className="mt-4 flex items-end gap-6 border-t border-white/10 pt-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-on-dark-muted">
                {strings.kickoffLabel}
              </p>
              <p className="font-mono text-xl font-medium tabular-nums text-on-dark">{formatTime(kickoffISO)}</p>
            </div>
            {gates && (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-on-dark-muted">
                  {strings.gatesLabel}
                </p>
                <p className="font-mono text-xl font-medium tabular-nums text-on-dark">
                  {formatTime(gates.leaveByISO)}
                </p>
              </div>
            )}
            {weather && (
              <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-on-dark-amber/15 px-2.5 py-1.5 text-on-dark-amber">
                <Icon name={WEATHER_ICONS[weather.condition]} size={17} />
                <span className="font-mono text-sm">{Math.round(weather.temperatureC)}°</span>
              </div>
            )}
          </div>
        )}

        {weather && (
          <p className="mt-2 text-xs text-on-dark-muted">{weatherLabel(weather.condition, strings)}</p>
        )}
      </div>

      {typicalArrival && (
        <div className="flex items-center gap-2.5 border-t border-white/10 bg-on-dark-amber/10 px-5 py-3.5">
          <Icon name="schedule" size={17} className="shrink-0 text-on-dark-amber" />
          <p className="text-xs leading-relaxed text-on-dark-amber">
            {formatUiString(strings.typicalArrivalNote, {
              start: typicalArrival.heaviestEndMinutesBefore,
              end: typicalArrival.heaviestStartMinutesBefore,
              time: formatTime(typicalArrival.arriveBeforeISO),
            })}
          </p>
        </div>
      )}

      <Link
        href={`/venue/${venue.id}`}
        className="flex items-center gap-2.5 border-t border-white/10 px-5 py-3.5 text-sm font-medium text-on-dark-tint"
      >
        <Icon name="gate" size={18} />
        <span className="flex-1">{strings.venueGuideLinkLabel}</span>
        <Icon name="chevronRight" size={18} />
      </Link>
    </section>
  )
}
