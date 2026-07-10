export const VALID_ICON_TYPES = [
  'walk',
  'train',
  'bus',
  'gate',
  'backpack',
  'checkCircle',
  'cancelCircle',
  'schedule',
  'uTurn',
  'info',
] as const

export type VisualAnswerIconType = (typeof VALID_ICON_TYPES)[number]

export function clampIconType(value: unknown): VisualAnswerIconType {
  return typeof value === 'string' && (VALID_ICON_TYPES as readonly string[]).includes(value)
    ? (value as VisualAnswerIconType)
    : 'info'
}

export function clampStatus(value: unknown): 'ok' | 'warn' | undefined {
  return value === 'ok' || value === 'warn' ? value : undefined
}
