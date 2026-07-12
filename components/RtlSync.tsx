'use client'

import { useEffect } from 'react'
import { getPrefs } from '@/lib/storage'
import { getLanguage } from '@/data/languages'

export function syncDocumentLanguage(languageCode: string): void {
  const language = getLanguage(languageCode)
  if (!language) return
  document.documentElement.lang = language.code
  document.documentElement.dir = language.rtl ? 'rtl' : 'ltr'
}

export function RtlSync() {
  useEffect(() => {
    const prefs = getPrefs()
    if (!prefs) return
    syncDocumentLanguage(prefs.languageCode)
  }, [])

  return null
}
