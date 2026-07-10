import { describe, it, expect } from 'vitest'
import { getUiStrings } from '@/i18n/ui-strings'
import { getKnownQuestions, matchKnownQuestionKey, isKnownQuestionKey } from '@/lib/knownQuestions'

describe('knownQuestions', () => {
  it('matches the transit question in English', () => {
    const strings = getUiStrings('en')
    expect(matchKnownQuestionKey('How do I get there?', strings)).toBe('transit')
  })

  it('matches the bring question in Spanish', () => {
    const strings = getUiStrings('es')
    expect(matchKnownQuestionKey('¿Qué puedo llevar?', strings)).toBe('bring')
  })

  it('returns undefined for a free-typed question that matches none of the 4 known ones', () => {
    const strings = getUiStrings('en')
    expect(matchKnownQuestionKey('Is there a cash machine nearby?', strings)).toBeUndefined()
  })

  it('returns all 4 known questions for a language', () => {
    const strings = getUiStrings('fr')
    expect(getKnownQuestions(strings)).toHaveLength(4)
    expect(getKnownQuestions(strings).map((q) => q.key)).toEqual(['transit', 'bring', 'leaveTime', 'return'])
  })

  it('validates known question keys', () => {
    expect(isKnownQuestionKey('transit')).toBe(true)
    expect(isKnownQuestionKey('nonsense')).toBe(false)
    expect(isKnownQuestionKey(undefined)).toBe(false)
  })
})
