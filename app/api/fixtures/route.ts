import { NextResponse } from 'next/server'
import { resolveFixtures, type RawMatch, type RawStadium } from '@/lib/fixtureData'

export const runtime = 'edge'

const MATCHES_URL = 'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json'
const STADIUMS_URL = 'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.stadiums.json'

export async function GET() {
  try {
    const [matchesRes, stadiumsRes] = await Promise.all([
      fetch(MATCHES_URL, { next: { revalidate: 3600 } }),
      fetch(STADIUMS_URL, { next: { revalidate: 3600 } }),
    ])

    if (!matchesRes.ok || !stadiumsRes.ok) {
      return NextResponse.json({ error: 'Fixtures unavailable' }, { status: 502 })
    }

    const matchesData = (await matchesRes.json()) as { matches?: RawMatch[] }
    const stadiumsData = (await stadiumsRes.json()) as { stadiums?: RawStadium[] }

    if (!Array.isArray(matchesData.matches) || !Array.isArray(stadiumsData.stadiums)) {
      return NextResponse.json({ error: 'Fixtures unavailable' }, { status: 502 })
    }

    const fixtures = resolveFixtures(matchesData.matches, stadiumsData.stadiums)
    return NextResponse.json(fixtures, { status: 200 })
  } catch {
    return NextResponse.json({ error: 'Fixtures unavailable' }, { status: 502 })
  }
}
