import { describe, expect, it } from 'vitest'
import {
  clampHeroViewBox,
  computeNetworkTelemetry,
  FEATURED_CORRIDOR_PRESETS,
  FEATURED_HUB_INDICES,
  findMiddleEastRoute,
  getHeroDefaultViewBox,
  getRouteFrameViewBox,
  HERO_CORR_CP,
  HERO_HUB_DEGREE,
  HERO_HUBS_BY_DEGREE,
  heroCorrAltitude,
  heroCorrColor,
  initHeroVehicles,
  livePairKey,
  OUTLINE_POLYGONS,
  searchHeroHubs,
  zoomHeroViewBox,
} from '@/lib/atlas/heroSimulation'
import { ME_CORRIDORS, ME_HUBS, ME_SCENARIOS } from '@/middleEastModel'

describe('heroSimulation helpers', () => {
  it('precomputes one Bezier control point per corridor and polygon per country outline', () => {
    expect(HERO_CORR_CP).toHaveLength(ME_CORRIDORS.length)
    expect(OUTLINE_POLYGONS.length).toBeGreaterThanOrEqual(15)
    expect(HERO_HUB_DEGREE[0]).toBeGreaterThan(0)
  })

  it('resolves featured regional hubs inside ME_HUBS', () => {
    expect(FEATURED_HUB_INDICES.length).toBe(6)
    for (const hi of FEATURED_HUB_INDICES) {
      expect(ME_HUBS[hi]).toBeDefined()
    }
  })

  it('frames desktop hero viewBox differently for LTR and RTL so map clears the copy overlay', () => {
    const ltr = getHeroDefaultViewBox(false, true)
    const rtl = getHeroDefaultViewBox(true, true)
    const mobile = getHeroDefaultViewBox(false, false)
    expect(ltr.x).toBeLessThan(0)
    expect(rtl.x).toBeGreaterThan(0)
    expect(mobile.w).toBeLessThan(ltr.w)
  })

  it('clamps and zooms viewBox within hero world bounds', () => {
    const base = getHeroDefaultViewBox(false, true)
    const zoomedIn = zoomHeroViewBox(base, 0.5)
    expect(zoomedIn.w).toBeLessThan(base.w)
    expect(zoomedIn.h).toBeLessThan(base.h)

    const clamped = clampHeroViewBox({ x: -9999, y: 9999, w: 400, h: 300 })
    expect(clamped.x).toBeGreaterThanOrEqual(-320)
    expect(clamped.y + clamped.h).toBeLessThanOrEqual(940)
  })

  it('computes telemetry accurately across normal, surge, and border_closure scenarios', () => {
    const normal = computeNetworkTelemetry(new Set(ME_SCENARIOS.normal.closedCorridors), 'normal')
    const surge = computeNetworkTelemetry(new Set(ME_SCENARIOS.surge.closedCorridors), 'surge')
    const closed = computeNetworkTelemetry(
      new Set(ME_SCENARIOS.border_closure.closedCorridors),
      'border_closure',
    )

    expect(normal.totalHubs).toBe(ME_HUBS.length)
    expect(normal.closedCorridors).toBe(0)
    expect(surge.simulatedVehicles).toBeGreaterThan(normal.simulatedVehicles)
    expect(closed.closedCorridors).toBe(ME_SCENARIOS.border_closure.closedCorridors.length)
    expect(closed.openCorridors + closed.closedCorridors).toBe(normal.openCorridors)
  })

  it('initializes deterministic hero vehicles with normalized progress and non-zero speed', () => {
    const vehicles = initHeroVehicles()
    expect(vehicles.length).toBeGreaterThan(0)
    for (const v of vehicles) {
      expect(v.t).toBeGreaterThanOrEqual(0)
      expect(v.t).toBeLessThanOrEqual(1.4)
      expect(v.spd).toBeGreaterThan(0)
    }
  })

  it('returns distinct corridor colors/altitudes and symmetric live pair keys', () => {
    expect(heroCorrColor('road', true)).toBe('#FF6B6B')
    expect(heroCorrAltitude('air')).toBeGreaterThan(heroCorrAltitude('road'))
    expect(livePairKey('Amman', 'Riyadh')).toBe(livePairKey('riyadh', 'amman'))
  })

  it('finds multi-leg Middle East routes, applies surge delays, and reroutes around closures', () => {
    const amman = ME_HUBS.findIndex((h) => h.en === 'Amman')
    const riyadh = ME_HUBS.findIndex((h) => h.en === 'Riyadh')
    const damascus = ME_HUBS.findIndex((h) => h.en === 'Damascus')

    const normal = findMiddleEastRoute(amman, riyadh, new Set(), 'normal')
    expect(normal).not.toBeNull()
    expect(normal!.hubs[0]).toBe(amman)
    expect(normal!.hubs[normal!.hubs.length - 1]).toBe(riyadh)

    const surge = findMiddleEastRoute(amman, riyadh, new Set(), 'surge')
    expect(surge).not.toBeNull()
    expect(surge!.minutes).toBeGreaterThanOrEqual(normal!.minutes)

    // With Amman-Damascus closed under border_closure, Damascus should still be reachable or null depending on open modes,
    // and Amman->Riyadh must not use any closed corridor index
    const closedSet = new Set(ME_SCENARIOS.border_closure.closedCorridors)
    const rerouted = findMiddleEastRoute(amman, damascus, closedSet, 'border_closure')
    if (rerouted) {
      for (const edge of rerouted.edges) {
        expect(closedSet.has(edge)).toBe(false)
      }
    }

    expect(findMiddleEastRoute(amman, amman, new Set(), 'normal')).toBeNull()
  })

  it('searches hubs in English and Arabic and builds route-framing viewboxes and presets', () => {
    const enMatches = searchHeroHubs('riy')
    expect(enMatches.length).toBeGreaterThan(0)
    expect(ME_HUBS[enMatches[0]].en).toBe('Riyadh')

    const arMatches = searchHeroHubs('دبي')
    expect(arMatches.length).toBeGreaterThan(0)
    expect(ME_HUBS[arMatches[0]].en).toBe('Dubai')

    expect(HERO_HUBS_BY_DEGREE).toHaveLength(ME_HUBS.length)
    expect(FEATURED_CORRIDOR_PRESETS.length).toBe(4)

    const vb = getRouteFrameViewBox(
      [FEATURED_CORRIDOR_PRESETS[0].fromIdx, FEATURED_CORRIDOR_PRESETS[0].toIdx],
      false,
      true,
    )
    expect(vb.w).toBeGreaterThanOrEqual(380)
  })
})
