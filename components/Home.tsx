'use client'

import { useEffect, useState } from 'react'
import type { FanPrefs, Fixture } from '@/types'
import { MatchHeader } from './MatchHeader'
import { PromptChips } from './PromptChips'
import { ChatInput } from './ChatInput'
import { AnswerScreen } from './AnswerScreen'
import { VolunteerModeScreen } from './VolunteerModeScreen'
import { SessionCounter } from './SessionCounter'
import { BottomNav } from './BottomNav'
import { askAssistant, type AssistResult } from '@/lib/assist'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'
import { getUiStrings } from '@/i18n/ui-strings'
import { matchKnownQuestionKey } from '@/lib/knownQuestions'
import { getFixtures, getFixtureById } from '@/lib/fixtures'
import { getStaffLanguageForVenue } from '@/lib/venueLookup'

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
  const [volunteerModeOpen, setVolunteerModeOpen] = useState(false)
  const [fixture, setFixture] = useState<Fixture | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    getFixtures().then((fixtures) => {
      if (!cancelled) setFixture(getFixtureById(fixtures, prefs.fixtureId))
    })
    return () => {
      cancelled = true
    }
  }, [prefs.fixtureId])

  const kickoffISO = fixture?.status === 'upcoming' ? fixture.kickoffISO : undefined

  async function handleAsk(question: string) {
    setActiveQuestion(question)
    setError(false)
    setResult(null)
    setIsLoading(true)
    setVolunteerModeOpen(false)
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
    setVolunteerModeOpen(false)
  }

  return (
    <main
      className={`mx-auto flex max-w-[520px] flex-col gap-4 px-5 py-6 ${activeQuestion ? 'pb-24' : 'pb-40'}`}
    >
      {activeQuestion ? (
        <AnswerScreen
          languageCode={prefs.languageCode}
          venueId={prefs.venueId}
          kickoffISO={kickoffISO}
          question={activeQuestion}
          result={result}
          error={error}
          isLoading={isLoading}
          onRetry={handleRetry}
          onAsk={handleAsk}
          onBack={handleBack}
          onOpenVolunteerMode={() => setVolunteerModeOpen(true)}
        />
      ) : (
        <>
          <MatchHeader
            venueId={prefs.venueId}
            languageCode={prefs.languageCode}
            fixture={fixture}
            onChangeMatch={onChangeMatch}
          />
          <PromptChips languageCode={prefs.languageCode} onSelect={handleAsk} />
          <SessionCounter languageCode={prefs.languageCode} count={sessionCount} />
        </>
      )}
      <div className="fixed inset-x-0 bottom-0 z-10 space-y-2 bg-paper pt-2 shadow-footer">
        {!activeQuestion && (
          <div className="px-5">
            <ChatInput languageCode={prefs.languageCode} onSubmit={handleAsk} />
          </div>
        )}
        <BottomNav venueId={prefs.venueId} languageCode={prefs.languageCode} />
      </div>

      {volunteerModeOpen && result && (
        <VolunteerModeScreen
          fanLanguageCode={prefs.languageCode}
          staffLanguageCode={getStaffLanguageForVenue(prefs.venueId)}
          venueId={prefs.venueId}
          kickoffISO={kickoffISO}
          result={result}
          onClose={() => setVolunteerModeOpen(false)}
        />
      )}
    </main>
  )
}
