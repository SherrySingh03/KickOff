import { describe, it, expect } from 'vitest'
import { languages, getLanguage } from '@/data/languages'

describe('languages', () => {
  it('has exactly 8 supported languages', () => {
    expect(languages).toHaveLength(8)
  })

  it('has unique codes', () => {
    const codes = languages.map((l) => l.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('marks only Arabic as rtl', () => {
    const rtlCodes = languages.filter((l) => l.rtl).map((l) => l.code)
    expect(rtlCodes).toEqual(['ar'])
  })

  it('getLanguage resolves a known code and returns undefined for unknown', () => {
    expect(getLanguage('fr')?.label).toBe('Français')
    expect(getLanguage('xx')).toBeUndefined()
  })
})
