import { describe, it, expect } from 'vitest'
import { hashQuestion, isValidAssistResult } from '@/lib/assist'

describe('assist helpers', () => {
  it('produces the same hash for equivalent questions regardless of case/whitespace', () => {
    const a = hashQuestion('How do I get there?', 'metlife', 'en')
    const b = hashQuestion('  HOW DO I GET THERE?  ', 'metlife', 'en')
    expect(a).toBe(b)
  })

  it('produces different hashes for different venues or languages', () => {
    const a = hashQuestion('How do I get there?', 'metlife', 'en')
    const b = hashQuestion('How do I get there?', 'azteca', 'en')
    const c = hashQuestion('How do I get there?', 'metlife', 'es')
    expect(a).not.toBe(b)
    expect(a).not.toBe(c)
  })

  it('validates a well-formed prose result', () => {
    expect(
      isValidAssistResult({
        format: 'prose',
        questionInStaffLanguage: '¿Cómo llego?',
        answerInFanLanguage: 'x',
        answerInStaffLanguage: 'y',
        grounded: true,
      })
    ).toBe(true)
  })

  it('validates a well-formed visual result', () => {
    expect(
      isValidAssistResult({
        format: 'visual',
        questionInStaffLanguage: '¿Cómo llego?',
        titleInFanLanguage: 'Getting to MetLife Stadium',
        titleInStaffLanguage: 'Getting to MetLife Stadium',
        introInFanLanguage: 'Take the rail line.',
        introInStaffLanguage: 'Take the rail line.',
        steps: [
          { iconType: 'train', labelInFanLanguage: 'Ride the rail line', labelInStaffLanguage: 'Ride the rail line' },
        ],
        grounded: true,
      })
    ).toBe(true)
  })

  it('rejects a result missing questionInStaffLanguage', () => {
    expect(
      isValidAssistResult({
        format: 'prose',
        answerInFanLanguage: 'x',
        answerInStaffLanguage: 'y',
        grounded: true,
      })
    ).toBe(false)
  })

  it('rejects a result with no recognized format', () => {
    expect(isValidAssistResult({ answerInFanLanguage: 'x' })).toBe(false)
    expect(isValidAssistResult(null)).toBe(false)
    expect(isValidAssistResult('not an object')).toBe(false)
  })

  it('rejects a prose-format result missing a required field', () => {
    expect(isValidAssistResult({ format: 'prose', answerInFanLanguage: 'x' })).toBe(false)
  })

  it('rejects a visual-format result missing a required field', () => {
    expect(
      isValidAssistResult({
        format: 'visual',
        titleInFanLanguage: 'x',
        titleInStaffLanguage: 'y',
        introInFanLanguage: 'z',
        grounded: true,
        // missing introInStaffLanguage and steps
      })
    ).toBe(false)
  })
})
