import type { Language } from '@/types'

export const languages: Language[] = [
  { code: 'en', label: 'English', rtl: false },
  { code: 'es', label: 'Español', rtl: false },
  { code: 'pt', label: 'Português', rtl: false },
  { code: 'fr', label: 'Français', rtl: false },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'de', label: 'Deutsch', rtl: false },
  { code: 'ja', label: '日本語', rtl: false },
  { code: 'ko', label: '한국어', rtl: false },
]

const LANGUAGE_BY_CODE = new Map(languages.map((l) => [l.code, l]))

export function getLanguage(code: string): Language | undefined {
  return LANGUAGE_BY_CODE.get(code)
}
