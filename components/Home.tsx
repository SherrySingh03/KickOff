'use client'

import { useState } from 'react'
import type { FanPrefs } from '@/types'
import { MatchHeader } from './MatchHeader'
import { PromptChips } from './PromptChips'
import { ChatInput } from './ChatInput'
import { AnswerScreen } from './AnswerScreen'
import { SessionCounter } from './SessionCounter'
import { BottomNav } from './BottomNav'
import { askAssistant, type AssistResult } from '@/lib/assist'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'
import { getUiStrings } from '@/i18n/ui-strings'
import { matchKnownQuestionKey } from '@/lib/knownQuestions'

interface HomeProps {
  prefs: FanPrefs
  onChangeMatch: () => void
}

export function Home({ prefs, onChangeMatch }: HomeProps) {
  const [result, setResult] = useState<AssistResult | null>(null)
  const [error, setError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null)
  const [sessionCount, setSessionCount] = useState(() => getSessionCount())
  const [showingStaffLanguage, setShowingStaffLanguage] = useState(false)

  async function handleAsk(question: string) {
    setActiveQuestion(question)
    setError(false)
    setResult(null)
    setIsLoading(true)
    setShowingStaffLanguage(false)
    try {
      const strings = getUiStrings(prefs.languageCode)
      const questionKey = matchKnownQuestionKey(question, strings)
      const answer = await askAssistant(question, prefs.venueId, prefs.languageCode, questionKey)
      setResult(answer)
      setSessionCount(incrementSessionCount())
    } catch {
      setResult(null)
      setError(true)
    } finally {
      setIsLoading(false)
    }
  }

  function handleRetry() {
    if (activeQuestion) handleAsk(activeQuestion)
  }

  function handleBack() {
    setActiveQuestion(null)
    setResult(null)
    setError(false)
    setShowingStaffLanguage(false)
  }

  return (
    <main className="mx-auto flex max-w-[520px] flex-col gap-4 px-5 py-6 pb-24">
      {activeQuestion ? (
        <AnswerScreen
          languageCode={prefs.languageCode}
          venueId={prefs.venueId}
          kickoffISO={prefs.kickoffISO}
          question={activeQuestion}
          result={result}
          error={error}
          isLoading={isLoading}
          onRetry={handleRetry}
          onAsk={handleAsk}
          onBack={handleBack}
          showingStaffLanguage={showingStaffLanguage}
          onToggleStaffLanguage={() => setShowingStaffLanguage((current) => !current)}
        />
      ) : (
        <>
          <MatchHeader
            venueId={prefs.venueId}
            languageCode={prefs.languageCode}
            kickoffISO={prefs.kickoffISO}
            onChangeMatch={onChangeMatch}
          />
          <PromptChips languageCode={prefs.languageCode} onSelect={handleAsk} />
          <ChatInput languageCode={prefs.languageCode} onSubmit={handleAsk} />
          <SessionCounter languageCode={prefs.languageCode} count={sessionCount} />
        </>
      )}
      <BottomNav venueId={prefs.venueId} languageCode={prefs.languageCode} />
    </main>
  )
}
