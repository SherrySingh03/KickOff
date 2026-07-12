interface CacheEntry<T> {
  value: T
  cachedAt: number
}

export function createSessionCache<T>(ttlMs: number) {
  function read(key: string, isValid: (value: unknown) => value is T): T | undefined {
    try {
      const raw = sessionStorage.getItem(key)
      if (!raw) return undefined
      const parsed = JSON.parse(raw) as Partial<CacheEntry<unknown>>
      if (typeof parsed.cachedAt !== 'number' || !isValid(parsed.value)) return undefined
      if (Date.now() - parsed.cachedAt > ttlMs) return undefined
      return parsed.value
    } catch {
      return undefined
    }
  }

  function write(key: string, value: T): void {
    try {
      const entry: CacheEntry<T> = { value, cachedAt: Date.now() }
      sessionStorage.setItem(key, JSON.stringify(entry))
    } catch {
      // sessionStorage unavailable or full — caching is a best-effort optimization, not required for correctness
    }
  }

  return { read, write }
}
