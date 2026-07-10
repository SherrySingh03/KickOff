'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { getLanguage } from '@/data/languages'
import { Icon } from './Icon'
import { VisualAnswerBody } from './VisualAnswerBody'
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
  showingStaffLanguage: boolean
  onToggleStaffLanguage: () => void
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
  showingStaffLanguage,
  onToggleStaffLanguage,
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
      className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(23,48,42,0.04),0_14px_30px_-20px_rgba(23,48,42,0.16)]"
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
        <VisualAnswerBody result={result} showingStaffLanguage={showingStaffLanguage} />
      ) : (
        <p className="text-base leading-relaxed text-ink">
          {showingStaffLanguage ? result.answerInStaffLanguage : result.answerInFanLanguage}
        </p>
      )}

      {leaveBy && (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-amber-tint px-3.5 py-2.5">
          <Icon name="schedule" size={18} className="shrink-0 text-amber" />
          <span className="text-sm font-medium text-amber-tint-ink">
            {formatUiString(strings.answerLeaveByChip, {
              time: new Date(leaveBy.leaveByISO).toLocaleTimeString(languageCode, {
                hour: 'numeric',
                minute: '2-digit',
              }),
            })}
          </span>
        </div>
      )}

      {result.grounded && venue && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <Icon name="verified" size={14} className="shrink-0 text-pine" />
          {formatUiString(strings.answerSourceNote, { venue: venue.name })}
        </p>
      )}

      {canShowVolunteer && (
        <button
          type="button"
          onClick={onToggleStaffLanguage}
          className="mt-4 flex w-full items-center gap-3 rounded-lg bg-ink px-4 py-3 text-left"
        >
          <Icon name="translate" size={22} className="shrink-0 text-on-dark-amber" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-on-dark">
              {showingStaffLanguage
                ? strings.hideVolunteer
                : formatUiString(strings.answerVolunteerBarLabel, { language: staffLanguageName })}
            </span>
            <span className="block text-xs text-on-dark-muted">
              {showingStaffLanguage ? strings.answerVolunteerHintHide : strings.answerVolunteerHintShow}
            </span>
          </span>
          <Icon name="swapHorizontal" size={20} className="shrink-0 text-on-dark-muted" />
        </button>
      )}
    </article>
  )
}
