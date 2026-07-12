'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { getLanguage } from '@/data/languages'
import { Icon } from './Icon'
import { VisualAnswerBody } from './VisualAnswerBody'
import { AnswerMeta } from './AnswerMeta'
import { getVenue } from '@/lib/venueLookup'
import { computeLeaveBy } from '@/lib/timing'
import type { AssistResult } from '@/lib/assist'

interface AnswerCardProps {
  languageCode: string
  staffLanguageCode?: string
  result: AssistResult | null
  error: boolean
  isLoading?: boolean
  onRetry: () => void
  venueId?: string
  kickoffISO?: string
  onOpenVolunteerMode: () => void
}

export function AnswerCard({
  languageCode,
  staffLanguageCode = 'en',
  result,
  error,
  isLoading = false,
  onRetry,
  venueId,
  kickoffISO,
  onOpenVolunteerMode,
}: AnswerCardProps) {
  const strings = getUiStrings(languageCode)

  if (isLoading) {
    return (
      <article
        aria-live="polite"
        className="animate-pulse rounded-2xl border border-line bg-surface p-5 text-sm text-ink-muted"
      >
        {strings.answerLoadingLabel}
      </article>
    )
  }

  if (error) {
    return (
      <article
        aria-live="polite"
        className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
      >
        <Icon name="info" size={20} className="mt-0.5 shrink-0 text-amber" />
        <div className="flex-1">
          <p className="text-sm text-ink">{strings.answerError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-pine"
          >
            {strings.answerRetry}
          </button>
        </div>
      </article>
    )
  }

  if (!result) return null

  const canShowVolunteer = languageCode !== staffLanguageCode
  const venue = venueId ? getVenue(venueId) : undefined
  const leaveBy = venueId ? computeLeaveBy(kickoffISO, venueId) : undefined
  const staffLanguageName = getLanguage(staffLanguageCode)?.label ?? staffLanguageCode

  return (
    <article
      aria-live="polite"
      className="rounded-2xl border border-line bg-surface p-5 shadow-card"
    >
      <div
        className={`mb-3 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] ${
          result.grounded ? 'text-pine' : 'text-amber'
        }`}
      >
        <Icon name={result.grounded ? 'verified' : 'info'} size={16} />
        {result.grounded ? strings.answerGroundedLabel : strings.answerNotGroundedLabel}
      </div>

      {result.format === 'visual' ? (
        <VisualAnswerBody result={result} showingStaffLanguage={false} />
      ) : (
        <p className="text-base leading-relaxed text-ink">{result.answerInFanLanguage}</p>
      )}

      <AnswerMeta
        leaveBy={leaveBy}
        venue={venue}
        grounded={result.grounded}
        strings={strings}
        languageCode={languageCode}
      />

      {canShowVolunteer && (
        <button
          type="button"
          onClick={onOpenVolunteerMode}
          className="mt-4 flex w-full items-center gap-3 rounded-lg bg-ink px-4 py-3 text-left"
        >
          <Icon name="translate" size={22} className="shrink-0 text-on-dark-amber" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-on-dark">
              {formatUiString(strings.answerVolunteerBarLabel, { language: staffLanguageName })}
            </span>
            <span className="block text-xs text-on-dark-muted">{strings.answerVolunteerHintShow}</span>
          </span>
          <Icon name="swapHorizontal" size={20} className="shrink-0 text-on-dark-muted" />
        </button>
      )}
    </article>
  )
}
