import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getWeather } from '@/lib/weather'

describe('getWeather caching', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ temperatureC: 18, condition: 'clear' }),
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('fetches from the network on the first call', async () => {
    const result = await getWeather('metlife')
    expect(result).toEqual({ temperatureC: 18, condition: 'clear' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('serves the cached result on a second call within the TTL, without refetching', async () => {
    await getWeather('metlife')
    const result = await getWeather('metlife')
    expect(result).toEqual({ temperatureC: 18, condition: 'clear' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('refetches once the cache entry is older than 15 minutes', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-11T12:00:00Z'))
    await getWeather('metlife')

    vi.setSystemTime(new Date('2026-07-11T12:16:00Z'))
    await getWeather('metlife')

    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('caches each venue independently', async () => {
    await getWeather('metlife')
    await getWeather('azteca')
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
