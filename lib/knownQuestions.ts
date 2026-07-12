import type { UiStrings } from '@/i18n/ui-strings'
import type { IconName } from '@/components/Icon'

export const KNOWN_QUESTION_KEYS = ['transit', 'bring', 'leaveTime', 'return'] as const
export type KnownQuestionKey = (typeof KNOWN_QUESTION_KEYS)[number]

export interface KnownQuestion {
  key: KnownQuestionKey
  text: string
  icon: IconName
}

export function getKnownQuestions(strings: UiStrings): KnownQuestion[] {
  return [
    { key: 'transit', text: strings.promptChipTransit, icon: 'bus' },
    { key: 'bring', text: strings.promptChipBring, icon: 'backpack' },
    { key: 'leaveTime', text: strings.promptChipLeaveTime, icon: 'schedule' },
    { key: 'return', text: strings.promptChipReturn, icon: 'uTurn' },
  ]
}

export function matchKnownQuestion(question: string, strings: UiStrings): KnownQuestion | undefined {
  return getKnownQuestions(strings).find((q) => q.text === question)
}

export function matchKnownQuestionKey(question: string, strings: UiStrings): KnownQuestionKey | undefined {
  return matchKnownQuestion(question, strings)?.key
}

export function isKnownQuestionKey(value: unknown): value is KnownQuestionKey {
  return typeof value === 'string' && (KNOWN_QUESTION_KEYS as readonly string[]).includes(value)
}
