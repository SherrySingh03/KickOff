'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'

interface SessionCounterProps {
  languageCode: string
  count: number
}

export function SessionCounter({ languageCode, count }: SessionCounterProps) {
  const strings = getUiStrings(languageCode)
  if (count === 0) return null
  return (
    <p role="status" className="text-center text-xs text-ink-muted">
      {formatUiString(strings.sessionCounter, { count })}
    </p>
  )
}
