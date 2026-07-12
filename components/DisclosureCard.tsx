'use client'

import { useId, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface DisclosureCardProps {
  icon: IconName
  iconClassName?: string
  title: string
  summary: string
  children: ReactNode
}

export function DisclosureCard({ icon, iconClassName, title, summary, children }: DisclosureCardProps) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((current) => !current)}
        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left"
      >
        <Icon name={icon} size={22} className={`shrink-0 ${iconClassName ?? 'text-pine'}`} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block truncate text-sm text-ink-muted">{summary}</span>
        </span>
        <Icon
          name="chevronRight"
          size={20}
          className={`shrink-0 text-disabled transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
      </button>
      {expanded && (
        <div id={contentId} className="border-t border-line px-4 py-3.5">
          {children}
        </div>
      )}
    </div>
  )
}
