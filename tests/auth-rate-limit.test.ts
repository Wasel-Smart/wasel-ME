import { afterEach, describe, expect, it } from 'vitest'
import { __resetRateLimits, enforceAuthRateLimit } from '@/lib/rate-limit'

afterEach(() => __resetRateLimits())

const req = (forwardedFor: string) =>
  new Request('http://localhost/api/wasel/ride', {
    method: 'POST',
    headers: { 'x-forwarded-for': forwardedFor },
  })

describe('enforceAuthRateLimit', () => {
  it('blocks the 6th attempt for the same ip + email', () => {
    for (let i = 0; i < 5; i += 1) {
      expect(enforceAuthRateLimit(req('9.9.9.9'), 'login', 'a@b.co')).toBeNull()
    }
    const blocked = enforceAuthRateLimit(req('9.9.9.9'), 'login', 'a@b.co')
    expect(blocked?.status).toBe(429)
    expect(blocked?.headers.get('Retry-After')).toBeTruthy()
  })

  it('cannot be bypassed by rotating the spoofable left-most X-Forwarded-For entry', () => {
    for (let i = 0; i < 5; i += 1) {
      expect(enforceAuthRateLimit(req(`1.1.1.${i}, 9.9.9.9`), 'login', 'a@b.co')).toBeNull()
    }
    expect(enforceAuthRateLimit(req('2.2.2.2, 9.9.9.9'), 'login', 'a@b.co')?.status).toBe(429)
  })

  it('tracks different emails independently', () => {
    for (let i = 0; i < 5; i += 1) enforceAuthRateLimit(req('9.9.9.9'), 'login', 'a@b.co')
    expect(enforceAuthRateLimit(req('9.9.9.9'), 'login', 'other@b.co')).toBeNull()
  })

  it('tracks login and signup separately', () => {
    for (let i = 0; i < 5; i += 1) enforceAuthRateLimit(req('9.9.9.9'), 'login', 'a@b.co')
    expect(enforceAuthRateLimit(req('9.9.9.9'), 'signup', 'a@b.co')).toBeNull()
  })
})
