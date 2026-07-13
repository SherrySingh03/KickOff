import type { FanPrefs } from '@/types'

const STORAGE_KEY = 'kickoff:fan-prefs'

// Mirrors just the language code into a cookie so app/layout.tsx (a Server
// Component, which can't read localStorage) can render the correct initial
// lang/dir before the first byte ships, instead of flashing LTR and
// correcting client-side. localStorage remains the source of truth for
// everything else — this cookie carries no venue/fixture data.
export const LANG_COOKIE_NAME = 'kickoff-lang'
const LANG_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

let memoryFallback: FanPrefs | null = null

export function savePrefs(prefs: FanPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    memoryFallback = prefs
  }
  document.cookie = `${LANG_COOKIE_NAME}=${prefs.languageCode}; Max-Age=${LANG_COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax`
}

export function getPrefs(): FanPrefs | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as FanPrefs) : null
  } catch {
    return memoryFallback
  }
}

export function clearPrefs(): void {
  memoryFallback = null
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // already cleared in memory
  }
  document.cookie = `${LANG_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax`
}
