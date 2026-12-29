import { afterEach, describe, expect, it } from 'vitest'
import { __resetRateLimits, checkRateLimit } from '@/lib/rate-limit'

afterEach(() => __resetRateLimits())

describe('checkRateLimit', () => {
  it('allows requests up to the limit and blocks after it', () => {
    for (let i = 0; i < 5; i += 1) {
      expect(checkRateLimit('k', 5, 60_000).ok).toBe(true)
    }
    const blocked = checkRateLimit('k', 5, 60_000)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)
  })

  it('tracks keys independently', () => {
    for (let i = 0; i < 5; i += 1) checkRateLimit('a', 5, 60_000)
    expect(checkRateLimit('b', 5, 60_000).ok).toBe(true)
    expect(checkRateLimit('a', 5, 60_000).ok).toBe(false)
  })

  it('resets the counter once the window has passed', async () => {
    const windowMs = 30
    for (let i = 0; i < 2; i += 1) expect(checkRateLimit('c', 2, windowMs).ok).toBe(true)
    expect(checkRateLimit('c', 2, windowMs).ok).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, windowMs + 20))
    expect(checkRateLimit('c', 2, windowMs).ok).toBe(true)
  })
})
