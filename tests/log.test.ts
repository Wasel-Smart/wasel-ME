import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { logRouteError } from '@/lib/log'

describe('logRouteError', () => {
  let captured: string[] = []
  const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    captured.push(args.join(' '))
  })

  beforeEach(() => {
    captured = []
  })

  afterEach(() => {
    spy.mockClear()
  })

  it('emits valid JSON on a single line', () => {
    logRouteError('/api/wasel/ride', 'book', new Error('seat unavailable'))
    expect(captured).toHaveLength(1)
    const parsed = JSON.parse(captured[0])
    expect(parsed).toBeTruthy()
  })

  it('includes route, action and message fields', () => {
    logRouteError('/api/wasel/bus', 'cancel', new Error('booking not found'))
    const parsed = JSON.parse(captured[0])
    expect(parsed.route).toBe('/api/wasel/bus')
    expect(parsed.action).toBe('cancel')
    expect(parsed.message).toContain('booking not found')
  })

  it('formats the message as ErrorName: errorMessage', () => {
    logRouteError('/api/wasel/wallet', 'topup', new TypeError('invalid amount'))
    const parsed = JSON.parse(captured[0])
    expect(parsed.message).toBe('TypeError: invalid amount')
  })

  it('includes a valid ISO timestamp', () => {
    logRouteError('/api/wasel/ride', 'list', new Error('timeout'))
    const parsed = JSON.parse(captured[0])
    expect(typeof parsed.ts).toBe('string')
    expect(() => new Date(parsed.ts).toISOString()).not.toThrow()
    expect(parsed.level).toBe('error')
  })

  it('handles non-Error thrown values', () => {
    logRouteError('/api/wasel/package', 'track', 'string error')
    const parsed = JSON.parse(captured[0])
    expect(parsed.message).toBe('string error')
  })

  it('handles object thrown values', () => {
    logRouteError('/api/wasel/profile', 'update', { code: 503 })
    const parsed = JSON.parse(captured[0])
    expect(typeof parsed.message).toBe('string')
    // String({code:503}) => '[object Object]'
    expect(parsed.message).toBe('[object Object]')
  })

  it('omits the action field when action is not a string', () => {
    logRouteError('/api/wasel/ride', null, new Error('err'))
    const parsed = JSON.parse(captured[0])
    expect(Object.prototype.hasOwnProperty.call(parsed, 'action')).toBe(false)
  })

  it('handles undefined action', () => {
    logRouteError('/api/wasel/ride', undefined, new Error('err'))
    const parsed = JSON.parse(captured[0])
    expect(Object.prototype.hasOwnProperty.call(parsed, 'action')).toBe(false)
  })

  it('handles Error with no message', () => {
    logRouteError('/api/wasel/ride', 'book', new Error())
    const parsed = JSON.parse(captured[0])
    expect(parsed.message).toContain('Error')
  })
})
