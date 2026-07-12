import { NextRequest, NextResponse } from 'next/server'
import { getVenue } from '@/lib/venueLookup'

export const runtime = 'edge'

export type WeatherCondition =
  | 'clear'
  | 'partlyCloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm'

interface WeatherResponseBody {
  temperatureC: number
  condition: WeatherCondition
}

function conditionFromWmoCode(code: number): WeatherCondition {
  if (code === 0) return 'clear'
  if (code === 1 || code === 2) return 'partlyCloudy'
  if (code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95 && code <= 99) return 'thunderstorm'
  return 'cloudy'
}

export async function GET(request: NextRequest) {
  const venueId = request.nextUrl.searchParams.get('venueId')
  if (!venueId) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const venue = getVenue(venueId)
  if (!venue) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${venue.lat}&longitude=${venue.lng}&current=temperature_2m,weather_code`
    const upstream = await fetch(url)
    if (!upstream.ok) {
      return NextResponse.json({ error: 'Weather unavailable' }, { status: 502 })
    }

    const data = (await upstream.json()) as {
      current?: { temperature_2m?: number; weather_code?: number }
    }
    const temperatureC = data.current?.temperature_2m
    const weatherCode = data.current?.weather_code
    if (typeof temperatureC !== 'number' || typeof weatherCode !== 'number') {
      return NextResponse.json({ error: 'Weather unavailable' }, { status: 502 })
    }

    const responseBody: WeatherResponseBody = {
      temperatureC,
      condition: conditionFromWmoCode(weatherCode),
    }
    return NextResponse.json(responseBody, { status: 200 })
  } catch {
    return NextResponse.json({ error: 'Weather unavailable' }, { status: 502 })
  }
}
