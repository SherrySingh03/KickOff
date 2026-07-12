'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { getLanguage } from '@/data/languages'
import { getVenue } from '@/lib/venueLookup'
import { computeLeaveBy } from '@/lib/timing'
import { Icon } from './Icon'
import { VisualAnswerBody } from './VisualAnswerBody'
import type { AssistResult } from '@/lib/assist'

interface VolunteerModeScreenProps {
  fanLanguageCode: string
  staffLanguageCode: string
  venueId: string
  kickoffISO?: string
  result: AssistResult
  onClose: () => void
}

export function VolunteerModeScreen({
  fanLanguageCode,
  staffLanguageCode,
  venueId,
  kickoffISO,
  result,
  onClose,
}: VolunteerModeScreenProps) {
  const staffStrings = getUiStrings(staffLanguageCode)
  const fanStrings = getUiStrings(fanLanguageCode)
  const fanLanguage = getLanguage(fanLanguageCode)
  const staffLanguage = getLanguage(staffLanguageCode)
  const venue = getVenue(venueId)
  const leaveBy = computeLeaveBy(kickoffISO, venueId)

  function handleSpeak() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    const utterance = new SpeechSynthesisUtterance(result.questionInStaffLanguage)
    utterance.lang = staffLanguageCode
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-pine px-5 pb-5 pt-6">
      <div
        className="flex items-start gap-3 rounded-xl bg-white/10 p-4"
        dir={staffLanguage?.rtl ? 'rtl' : 'ltr'}
      >
        <Icon name="helpingHand" size={20} className="mt-0.5 shrink-0 text-on-dark" />
        <div>
          <p className="text-sm font-semibold text-on-dark">{staffStrings.volunteerModeBannerTitle}</p>
          <p className="text-xs text-on-dark-muted">
            {formatUiString(staffStrings.volunteerModeBannerSubtitle, {
              fanLanguage: fanLanguage?.label ?? fanLanguageCode,
              staffLanguage: staffLanguage?.label ?? staffLanguageCode,
            })}
          </p>
        </div>
      </div>

      <div className="mt-8 flex-1" dir={staffLanguage?.rtl ? 'rtl' : 'ltr'}>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-on-dark-muted">
          {staffStrings.volunteerModeQuestionLabel}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold leading-snug text-on-dark">
          {result.questionInStaffLanguage}
        </h1>

        <div className="mt-5 rounded-2xl bg-surface p-5">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-amber">
            {staffStrings.volunteerModeAnswerLabel}
          </p>
          {!result.grounded && (
            <p className="mb-2 mt-1 flex items-center gap-1.5 text-xs font-medium text-amber">
              <Icon name="info" size={14} className="shrink-0" />
              {staffStrings.answerNotGroundedLabel}
            </p>
          )}

          <div className="mt-2">
            {result.format === 'visual' ? (
              <VisualAnswerBody result={result} showingStaffLanguage={true} />
            ) : (
              <p className="text-base leading-relaxed text-ink">{result.answerInStaffLanguage}</p>
            )}

            {leaveBy && (
              <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-amber-tint px-3.5 py-2.5">
                <Icon name="schedule" size={18} className="shrink-0 text-amber" />
                <span className="text-sm font-medium text-amber-tint-ink">
                  {formatUiString(staffStrings.answerLeaveByChip, {
                    time: new Date(leaveBy.leaveByISO).toLocaleTimeString(staffLanguageCode, {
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
                {formatUiString(staffStrings.answerSourceNote, { venue: venue.name })}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-semibold text-on-dark"
        >
          <Icon name="translate" size={18} />
          {formatUiString(fanStrings.volunteerModeExitLabel, { language: fanLanguage?.label ?? fanLanguageCode })}
        </button>
        <button
          type="button"
          onClick={handleSpeak}
          aria-label={fanStrings.volunteerModeSpeakerAriaLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-on-dark"
        >
          <Icon name="speaker" size={18} />
        </button>
      </div>
      <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-on-dark-muted">
        {staffStrings.volunteerModeFooterCaption}
      </p>
    </div>
  )
}
