import type { WeatherCondition } from '@/app/api/weather/route'
import { createSessionCache } from './sessionCache'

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

const cache = createSessionCache<WeatherResult>(15 * 60 * 1000)

function cacheKey(venueId: string): string {
  return `kickoff:weather:${venueId}`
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
  const cached = cache.read(cacheKey(venueId), isValidWeatherResult)
  if (cached) return cached

  try {
    const response = await fetch(`/api/weather?venueId=${encodeURIComponent(venueId)}`)
    if (!response.ok) return undefined
    const json: unknown = await response.json()
    if (!isValidWeatherResult(json)) return undefined
    cache.write(cacheKey(venueId), json)
    return json
  } catch {
    return undefined
  }
}
