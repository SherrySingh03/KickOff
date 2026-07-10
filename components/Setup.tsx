'use client'

import { useState } from 'react'
import { venues } from '@/data/venues'
import { LanguagePicker } from './LanguagePicker'
import { Icon } from './Icon'
import { savePrefs } from '@/lib/storage'
import { syncDocumentLanguage } from './RtlSync'
import { getUiStrings } from '@/i18n/ui-strings'
import type { FanPrefs } from '@/types'

interface SetupProps {
  onComplete: (prefs: FanPrefs) => void
  initialPrefs?: FanPrefs
}

function defaultKickoffLocal(): string {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000)
  date.setMinutes(Math.round(date.getMinutes() / 30) * 30, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function kickoffLocalFromISO(iso: string): string {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function Setup({ onComplete, initialPrefs }: SetupProps) {
  const [venueId, setVenueId] = useState<string>(initialPrefs?.venueId ?? venues[0]!.id)
  const [languageCode, setLanguageCode] = useState<string>(initialPrefs?.languageCode ?? 'en')
  const [kickoffLocal, setKickoffLocal] = useState<string>(() =>
    initialPrefs?.kickoffISO ? kickoffLocalFromISO(initialPrefs.kickoffISO) : defaultKickoffLocal()
  )
  const strings = getUiStrings(languageCode)

  function handleContinue() {
    const kickoff = kickoffLocal ? new Date(kickoffLocal) : undefined
    const kickoffISO = kickoff && !Number.isNaN(kickoff.getTime()) ? kickoff.toISOString() : undefined
    const prefs: FanPrefs = { venueId, languageCode, kickoffISO }
    savePrefs(prefs)
    syncDocumentLanguage(languageCode)
    onComplete(prefs)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col justify-center gap-7 px-6 py-12">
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

      <section aria-labelledby="venue-heading" className="space-y-3">
        <h2 id="venue-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          {strings.setupVenuePrompt}
        </h2>
        <div role="radiogroup" aria-label={strings.ariaVenueGroup} className="grid gap-2.5">
          {venues.map((venue) => (
            <button
              key={venue.id}
              type="button"
              role="radio"
              aria-checked={venue.id === venueId}
              onClick={() => setVenueId(venue.id)}
              className={`flex items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left transition-colors ${
                venue.id === venueId
                  ? 'border-pine bg-surface shadow-sm'
                  : 'border-line bg-surface text-ink-muted hover:border-pine/40'
              }`}
            >
              <Icon name="stadium" size={24} className="shrink-0 text-pine" />
              <span className="flex-1">
                <span className="block font-semibold text-ink">{venue.name}</span>
                <span className="block text-sm text-ink-muted">{venue.city}</span>
              </span>
              <Icon name="chevronRight" size={20} className="shrink-0 text-disabled" />
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="kickoff-heading" className="space-y-3">
        <h2 id="kickoff-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          {strings.setupKickoffPrompt}
        </h2>
        <label className="flex items-center gap-3.5 rounded-lg border border-line bg-surface px-4 py-3.5">
          <Icon name="schedule" size={22} className="shrink-0 text-pine" />
          <span className="sr-only">{strings.ariaKickoffLabel}</span>
          <input
            type="datetime-local"
            value={kickoffLocal}
            onChange={(event) => setKickoffLocal(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base text-ink focus:outline-none"
          />
        </label>
      </section>

      <button
        type="button"
        onClick={handleContinue}
        className="flex items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3.5 text-base font-semibold text-on-dark shadow-[0_8px_20px_-6px_rgba(30,110,91,0.5)] transition-opacity hover:opacity-90"
      >
        {strings.setupContinue}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
        <Icon name="schedule" size={15} />
        {strings.setupFooterNote}
      </p>
    </main>
  )
}
