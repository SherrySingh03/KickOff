import { describe, it, expect } from 'vitest'
import { clampIconType, clampStatus } from '@/lib/visualAnswer'

describe('visualAnswer', () => {
  it('passes through a valid icon type', () => {
    expect(clampIconType('train')).toBe('train')
    expect(clampIconType('cancelCircle')).toBe('cancelCircle')
  })

  it('falls back to info for an unrecognized icon type', () => {
    expect(clampIconType('rocket')).toBe('info')
    expect(clampIconType(undefined)).toBe('info')
    expect(clampIconType(42)).toBe('info')
  })

  it('passes through a valid status', () => {
    expect(clampStatus('ok')).toBe('ok')
    expect(clampStatus('warn')).toBe('warn')
  })

  it('returns undefined for an invalid or missing status', () => {
    expect(clampStatus('danger')).toBeUndefined()
    expect(clampStatus(undefined)).toBeUndefined()
  })
})
