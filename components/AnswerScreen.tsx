'use client'

import { getUiStrings } from '@/i18n/ui-strings'
import { Icon, type IconName } from './Icon'
import { AnswerCard } from './AnswerCard'
import { ChatInput } from './ChatInput'
import { getKnownQuestions } from '@/lib/knownQuestions'
import { getStaffLanguageForVenue } from '@/lib/venueLookup'
import type { AssistResult } from '@/lib/assist'

interface AnswerScreenProps {
  languageCode: string
  venueId: string
  kickoffISO?: string
  question: string
  result: AssistResult | null
  error: boolean
  isLoading?: boolean
  onRetry: () => void
  onAsk: (question: string) => void
  onBack: () => void
  showingStaffLanguage: boolean
  onToggleStaffLanguage: () => void
}

export function AnswerScreen({
  languageCode,
  venueId,
  kickoffISO,
  question,
  result,
  error,
  isLoading = false,
  onRetry,
  onAsk,
  onBack,
  showingStaffLanguage,
  onToggleStaffLanguage,
}: AnswerScreenProps) {
  const strings = getUiStrings(languageCode)
  const staffLanguageCode = getStaffLanguageForVenue(venueId)
  const canShowVolunteer = languageCode !== staffLanguageCode

  const knownQuestions = getKnownQuestions(strings)
  const matched = knownQuestions.find((q) => q.text === question)
  const headerIcon: IconName = matched?.icon ?? 'sparkle'
  const followUps = knownQuestions.filter((q) => q.text !== question)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={strings.answerBackAriaLabel}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <Icon name="arrowBack" size={20} />
        </button>
        <Icon name={headerIcon} size={20} className="shrink-0 text-pine" />
        <span className="flex-1 text-lg font-semibold text-ink">{question}</span>
      </div>

      <AnswerCard
        languageCode={languageCode}
        staffLanguageCode={staffLanguageCode}
        result={result}
        error={error}
        isLoading={isLoading}
        onRetry={onRetry}
        venueId={venueId}
        kickoffISO={kickoffISO}
        showingStaffLanguage={showingStaffLanguage}
        onToggleStaffLanguage={onToggleStaffLanguage}
      />

      {result && !error && followUps.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {followUps.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onAsk(chip.text)}
              className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink"
            >
              <Icon name={chip.icon} size={16} className="text-pine" />
              {chip.text}
            </button>
          ))}
        </div>
      )}

      <ChatInput languageCode={languageCode} onSubmit={onAsk} placeholder={strings.followUpPlaceholder} />

      {result && !error && canShowVolunteer && (
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {strings.answerFooterHint}
        </p>
      )}
    </div>
  )
}
