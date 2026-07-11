import { describe, it, expect } from 'vitest'
import { getUiStrings } from '@/i18n/ui-strings'
import { formatRoundLabel } from '@/lib/roundLabels'

describe('formatRoundLabel', () => {
  it('formats a numbered matchday round', () => {
    const strings = getUiStrings('en')
    expect(formatRoundLabel('Matchday 1', strings)).toBe('Matchday 1')
    expect(formatRoundLabel('Matchday 17', strings)).toBe('Matchday 17')
  })

  it('formats known knockout round names', () => {
    const strings = getUiStrings('en')
    expect(formatRoundLabel('Round of 32', strings)).toBe('Round of 32')
    expect(formatRoundLabel('Round of 16', strings)).toBe('Round of 16')
    expect(formatRoundLabel('Quarter-final', strings)).toBe('Quarter-final')
    expect(formatRoundLabel('Semi-final', strings)).toBe('Semi-final')
    expect(formatRoundLabel('Match for third place', strings)).toBe('Match for third place')
    expect(formatRoundLabel('Final', strings)).toBe('Final')
  })

  it('translates round names into another language', () => {
    const strings = getUiStrings('es')
    expect(formatRoundLabel('Final', strings)).toBe('Final')
    expect(formatRoundLabel('Semi-final', strings)).toBe('Semifinal')
    expect(formatRoundLabel('Matchday 3', strings)).toBe('Jornada 3')
  })

  it('falls back to the raw round string for an unrecognized value', () => {
    const strings = getUiStrings('en')
    expect(formatRoundLabel('Some Unknown Round', strings)).toBe('Some Unknown Round')
  })
})
