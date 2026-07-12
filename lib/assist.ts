import type { KnownQuestionKey } from './knownQuestions'
import type { VisualAnswerIconType } from './visualAnswer'

export interface ProseAssistResult {
  format: 'prose'
  questionInStaffLanguage: string
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
}

export interface VisualAnswerStep {
  iconType: VisualAnswerIconType
  labelInFanLanguage: string
  labelInStaffLanguage: string
  metaInFanLanguage?: string
  metaInStaffLanguage?: string
  status?: 'ok' | 'warn'
}

export interface VisualAssistResult {
  format: 'visual'
  questionInStaffLanguage: string
  titleInFanLanguage: string
  titleInStaffLanguage: string
  introInFanLanguage: string
  introInStaffLanguage: string
  steps: VisualAnswerStep[]
  grounded: boolean
}

export type AssistResult = ProseAssistResult | VisualAssistResult

export function hashQuestion(question: string, venueId: string, languageCode: string): string {
  const input = `${venueId}::${languageCode}::${question.trim().toLowerCase()}`
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return hash.toString(36)
}

export function isValidProseResult(candidate: Record<string, unknown>): candidate is {
  questionInStaffLanguage: string
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
} {
  return (
    typeof candidate.questionInStaffLanguage === 'string' &&
    typeof candidate.answerInFanLanguage === 'string' &&
    typeof candidate.answerInStaffLanguage === 'string' &&
    typeof candidate.grounded === 'boolean'
  )
}

export function isValidVisualResult(candidate: Record<string, unknown>): candidate is {
  questionInStaffLanguage: string
  titleInFanLanguage: string
  titleInStaffLanguage: string
  introInFanLanguage: string
  introInStaffLanguage: string
  steps: unknown[]
  grounded: boolean
} {
  return (
    typeof candidate.questionInStaffLanguage === 'string' &&
    typeof candidate.titleInFanLanguage === 'string' &&
    typeof candidate.titleInStaffLanguage === 'string' &&
    typeof candidate.introInFanLanguage === 'string' &&
    typeof candidate.introInStaffLanguage === 'string' &&
    Array.isArray(candidate.steps) &&
    typeof candidate.grounded === 'boolean'
  )
}

export function isValidAssistResult(value: unknown): value is AssistResult {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  if (candidate.format === 'prose') return isValidProseResult(candidate)
  if (candidate.format === 'visual') return isValidVisualResult(candidate)
  return false
}

const cache = new Map<string, AssistResult>()

export async function askAssistant(
  question: string,
  venueId: string,
  languageCode: string,
  questionKey?: KnownQuestionKey
): Promise<AssistResult> {
  const cacheKey = hashQuestion(question, venueId, languageCode)
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const response = await fetch('/api/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, languageCode, venueId, questionKey }),
  })

  if (!response.ok) {
    throw new Error('assistant unavailable')
  }

  const json: unknown = await response.json()
  if (!isValidAssistResult(json)) {
    throw new Error('assistant returned an invalid response')
  }

  cache.set(cacheKey, json)
  return json
}
