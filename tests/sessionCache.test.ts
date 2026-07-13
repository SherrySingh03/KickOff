import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createSessionCache } from '@/lib/sessionCache'

interface Widget {
  count: number
}

function isWidget(value: unknown): value is Widget {
  return typeof value === 'object' && value !== null && typeof (value as Widget).count === 'number'
}

describe('createSessionCache', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns undefined when nothing has been cached for the key', () => {
    const cache = createSessionCache<Widget>(1000)
    expect(cache.read('missing-key', isWidget)).toBeUndefined()
  })

  it('returns the written value on a subsequent read within the TTL', () => {
    const cache = createSessionCache<Widget>(1000)
    cache.write('widget', { count: 3 })
    expect(cache.read('widget', isWidget)).toEqual({ count: 3 })
  })

  it('evicts the entry once it is older than the TTL', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-11T12:00:00Z'))
    const cache = createSessionCache<Widget>(60_000)
    cache.write('widget', { count: 3 })

    vi.setSystemTime(new Date('2026-07-11T12:01:01Z'))
    expect(cache.read('widget', isWidget)).toBeUndefined()
  })

  it('still returns the entry one millisecond before the TTL boundary', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-11T12:00:00.000Z'))
    const cache = createSessionCache<Widget>(60_000)
    cache.write('widget', { count: 3 })

    vi.setSystemTime(new Date('2026-07-11T12:00:59.999Z'))
    expect(cache.read('widget', isWidget)).toEqual({ count: 3 })
  })

  it('evicts an entry whose cached value fails the isValid check (schema drift)', () => {
    const cache = createSessionCache<Widget>(1000)
    sessionStorage.setItem('widget', JSON.stringify({ value: { count: 'not-a-number' }, cachedAt: Date.now() }))
    expect(cache.read('widget', isWidget)).toBeUndefined()
  })

  it('fails closed on corrupt (non-JSON) storage content instead of throwing', () => {
    const cache = createSessionCache<Widget>(1000)
    sessionStorage.setItem('widget', 'not valid json{{{')
    expect(() => cache.read('widget', isWidget)).not.toThrow()
    expect(cache.read('widget', isWidget)).toBeUndefined()
  })

  it('treats a missing cachedAt field as invalid', () => {
    const cache = createSessionCache<Widget>(1000)
    sessionStorage.setItem('widget', JSON.stringify({ value: { count: 1 } }))
    expect(cache.read('widget', isWidget)).toBeUndefined()
  })

  it('keeps distinct keys independent within the same cache instance', () => {
    const cache = createSessionCache<Widget>(1000)
    cache.write('a', { count: 1 })
    cache.write('b', { count: 2 })
    expect(cache.read('a', isWidget)).toEqual({ count: 1 })
    expect(cache.read('b', isWidget)).toEqual({ count: 2 })
  })

  it('does not throw when sessionStorage.setItem fails (best-effort write)', () => {
    const cache = createSessionCache<Widget>(1000)
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    expect(() => cache.write('widget', { count: 1 })).not.toThrow()
    spy.mockRestore()
  })
})
