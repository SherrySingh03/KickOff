'use client'

import { Icon } from './Icon'
import type { VisualAssistResult } from '@/lib/assist'

interface VisualAnswerBodyProps {
  result: VisualAssistResult
  showingStaffLanguage: boolean
}

const STATUS_COLOR: Record<'ok' | 'warn' | 'neutral', string> = {
  ok: 'text-pine',
  warn: 'text-amber',
  neutral: 'text-ink-muted',
}

export function VisualAnswerBody({ result, showingStaffLanguage }: VisualAnswerBodyProps) {
  const title = showingStaffLanguage ? result.titleInStaffLanguage : result.titleInFanLanguage
  const intro = showingStaffLanguage ? result.introInStaffLanguage : result.introInFanLanguage

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-base leading-relaxed text-ink">{intro}</p>
      <ol className="mt-4 space-y-3">
        {result.steps.map((step, index) => {
          const label = showingStaffLanguage ? step.labelInStaffLanguage : step.labelInFanLanguage
          const meta = showingStaffLanguage ? step.metaInStaffLanguage : step.metaInFanLanguage
          const colorClass = STATUS_COLOR[step.status ?? 'neutral']
          return (
            <li key={index} className="flex items-start gap-3">
              <Icon name={step.iconType} size={20} className={`mt-0.5 shrink-0 ${colorClass}`} />
              <div className="flex-1">
                <p className="text-sm font-medium text-ink">{label}</p>
                {meta && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">{meta}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
