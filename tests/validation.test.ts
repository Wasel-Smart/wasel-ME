import { describe, expect, it } from 'vitest'
import { isValidEmail, isValidId, isValidPassword, isValidText, toId } from '@/lib/validation'

describe('isValidEmail', () => {
  it('accepts normal addresses', () => {
    expect(isValidEmail('rider@wasel.jo')).toBe(true)
    expect(isValidEmail('a.b+c@sub.example.com')).toBe(true)
  })
  it('rejects malformed or oversized addresses', () => {
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('nope')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('a b@x.y')).toBe(false)
    expect(isValidEmail(`${'x'.repeat(251)}@x.y`)).toBe(false)
  })
})

describe('isValidPassword', () => {
  it('enforces the 12–72 character window', () => {
    expect(isValidPassword('short')).toBe(false)
    expect(isValidPassword('x'.repeat(11))).toBe(false)
    expect(isValidPassword('twelve-chars!')).toBe(true)
    expect(isValidPassword('y'.repeat(72))).toBe(true)
    expect(isValidPassword('y'.repeat(73))).toBe(false)
  })
})

describe('isValidId', () => {
  it('accepts digit strings up to 18 digits', () => {
    expect(isValidId('1')).toBe(true)
    expect(isValidId('123456789012345678')).toBe(true)
  })
  it('accepts integer numbers — the UI sends ids as raw JSON numbers', () => {
    expect(isValidId(42)).toBe(true)
    expect(isValidId(0)).toBe(true)
  })
  it('rejects non-ids', () => {
    expect(isValidId('12a')).toBe(false)
    expect(isValidId('')).toBe(false)
    expect(isValidId('1234567890123456789')).toBe(false)
    expect(isValidId(1.5)).toBe(false)
    expect(isValidId(-1)).toBe(false)
    expect(isValidId(null)).toBe(false)
    expect(isValidId({ id: 1 })).toBe(false)
  })
})

describe('toId', () => {
  it('normalizes both accepted shapes to a number', () => {
    expect(toId('42')).toBe(42)
    expect(toId(42)).toBe(42)
    expect(toId('x')).toBeNull()
  })
})

describe('isValidText', () => {
  it('checks length bounds', () => {
    expect(isValidText('Amman')).toBe(true)
    expect(isValidText('a')).toBe(false)
    expect(isValidText('x'.repeat(121))).toBe(false)
    expect(isValidText('  spaced  ', 2, 20)).toBe(true)
  })
})
