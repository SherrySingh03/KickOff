'use client'

import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import 'leaflet/dist/leaflet.css'
import type { Venue } from '@/types'
import { getUiStrings, formatUiString } from '@/i18n/ui-strings'

interface VenueMapProps {
  venue: Venue
  languageCode: string
}

export function VenueMap({ venue, languageCode }: VenueMapProps) {
  const strings = getUiStrings(languageCode)
  useEffect(() => {
    delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: markerIcon2x.src,
      iconUrl: markerIcon.src,
      shadowUrl: markerShadow.src,
    })
  }, [])

  const primaryTransitPoint = venue.transit.find(
    (option) => option.lat !== undefined && option.lng !== undefined
  )
  const routeLine: [number, number][] =
    primaryTransitPoint?.lat !== undefined && primaryTransitPoint?.lng !== undefined
      ? [
          [primaryTransitPoint.lat, primaryTransitPoint.lng],
          [venue.lat, venue.lng],
        ]
      : []

  return (
    <MapContainer
      center={[venue.lat, venue.lng]}
      zoom={15}
      style={{ height: '320px', width: '100%' }}
      aria-label={formatUiString(strings.venueMapAriaLabel, { venue: venue.name })}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Marker position={[venue.lat, venue.lng]}>
        <Popup>{venue.name}</Popup>
      </Marker>
      {venue.gates.map((gate) => (
        <Marker key={gate.id} position={[gate.lat, gate.lng]}>
          <Popup>{gate.label}</Popup>
        </Marker>
      ))}
      {routeLine.length > 0 && <Polyline positions={routeLine} />}
    </MapContainer>
  )
}
