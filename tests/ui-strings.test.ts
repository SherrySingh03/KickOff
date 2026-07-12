import { describe, it, expect } from 'vitest'
import { uiStrings, getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { languages } from '@/data/languages'

describe('ui-strings', () => {
  it('has a translation entry for every supported language', () => {
    for (const lang of languages) {
      expect(uiStrings[lang.code]).toBeDefined()
    }
  })

  it('has the same set of keys for every language', () => {
    const referenceKeys = Object.keys(uiStrings.en!).sort()
    for (const code of Object.keys(uiStrings)) {
      expect(Object.keys(uiStrings[code]!).sort()).toEqual(referenceKeys)
    }
  })

  it('falls back to English for an unknown language code', () => {
    expect(getUiStrings('xx')).toEqual(uiStrings.en!)
  })

  it('formatUiString interpolates tokens', () => {
    expect(formatUiString('{count} things', { count: 3 })).toBe('3 things')
  })
})
