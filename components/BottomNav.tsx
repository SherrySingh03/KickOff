'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getUiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'

interface BottomNavProps {
  venueId: string
  languageCode: string
}

export function BottomNav({ venueId, languageCode }: BottomNavProps) {
  const pathname = usePathname()
  const strings = getUiStrings(languageCode)
  const isHome = pathname === '/'
  const isVenue = pathname?.startsWith('/venue') ?? false

  return (
    <nav
      aria-label={strings.bottomNavAriaLabel}
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <Link
        href="/"
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 ${isHome ? 'text-pine' : 'text-ink-muted'}`}
      >
        <Icon name="home" size={23} />
        <span className="text-[11px] font-medium">{strings.navHomeLabel}</span>
      </Link>
      <Link
        href={`/venue/${venueId}`}
        className={`flex flex-1 flex-col items-center gap-1 py-2.5 ${isVenue ? 'text-pine' : 'text-ink-muted'}`}
      >
        <Icon name="map" size={23} />
        <span className="text-[11px] font-medium">{strings.navVenueLabel}</span>
      </Link>
    </nav>
  )
}
