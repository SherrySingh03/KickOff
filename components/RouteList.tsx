import type { Venue } from '@/types'
import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { DisclosureCard } from './DisclosureCard'
import { truncateForSummary } from '@/lib/textSummary'

interface RouteListProps {
  venue: Venue
  languageCode: string
}

export function RouteList({ venue, languageCode }: RouteListProps) {
  const strings = getUiStrings(languageCode)

  return (
    <section
      aria-label={formatUiString(strings.routeListAriaLabel, { venue: venue.name })}
      className="space-y-5"
    >
      <div>
        <h2 className="mb-2.5 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          {strings.routeListTransitHeading}
        </h2>
        <ul className="space-y-2">
          {venue.transit.map((option) => (
            <li key={`${option.mode}-${option.label}`}>
              <DisclosureCard
                icon={option.mode === 'bus' ? 'bus' : 'train'}
                iconClassName="text-sky"
                title={option.label}
                summary={`${option.fromPoint} → ${option.toPoint}`}
              >
                <p className="text-sm leading-relaxed text-ink-muted">{option.note}</p>
              </DisclosureCard>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-2.5 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          {strings.routeListGatesHeading}
        </h2>
        <ul className="space-y-2">
          {venue.gates.map((gate) => (
            <li key={gate.id}>
              <DisclosureCard icon="gate" iconClassName="text-pine" title={gate.label} summary={truncateForSummary(gate.note)}>
                <p className="text-sm leading-relaxed text-ink-muted">{gate.note}</p>
              </DisclosureCard>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
