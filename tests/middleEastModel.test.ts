import { describe, expect, it } from 'vitest'
import {
  COUNTRY_META,
  COUNTRY_OUTLINES,
  ME_CORRIDORS,
  ME_HUBS,
  ME_SCENARIOS,
} from '@/middleEastModel'

// ── COUNTRY_META ──────────────────────────────────────────────────────────────

describe('COUNTRY_META', () => {
  it('contains entries for all 17 expected countries', () => {
    const expected = [
      'JO',
      'SA',
      'AE',
      'QA',
      'BH',
      'KW',
      'OM',
      'IQ',
      'LB',
      'SY',
      'PS',
      'IL',
      'EG',
      'TR',
      'IR',
      'CY',
      'YE',
    ]
    for (const code of expected) {
      expect(COUNTRY_META).toHaveProperty(code)
    }
    expect(Object.keys(COUNTRY_META)).toHaveLength(17)
  })

  it('every entry has en, ar, and color fields', () => {
    for (const [code, meta] of Object.entries(COUNTRY_META)) {
      expect(typeof meta.en, `${code} missing en`).toBe('string')
      expect(typeof meta.ar, `${code} missing ar`).toBe('string')
      expect(typeof meta.color, `${code} missing color`).toBe('string')
      expect(meta.color, `${code} color not hex`).toMatch(/^#[0-9a-fA-F]{6}$/)
    }
  })

  it('Jordan is #16C7F2', () => {
    expect(COUNTRY_META.JO.color).toBe('#16C7F2')
  })

  it('uses complete Arabic country and hub labels for Saudi Arabia and Al Jahra', () => {
    expect(COUNTRY_META.SA.ar).toBe('المملكة العربية السعودية')
    expect(ME_HUBS.find((hub) => hub.en === 'Al Jahra')?.ar).toBe('الجهراء')
  })
})

// ── ME_HUBS ───────────────────────────────────────────────────────────────────

describe('ME_HUBS', () => {
  it('has at least 50 hubs', () => {
    expect(ME_HUBS.length).toBeGreaterThanOrEqual(50)
  })

  it('every hub has required fields with valid types', () => {
    for (const hub of ME_HUBS) {
      expect(typeof hub.en).toBe('string')
      expect(typeof hub.ar).toBe('string')
      expect(typeof hub.x).toBe('number')
      expect(typeof hub.y).toBe('number')
      expect(typeof hub.lat).toBe('number')
      expect(typeof hub.lng).toBe('number')
      expect(typeof hub.r).toBe('number')
      expect(hub.r).toBeGreaterThan(0)
    }
  })

  it('all hub coordinates stay inside the SVG viewBox (0–1200 x 0–900)', () => {
    for (const hub of ME_HUBS) {
      expect(hub.x, `${hub.en} x out of bounds`).toBeGreaterThanOrEqual(0)
      expect(hub.x, `${hub.en} x out of bounds`).toBeLessThanOrEqual(1200)
      expect(hub.y, `${hub.en} y out of bounds`).toBeGreaterThanOrEqual(0)
      expect(hub.y, `${hub.en} y out of bounds`).toBeLessThanOrEqual(900)
    }
  })

  it('lat/lng values are in the declared bounding box (lat 12–42, lng 25–63)', () => {
    for (const hub of ME_HUBS) {
      expect(hub.lat, `${hub.en} lat`).toBeGreaterThanOrEqual(12)
      expect(hub.lat, `${hub.en} lat`).toBeLessThanOrEqual(42)
      expect(hub.lng, `${hub.en} lng`).toBeGreaterThanOrEqual(25)
      expect(hub.lng, `${hub.en} lng`).toBeLessThanOrEqual(63)
    }
  })

  it('keeps plotted x/y coordinates aligned with the documented lat/lng projection', () => {
    for (const hub of ME_HUBS) {
      const expectedX = 40 + ((hub.lng - 25) / 38) * 1120
      const expectedY = 40 + ((42 - hub.lat) / 30) * 820
      expect(Math.abs(hub.x - expectedX), `${hub.en} x projection drift`).toBeLessThanOrEqual(1)
      expect(Math.abs(hub.y - expectedY), `${hub.en} y projection drift`).toBeLessThanOrEqual(1)
    }
  })

  it('kind is one of the expected values', () => {
    const validKinds = new Set(['city', 'capital', 'port', 'hub'])
    for (const hub of ME_HUBS) {
      expect(validKinds.has(hub.kind), `${hub.en}: unexpected kind "${hub.kind}"`).toBe(true)
    }
  })

  it('Amman is the first hub and is in Jordan', () => {
    const amman = ME_HUBS[0]
    expect(amman.en).toBe('Amman')
    expect(amman.country).toBe('JO')
  })

  it('country codes reference known countries', () => {
    const known = new Set(Object.keys(COUNTRY_META))
    for (const hub of ME_HUBS) {
      expect(known.has(hub.country), `${hub.en} has unknown country "${hub.country}"`).toBe(true)
    }
  })
})

// ── ME_CORRIDORS ──────────────────────────────────────────────────────────────

describe('ME_CORRIDORS', () => {
  it('has at least 80 corridors', () => {
    expect(ME_CORRIDORS.length).toBeGreaterThanOrEqual(80)
  })

  it('every corridor references valid hub indices', () => {
    for (const corridor of ME_CORRIDORS) {
      expect(corridor.a, 'hub a out of range').toBeGreaterThanOrEqual(0)
      expect(corridor.a, 'hub a out of range').toBeLessThan(ME_HUBS.length)
      expect(corridor.b, 'hub b out of range').toBeGreaterThanOrEqual(0)
      expect(corridor.b, 'hub b out of range').toBeLessThan(ME_HUBS.length)
    }
  })

  it('all travel times are positive integers', () => {
    for (const corridor of ME_CORRIDORS) {
      expect(corridor.minutes).toBeGreaterThan(0)
      expect(Number.isInteger(corridor.minutes)).toBe(true)
    }
  })

  it('all capacity values are positive integers', () => {
    for (const corridor of ME_CORRIDORS) {
      expect(corridor.capacity).toBeGreaterThan(0)
      expect(Number.isInteger(corridor.capacity)).toBe(true)
    }
  })

  it('kind is one of road, air, sea, rail', () => {
    const valid = new Set(['road', 'air', 'sea', 'rail'])
    for (const corridor of ME_CORRIDORS) {
      expect(valid.has(corridor.kind), `unexpected kind "${corridor.kind}"`).toBe(true)
    }
  })

  it('marks every cross-country corridor and does not mark domestic corridors as cross-border', () => {
    for (const corridor of ME_CORRIDORS) {
      const crossesCountry = ME_HUBS[corridor.a].country !== ME_HUBS[corridor.b].country
      expect(corridor.cross === true, `${ME_HUBS[corridor.a].en}–${ME_HUBS[corridor.b].en} cross flag`).toBe(crossesCountry)
    }
  })

  it('no corridor connects a hub to itself', () => {
    for (const corridor of ME_CORRIDORS) {
      expect(corridor.a, 'self-loop found').not.toBe(corridor.b)
    }
  })
})

// ── ME_SCENARIOS ──────────────────────────────────────────────────────────────

describe('ME_SCENARIOS', () => {
  it('has the three expected scenario keys', () => {
    expect(ME_SCENARIOS).toHaveProperty('normal')
    expect(ME_SCENARIOS).toHaveProperty('surge')
    expect(ME_SCENARIOS).toHaveProperty('border_closure')
  })

  it('every scenario has en, ar labels and a closedCorridors array', () => {
    for (const [key, scenario] of Object.entries(ME_SCENARIOS)) {
      expect(typeof scenario.en, `${key} missing en`).toBe('string')
      expect(typeof scenario.ar, `${key} missing ar`).toBe('string')
      expect(Array.isArray(scenario.closedCorridors), `${key} missing closedCorridors`).toBe(true)
    }
  })

  it('normal and surge have no closed corridors', () => {
    expect(ME_SCENARIOS.normal.closedCorridors).toHaveLength(0)
    expect(ME_SCENARIOS.surge.closedCorridors).toHaveLength(0)
  })

  it('border_closure has at least one closed corridor', () => {
    expect(ME_SCENARIOS.border_closure.closedCorridors.length).toBeGreaterThan(0)
  })

  it('all closed corridor indices are valid', () => {
    for (const idx of ME_SCENARIOS.border_closure.closedCorridors) {
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(ME_CORRIDORS.length)
    }
  })

  it('does not list the same corridor as closed more than once', () => {
    const indices = ME_SCENARIOS.border_closure.closedCorridors
    expect(new Set(indices).size).toBe(indices.length)
  })
})

// ── COUNTRY_OUTLINES ──────────────────────────────────────────────────────────

describe('COUNTRY_OUTLINES', () => {
  it('has at least 15 country outlines', () => {
    expect(COUNTRY_OUTLINES.length).toBeGreaterThanOrEqual(15)
  })

  it('every outline has a valid country code and SVG path', () => {
    const known = new Set(Object.keys(COUNTRY_META))
    for (const outline of COUNTRY_OUTLINES) {
      expect(known.has(outline.country), `unknown country ${outline.country}`).toBe(true)
      expect(typeof outline.d).toBe('string')
      expect(outline.d.length).toBeGreaterThan(0)
    }
  })

  it('all SVG paths start with M (moveto)', () => {
    for (const outline of COUNTRY_OUTLINES) {
      expect(outline.d.trimStart()[0]).toBe('M')
    }
  })
})
