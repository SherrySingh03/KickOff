import type { WeatherCondition } from '@/app/api/weather/route'

export interface WeatherResult {
  temperatureC: number
  condition: WeatherCondition
}

const CONDITIONS: WeatherCondition[] = [
  'clear',
  'partlyCloudy',
  'cloudy',
  'fog',
  'drizzle',
  'rain',
  'snow',
  'thunderstorm',
]

const CACHE_TTL_MS = 15 * 60 * 1000

interface CachedWeather {
  result: WeatherResult
  cachedAt: number
}

function cacheKey(venueId: string): string {
  return `kickoff:weather:${venueId}`
}

function readCache(venueId: string): WeatherResult | undefined {
  try {
    const raw = sessionStorage.getItem(cacheKey(venueId))
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as Partial<CachedWeather>
    if (typeof parsed.cachedAt !== 'number' || !isValidWeatherResult(parsed.result)) return undefined
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) return undefined
    return parsed.result
  } catch {
    return undefined
  }
}

function writeCache(venueId: string, result: WeatherResult): void {
  try {
    const entry: CachedWeather = { result, cachedAt: Date.now() }
    sessionStorage.setItem(cacheKey(venueId), JSON.stringify(entry))
  } catch {
    // sessionStorage unavailable or full — caching is a best-effort optimization, not required for correctness
  }
}

export function isValidWeatherResult(value: unknown): value is WeatherResult {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.temperatureC === 'number' &&
    typeof candidate.condition === 'string' &&
    CONDITIONS.includes(candidate.condition as WeatherCondition)
  )
}

export async function getWeather(venueId: string): Promise<WeatherResult | undefined> {
  const cached = readCache(venueId)
  if (cached) return cached

  try {
    const response = await fetch(`/api/weather?venueId=${encodeURIComponent(venueId)}`)
    if (!response.ok) return undefined
    const json: unknown = await response.json()
    if (!isValidWeatherResult(json)) return undefined
    writeCache(venueId, json)
    return json
  } catch {
    return undefined
  }
}
