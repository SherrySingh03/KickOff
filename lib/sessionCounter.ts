const STORAGE_KEY = 'kickoff:session-question-count'

let memoryFallback = 0

export function getSessionCount(): number {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    return raw ? Number(raw) : 0
  } catch {
    return memoryFallback
  }
}

export function incrementSessionCount(): number {
  const next = getSessionCount() + 1
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(next))
  } catch {
    memoryFallback = next
  }
  return next
}
