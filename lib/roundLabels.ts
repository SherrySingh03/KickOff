import { formatUiString, type UiStrings } from '@/i18n/ui-strings'

const KNOWN_ROUND_LABELS: Record<string, keyof UiStrings> = {
  'Round of 32': 'roundOf32Label',
  'Round of 16': 'roundOf16Label',
  'Quarter-final': 'quarterFinalLabel',
  'Semi-final': 'semiFinalLabel',
  'Match for third place': 'thirdPlaceMatchLabel',
  Final: 'finalLabel',
}

export function formatRoundLabel(round: string, strings: UiStrings): string {
  const matchday = round.match(/^Matchday (\d+)$/)
  if (matchday) {
    return formatUiString(strings.matchdayLabel, { n: matchday[1]! })
  }

  const knownKey = KNOWN_ROUND_LABELS[round]
  if (knownKey) {
    return strings[knownKey]
  }

  return round
}

export function teamLabel(team: string, isTbd: boolean, strings: UiStrings): string {
  return isTbd ? strings.fixtureTbdLabel : team
}
