'use client'

import { useEffect, useMemo, useState } from 'react'
import { getVenue } from '@/lib/venueLookup'
import { getFixtures } from '@/lib/fixtures'
import { formatRoundLabel, teamLabel } from '@/lib/roundLabels'
import { LanguagePicker } from './LanguagePicker'
import { Icon } from './Icon'
import { savePrefs } from '@/lib/storage'
import { syncDocumentLanguage } from './RtlSync'
import { getUiStrings } from '@/i18n/ui-strings'
import type { FanPrefs, Fixture } from '@/types'

interface SetupProps {
  onComplete: (prefs: FanPrefs) => void
  initialPrefs?: FanPrefs
}

export function Setup({ onComplete, initialPrefs }: SetupProps) {
  const [languageCode, setLanguageCode] = useState<string>(initialPrefs?.languageCode ?? 'en')
  const [fixtureId, setFixtureId] = useState<string | undefined>(initialPrefs?.fixtureId)
  const [fixtures, setFixtures] = useState<Fixture[] | null>(null)
  const [manualPastExpanded, setManualPastExpanded] = useState<boolean | null>(null)
  const strings = getUiStrings(languageCode)

  useEffect(() => {
    let cancelled = false
    getFixtures().then((result) => {
      if (!cancelled) setFixtures(result)
    })
    return () => {
      cancelled = true
    }
  }, [])

  function handleContinue() {
    const fixture = fixtures?.find((f) => f.fixtureId === fixtureId)
    if (!fixture) return
    const prefs: FanPrefs = { venueId: fixture.venueId, languageCode, fixtureId: fixture.fixtureId }
    savePrefs(prefs)
    syncDocumentLanguage(languageCode)
    onComplete(prefs)
  }

  const upcoming = useMemo(() => fixtures?.filter((f) => f.status === 'upcoming') ?? [], [fixtures])
  const past = useMemo(
    () =>
      (fixtures?.filter((f) => f.status === 'past') ?? []).sort(
        (a, b) => new Date(b.kickoffISO).getTime() - new Date(a.kickoffISO).getTime()
      ),
    [fixtures]
  )
  const selectedIsPast = past.some((f) => f.fixtureId === fixtureId)
  const pastExpanded = manualPastExpanded ?? selectedIsPast

  function renderFixtureRow(fixture: Fixture) {
    const venue = getVenue(fixture.venueId)
    const team1 = teamLabel(fixture.team1, fixture.team1IsTbd, strings)
    const team2 = teamLabel(fixture.team2, fixture.team2IsTbd, strings)
    const dateLabel = new Date(fixture.kickoffISO).toLocaleDateString(languageCode, {
      month: 'short',
      day: 'numeric',
      timeZone: venue?.timezone,
    })

    return (
      <button
        key={fixture.fixtureId}
        type="button"
        role="radio"
        aria-checked={fixture.fixtureId === fixtureId}
        onClick={() => setFixtureId(fixture.fixtureId)}
        className={`flex items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left transition-colors ${
          fixture.fixtureId === fixtureId
            ? 'border-pine bg-surface shadow-sm'
            : 'border-line bg-surface text-ink-muted hover:border-pine/40'
        }`}
      >
        <Icon name="stadium" size={24} className="shrink-0 text-pine" />
        <span className="flex-1">
          <span className="block font-semibold text-ink">
            {team1} {strings.fixtureVsSeparator} {team2}
          </span>
          <span className="block text-sm text-ink-muted">
            {venue?.name} · {formatRoundLabel(fixture.round, strings)}
          </span>
          <span className="block text-xs text-ink-muted">{dateLabel}</span>
        </span>
        {fixture.status === 'past' && (
          <span className="shrink-0 rounded-full bg-line px-2 py-0.5 text-[11px] font-medium text-ink-muted">
            {strings.pastMatchBadgeLabel}
          </span>
        )}
        <Icon name="chevronRight" size={20} className="shrink-0 text-disabled" />
      </button>
    )
  }

  return (
    <main className="mx-auto flex h-dvh max-w-[520px] flex-col px-6">
    <div className="flex-1 space-y-7 overflow-y-auto py-12">
      <div>
        <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-sm bg-pine text-on-dark">
          <Icon name="stadium" size={22} />
        </div>
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-ink">{strings.setupTitle}</h1>
        <p className="mt-1.5 text-base leading-relaxed text-ink-muted">{strings.setupSubtitle}</p>
      </div>

      <section aria-labelledby="language-heading" className="space-y-3">
        <h2
          id="language-heading"
          className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted"
        >
          {strings.setupLanguagePrompt}
        </h2>
        <LanguagePicker value={languageCode} onChange={setLanguageCode} />
      </section>

      <section aria-labelledby="fixture-heading" className="space-y-3">
        <h2 id="fixture-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          {strings.setupVenuePrompt}
        </h2>
        {fixtures !== null && fixtures.length === 0 && (
          <p className="text-sm text-ink-muted">{strings.fixtureUnavailableLabel}</p>
        )}
        {fixtures !== null && fixtures.length > 0 && (
          <div role="radiogroup" aria-label={strings.ariaFixtureGroup} className="grid gap-2.5">
            {upcoming.length > 0 && (
              <>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                  {strings.setupUpcomingSectionLabel}
                </h3>
                {upcoming.map(renderFixtureRow)}
              </>
            )}
            {past.length > 0 && (
              <>
                <button
                  type="button"
                  aria-expanded={pastExpanded}
                  onClick={() => setManualPastExpanded(!pastExpanded)}
                  className="mt-1 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                >
                  <span>{strings.setupPastSectionLabel}</span>
                  <Icon
                    name="chevronRight"
                    size={16}
                    className={`transition-transform ${pastExpanded ? 'rotate-90' : ''}`}
                  />
                </button>
                {pastExpanded && (
                  <div className="grid max-h-80 gap-2.5 overflow-y-auto pr-1">{past.map(renderFixtureRow)}</div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </div>

      <div className="sticky bottom-0 space-y-3 bg-paper py-4">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!fixtureId}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3.5 text-base font-semibold text-on-dark shadow-cta transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {strings.setupContinue}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
          <Icon name="schedule" size={15} />
          {strings.setupFooterNote}
        </p>
      </div>
    </main>
  )
}
