import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetPasswordHtml, siteUrl, verifyEmailHtml } from '@/lib/email'

// ── siteUrl ───────────────────────────────────────────────────────────────────

describe('siteUrl', () => {
  const originalEnv = process.env.WASEL_SITE_URL

  afterEach(() => {
    vi.unstubAllEnvs()
    if (originalEnv === undefined) {
      delete process.env.WASEL_SITE_URL
    } else {
      process.env.WASEL_SITE_URL = originalEnv
    }
  })

  it('defaults to http://localhost:3000 in development when env var is unset', () => {
    delete process.env.WASEL_SITE_URL
    vi.stubEnv('NODE_ENV', 'test')
    expect(siteUrl()).toBe('http://localhost:3000')
  })

  it('requires a site URL and HTTPS in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    delete process.env.WASEL_SITE_URL
    expect(() => siteUrl()).toThrow('WASEL_SITE_URL must be configured in production')
    process.env.WASEL_SITE_URL = 'http://wasel.example'
    expect(() => siteUrl()).toThrow('WASEL_SITE_URL must use HTTPS in production')
    process.env.WASEL_SITE_URL = 'https://wasel.example'
    expect(siteUrl()).toBe('https://wasel.example')
  })

  it('returns the env value without a trailing slash', () => {
    process.env.WASEL_SITE_URL = 'https://wasel14.online/'
    expect(siteUrl()).toBe('https://wasel14.online')
  })

  it('returns the env value unchanged when no trailing slash', () => {
    process.env.WASEL_SITE_URL = 'https://wasel14.online'
    expect(siteUrl()).toBe('https://wasel14.online')
  })
})

// ── verifyEmailHtml ───────────────────────────────────────────────────────────

describe('verifyEmailHtml', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'test')
    delete process.env.WASEL_SITE_URL
  })

  it('returns a non-empty HTML string', () => {
    const html = verifyEmailHtml('abc123')
    expect(typeof html).toBe('string')
    expect(html.length).toBeGreaterThan(0)
  })

  it('includes the token in the URL', () => {
    const html = verifyEmailHtml('abc123XYZ')
    expect(html).toContain('token=abc123XYZ')
  })

  it('strips non-alphanumeric characters from the token', () => {
    const html = verifyEmailHtml('abc!@#123')
    expect(html).toContain('token=abc123')
    // Verify the token in the URL has no special chars
    const urlMatch = html.match(/action=verify&token=([^"&\s]+)/)
    const tokenInUrl = urlMatch?.[1] ?? ''
    expect(tokenInUrl).toBe('abc123')
    expect(tokenInUrl).not.toMatch(/[!@#]/)
  })

  it('links to the /api/wasel/auth?action=verify endpoint', () => {
    const html = verifyEmailHtml('tok')
    expect(html).toContain('/api/wasel/auth?action=verify&token=tok')
  })

  it('contains bilingual labels', () => {
    const html = verifyEmailHtml('tok')
    expect(html).toContain('Verify your email')
    expect(html).toContain('تأكيد بريدك الإلكتروني')
  })

  it('includes the safety disclaimer in both languages', () => {
    const html = verifyEmailHtml('tok')
    expect(html).toContain("If you didn't request this")
    expect(html).toContain('إذا لم تطلب ذلك')
  })
})

// ── resetPasswordHtml ─────────────────────────────────────────────────────────

describe('resetPasswordHtml', () => {
  beforeEach(() => {
    delete process.env.WASEL_SITE_URL
  })

  it('returns a non-empty HTML string', () => {
    const html = resetPasswordHtml('xyz789')
    expect(typeof html).toBe('string')
    expect(html.length).toBeGreaterThan(0)
  })

  it('includes the token in the reset URL', () => {
    const html = resetPasswordHtml('xyz789')
    expect(html).toContain('token=xyz789')
  })

  it('strips angle brackets and slashes from the token (safeToken)', () => {
    const html = resetPasswordHtml('tok<script>evil</script>')
    // safeToken keeps only [a-zA-Z0-9] — strips <, >, / but keeps the letters
    // Check the token value in the URL doesn't contain raw angle brackets
    const urlMatch = html.match(/token=([^"&\s]+)/)
    const tokenInUrl = urlMatch?.[1] ?? ''
    expect(tokenInUrl).not.toContain('<')
    expect(tokenInUrl).not.toContain('>')
    // The letters of "tokscriptevil" survive — that is the documented behavior
    expect(html).toContain('token=tokscriptevil')
  })

  it('links to the /reset-password page', () => {
    const html = resetPasswordHtml('tok')
    expect(html).toContain('/reset-password?token=tok')
  })

  it('contains bilingual labels', () => {
    const html = resetPasswordHtml('tok')
    expect(html).toContain('Reset your password')
    expect(html).toContain('إعادة تعيين كلمة المرور')
  })

  it('warns the link expires in one hour', () => {
    const html = resetPasswordHtml('tok')
    expect(html).toContain('expires in one hour')
  })
})
