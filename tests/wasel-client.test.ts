import { describe, expect, it } from 'vitest'
import { isSubPage, isValidPage, pageToPath, pathToPage } from '@/lib/wasel-client'

describe('wasel-client routing helpers', () => {
  it('validates all Wasel views and rejects unknown routes', () => {
    expect(isValidPage('home')).toBe(true)
    expect(isValidPage('bus')).toBe(true)
    expect(isValidPage('network')).toBe(true)
    expect(isValidPage('unknown')).toBe(false)

    expect(isSubPage('home')).toBe(false)
    expect(isSubPage('bus')).toBe(true)
    expect(isSubPage('profile')).toBe(true)
    expect(isSubPage('admin')).toBe(false)
  })

  it('round-trips pages and paths cleanly', () => {
    expect(pageToPath('home')).toBe('/')
    expect(pageToPath('wallet')).toBe('/wallet')
    expect(pathToPage('/')).toBe('home')
    expect(pathToPage('/wallet')).toBe('wallet')
    expect(pathToPage('/wallet/')).toBe('wallet')
    expect(pathToPage('/not-a-view')).toBe('home')
  })
})
