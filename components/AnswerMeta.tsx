import { formatUiString, type UiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'
import type { LeaveByResult } from '@/lib/timing'
import type { Venue } from '@/types'

interface AnswerMetaProps {
  leaveBy?: LeaveByResult
  venue?: Venue
  grounded: boolean
  strings: UiStrings
  languageCode: string
}

export function AnswerMeta({ leaveBy, venue, grounded, strings, languageCode }: AnswerMetaProps) {
  return (
    <>
      {leaveBy && (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-amber-tint px-3.5 py-2.5">
          <Icon name="schedule" size={18} className="shrink-0 text-amber" />
          <span className="text-sm font-medium text-amber-tint-ink">
            {formatUiString(strings.answerLeaveByChip, {
              time: new Date(leaveBy.leaveByISO).toLocaleTimeString(languageCode, {
                hour: 'numeric',
                minute: '2-digit',
                timeZone: venue?.timezone,
              }),
            })}
          </span>
        </div>
      )}

      {grounded && venue && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <Icon name="verified" size={14} className="shrink-0 text-pine" />
          {formatUiString(strings.answerSourceNote, { venue: venue.name })}
        </p>
      )}
    </>
  )
}
