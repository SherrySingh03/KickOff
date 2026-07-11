import { describe, it, expect, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { RtlSync } from '@/components/RtlSync'
import { savePrefs } from '@/lib/storage'

describe('RtlSync', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
  })

  it('sets dir="rtl" and lang="ar" when the saved preference is Arabic', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'ar', fixtureId: 'metlife:2026-07-19' })
    render(<RtlSync />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('leaves the default ltr/en in place when no preference is saved', () => {
    render(<RtlSync />)
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
  })
})
