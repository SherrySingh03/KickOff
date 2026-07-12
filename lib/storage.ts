import type { FanPrefs } from '@/types'

const STORAGE_KEY = 'kickoff:fan-prefs'

let memoryFallback: FanPrefs | null = null

export function savePrefs(prefs: FanPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    memoryFallback = prefs
  }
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
}
