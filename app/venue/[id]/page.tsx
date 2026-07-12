'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { getVenue } from '@/lib/venueLookup'
import { RouteList } from '@/components/RouteList'
import { DisclosureCard } from '@/components/DisclosureCard'
import { BottomNav } from '@/components/BottomNav'
import { getPrefs } from '@/lib/storage'
import { getUiStrings, formatUiString } from '@/i18n/ui-strings'

const VenueMap = dynamic(() => import('@/components/VenueMap').then((mod) => mod.VenueMap), {
  ssr: false,
})

export default function VenueGuidePage() {
  const params = useParams<{ id: string }>()
  const [mounted, setMounted] = useState(false)
  const [languageCode, setLanguageCode] = useState('en')

  useEffect(() => {
    setLanguageCode(getPrefs()?.languageCode ?? 'en')
    setMounted(true)
  }, [])

  if (!mounted) return null

  const venue = getVenue(params.id)
  const strings = getUiStrings(languageCode)

  if (!venue) {
    return (
      <main className="mx-auto max-w-[520px] px-6 py-12 pb-24">
        <p className="text-ink-muted">{strings.venueGuideNotFound}</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-[520px] px-6 py-8 pb-24">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{venue.name}</h1>
      <div className="mt-4 overflow-hidden rounded-xl border border-line shadow-card">
        <VenueMap venue={venue} languageCode={languageCode} />
      </div>

      <div className="mt-6 space-y-2.5">
        <DisclosureCard icon="parking" title={strings.venueGuideParkingHeading} summary={venue.parking.note}>
          <p className="text-sm leading-relaxed text-ink">{venue.parking.note}</p>
        </DisclosureCard>

        <DisclosureCard
          icon="backpack"
          title={strings.venueGuideBringHeading}
          summary={venue.permittedNotes[0] ?? venue.prohibitedItems[0] ?? ''}
        >
          <ul className="space-y-1.5 text-sm leading-relaxed text-ink">
            {venue.prohibitedItems.map((item) => (
              <li key={item} className="text-ink-muted">
                {formatUiString(strings.venueGuideNotPermittedPrefix, { item })}
              </li>
            ))}
            {venue.permittedNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </DisclosureCard>

        <DisclosureCard
          icon="accessible"
          title={strings.venueGuideAccessibilityHeading}
          summary={venue.accessibility[0] ?? ''}
        >
          <ul className="space-y-1.5 text-sm leading-relaxed text-ink">
            {venue.accessibility.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </DisclosureCard>
      </div>

      <div className="mt-6">
        <RouteList venue={venue} languageCode={languageCode} />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 shadow-footer">
        <BottomNav venueId={venue.id} languageCode={languageCode} />
      </div>
    </main>
  )
}
