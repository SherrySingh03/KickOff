import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'

describe('sessionCounter', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  it('starts at 0', () => {
    expect(getSessionCount()).toBe(0)
  })

  it('increments and persists the count', () => {
    expect(incrementSessionCount()).toBe(1)
    expect(incrementSessionCount()).toBe(2)
    expect(getSessionCount()).toBe(2)
  })

  it('falls back to in-memory storage when sessionStorage throws', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled')
    })
    expect(incrementSessionCount()).toBe(1)
    expect(getSessionCount()).toBe(1)
    setSpy.mockRestore()
    getSpy.mockRestore()
  })
})
