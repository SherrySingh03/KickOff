import { describe, it, expect } from 'vitest'
import { truncateForSummary } from '@/lib/textSummary'

describe('truncateForSummary', () => {
  it('returns the text unchanged when it is already within the limit', () => {
    expect(truncateForSummary('Short note.', 60)).toBe('Short note.')
  })

  it('truncates longer text and appends an ellipsis', () => {
    const long = 'Direct ramp access from the Estadio Azteca light rail station platform into the venue concourse.'
    const result = truncateForSummary(long, 60)
    expect(result.length).toBeLessThanOrEqual(61)
    expect(result.endsWith('…')).toBe(true)
    expect(result).not.toBe(long)
  })

  it('breaks at the nearest earlier word boundary instead of mid-word', () => {
    const result = truncateForSummary('one two three four five six seven eight nine ten', 20)
    expect(result).toBe('one two three four…')
  })
})
