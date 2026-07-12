'use client'

import { useState, type FormEvent } from 'react'
import { getUiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'

interface ChatInputProps {
  languageCode: string
  onSubmit: (question: string) => void
  placeholder?: string
}

export function ChatInput({ languageCode, onSubmit, placeholder }: ChatInputProps) {
  const [value, setValue] = useState('')
  const strings = getUiStrings(languageCode)
  const placeholderText = placeholder ?? strings.chatPlaceholder

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
    setValue('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-3 rounded-xl border-[1.5px] border-line bg-surface px-4 py-3 shadow-[0_4px_14px_-8px_rgba(23,48,42,0.2)]"
    >
      <Icon name="sparkle" size={20} className="shrink-0 text-pine" />
      <label htmlFor="chat-input" className="sr-only">
        {placeholderText}
      </label>
      <input
        id="chat-input"
        type="text"
        value={value}
        placeholder={placeholderText}
        onChange={(event) => setValue(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none"
      />
      <button type="submit" className="shrink-0 rounded-full bg-pine px-4 py-1.5 text-sm font-semibold text-on-dark">
        {strings.chatSend}
      </button>
      <Icon name="mic" size={20} className="shrink-0 text-ink-muted" />
    </form>
  )
}
