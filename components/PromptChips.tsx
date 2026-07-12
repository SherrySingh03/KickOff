'use client'

import { getUiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'
import { getKnownQuestions } from '@/lib/knownQuestions'

interface PromptChipsProps {
  languageCode: string
  onSelect: (question: string) => void
}

export function PromptChips({ languageCode, onSelect }: PromptChipsProps) {
  const strings = getUiStrings(languageCode)
  const chips = getKnownQuestions(strings)

  return (
    <nav aria-label={strings.promptChipsAriaLabel}>
      <ul className="space-y-2">
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              onClick={() => onSelect(chip.text)}
              className="flex w-full items-center gap-3.5 rounded-lg border border-line bg-surface px-4 py-3.5 text-left shadow-card transition-colors hover:border-pine/40"
            >
              <Icon name={chip.icon} size={22} className="shrink-0 text-pine" />
              <span className="flex-1 text-base font-medium text-ink">{chip.text}</span>
              <Icon name="chevronRight" size={20} className="shrink-0 text-disabled" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
