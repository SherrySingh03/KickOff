'use client'

import { languages } from '@/data/languages'
import { getUiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'

interface LanguagePickerProps {
  value: string
  onChange: (code: string) => void
}

export function LanguagePicker({ value, onChange }: LanguagePickerProps) {
  const strings = getUiStrings(value)

  return (
    <fieldset>
      <legend className="sr-only">{strings.setupLanguagePrompt}</legend>
      <div role="radiogroup" aria-label={strings.ariaLanguageGroup} className="grid grid-cols-2 gap-2">
        {languages.map((language) => {
          const selected = language.code === value
          return (
            <button
              key={language.code}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(language.code)}
              className={`flex items-center justify-between gap-2 rounded-sm border px-3.5 py-3 text-left transition-colors ${
                selected ? 'border-pine bg-pine text-on-dark' : 'border-line bg-surface text-ink hover:border-pine/50'
              }`}
            >
              <span className="text-base font-semibold">{language.label}</span>
              {selected && <Icon name="checkCircle" size={20} />}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
