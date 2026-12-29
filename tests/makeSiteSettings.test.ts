import { describe, expect, it } from 'vitest'
import { sanitizeHtmlAttribute } from '@/lib/make-site-settings'

describe('sanitizeHtmlAttribute', () => {
  it('passes through alphanumeric characters unchanged', () => {
    expect(sanitizeHtmlAttribute('abc123')).toBe('abc123')
  })

  it('allows underscores and hyphens', () => {
    expect(sanitizeHtmlAttribute('my-id_1')).toBe('my-id_1')
  })

  it('strips spaces', () => {
    expect(sanitizeHtmlAttribute('hello world')).toBe('helloworld')
  })

  it('strips special characters', () => {
    expect(sanitizeHtmlAttribute('<script>alert(1)</script>')).toBe('scriptalert1script')
  })

  it('strips unicode characters', () => {
    expect(sanitizeHtmlAttribute('واصل')).toBe('')
  })

  it('returns empty string for undefined', () => {
    expect(sanitizeHtmlAttribute(undefined)).toBe('')
  })

  it('returns empty string for an all-special input', () => {
    expect(sanitizeHtmlAttribute('!@#$%^&*()')).toBe('')
  })

  it('handles an already-safe id string', () => {
    expect(sanitizeHtmlAttribute('G-ABC123XYZ')).toBe('G-ABC123XYZ')
  })

  it('handles empty string', () => {
    expect(sanitizeHtmlAttribute('')).toBe('')
  })

  it('strips dots', () => {
    expect(sanitizeHtmlAttribute('v1.2.3')).toBe('v123')
  })
})
