import {
  COUNTRY_META,
  COUNTRY_OUTLINES,
  ME_CORRIDORS,
  ME_HUBS,
  type Country,
  type MEScenario,
} from '@/middleEastModel'
import type { ViewBox } from './renderHelpers'

export const HERO_COLORS = {
  bg: '#020D1C',
  cyan: '#16C7F2',
  lime: '#C7FF1A',
  red: '#FF6B6B',
  air: '#A78BFA',
  sea: '#60A5FA',
  rail: '#A3E635',
  amber: '#FFD275',
} as const

export const HERO_WORLD_BOUNDS = {
  minX: -320,
  maxX: 1520,
  minY: -40,
  maxY: 940,
  minW: 240,
  maxW: 1520,
  minH: 180,
  maxH: 940,
} as const

export interface HeroVehicle {
  id: number
  corr: number
  t: number
  spd: number
  dir: 1 | -1
  kind: 'passenger' | 'parcel'
  pulsePhase: number
}

export const OUTLINE_POLYGONS: { country: Country; pts: [number, number][] }[] =
  COUNTRY_OUTLINES.map((outline) => ({
    country: outline.country,
    pts: (outline.d.match(/[ML]\s*[\d.]+\s+[\d.]+/g) ?? []).map((cmd) => {
      const parts = cmd.trim().split(/\s+/)
      return [parseFloat(parts[1]), parseFloat(parts[2])] as [number, number]
    }),
  }))

function bezierControlPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bow = 0.14,
): [number, number] {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = -(y2 - y1) / len
  const ny = (x2 - x1) / len
  return [mx + nx * len * bow, my + ny * len * bow]
}

const pairSeen = new Map<string, number>()
export const HERO_CORR_CP: [number, number][] = ME_CORRIDORS.map((c) => {
  const a = ME_HUBS[c.a]
  const b = ME_HUBS[c.b]
  const pairKey = c.a < c.b ? `${c.a}-${c.b}` : `${c.b}-${c.a}`
  const seen = pairSeen.get(pairKey) ?? 0
  pairSeen.set(pairKey, seen + 1)
  const bow = c.kind === 'air' ? 0.22 : seen > 0 ? -0.14 : 0.12
  return bezierControlPoint(a.x, a.y, b.x, b.y, bow)
})

export const HERO_HUB_DEGREE: number[] = ME_CORRIDORS.reduce<number[]>((acc, c) => {
  acc[c.a] = (acc[c.a] ?? 0) + 1
  acc[c.b] = (acc[c.b] ?? 0) + 1
  return acc
}, [])

export function heroCorrColor(kind: string, closed: boolean): string {
  if (closed) return HERO_COLORS.red
  if (kind === 'air') return HERO_COLORS.air
  if (kind === 'sea') return HERO_COLORS.sea
  if (kind === 'rail') return HERO_COLORS.rail
  return HERO_COLORS.cyan
}

export function heroCorrAltitude(kind: string): number {
  if (kind === 'air') return 62
  if (kind === 'rail') return 20
  if (kind === 'road') return 12
  return 6
}

export function getHeroDefaultViewBox(isRtl: boolean, isDesktop: boolean): ViewBox {
  if (!isDesktop) {
    return { x: 20, y: 20, w: 1160, h: 840 }
  }
  // Offset horizontally on desktop so the region sits unobstructed beside the hero copy scrim.
  return isRtl ? { x: 50, y: 15, w: 1420, h: 860 } : { x: -260, y: 15, w: 1420, h: 860 }
}

export function clampHeroViewBox(vb: ViewBox): ViewBox {
  const w = Math.max(HERO_WORLD_BOUNDS.minW, Math.min(HERO_WORLD_BOUNDS.maxW, vb.w))
  const h = Math.max(HERO_WORLD_BOUNDS.minH, Math.min(HERO_WORLD_BOUNDS.maxH, vb.h))
  const x = Math.max(HERO_WORLD_BOUNDS.minX, Math.min(HERO_WORLD_BOUNDS.maxX - w, vb.x))
  const y = Math.max(HERO_WORLD_BOUNDS.minY, Math.min(HERO_WORLD_BOUNDS.maxY - h, vb.y))
  return { x, y, w, h }
}

export function zoomHeroViewBox(
  vb: ViewBox,
  factor: number,
  anchorX?: number,
  anchorY?: number,
): ViewBox {
  const nw = Math.max(HERO_WORLD_BOUNDS.minW, Math.min(HERO_WORLD_BOUNDS.maxW, vb.w * factor))
  const nh = Math.max(HERO_WORLD_BOUNDS.minH, Math.min(HERO_WORLD_BOUNDS.maxH, vb.h * factor))
  const ax = anchorX !== undefined ? anchorX : vb.x + vb.w / 2
  const ay = anchorY !== undefined ? anchorY : vb.y + vb.h / 2
  return clampHeroViewBox({
    x: ax - ((ax - vb.x) / vb.w) * nw,
    y: ay - ((ay - vb.y) / vb.h) * nh,
    w: nw,
    h: nh,
  })
}

export function initHeroVehicles(): HeroVehicle[] {
  return ME_CORRIDORS.flatMap((c, ci) => {
    if (c.capacity === 0) return []
    const count = Math.max(1, Math.floor(c.capacity * 0.55))
    return Array.from({ length: count }, (_, i) => {
      // Deterministic pseudo-random spread so SSR/hydration and initial paint stay consistent
      const seed = Math.abs(Math.sin((ci * 17 + i * 31 + 1) * 12.9898))
      return {
        id: ci * 10 + i,
        corr: ci,
        t: (i + seed * 0.4) / count,
        spd: 0.00009 + (seed % 1) * 0.00005,
        dir: (i % 2 === 0 ? 1 : -1) as 1 | -1,
        kind: (seed < 0.35 ? 'parcel' : 'passenger') as 'passenger' | 'parcel',
        pulsePhase: (ci * 0.13 + i * 0.27) % 1,
      }
    })
  })
}

export function computeNetworkTelemetry(closedSet: Set<number>, scenario: MEScenario) {
  let openCorridors = 0
  let closedCorridors = 0
  let simulatedVehicles = 0
  const modeCounts = { road: 0, air: 0, sea: 0, rail: 0 }

  ME_CORRIDORS.forEach((c, ci) => {
    if (c.capacity === 0) return
    if (closedSet.has(ci)) {
      closedCorridors += 1
      return
    }
    openCorridors += 1
    modeCounts[c.kind] += 1
    simulatedVehicles += Math.max(1, Math.floor(c.capacity * 0.55))
  })

  return {
    totalHubs: ME_HUBS.length,
    totalCountries: Object.keys(COUNTRY_META).length,
    openCorridors,
    closedCorridors,
    simulatedVehicles:
      scenario === 'surge' ? Math.round(simulatedVehicles * 1.45) : simulatedVehicles,
    modeCounts,
  }
}

export const FEATURED_CITY_NAMES = ['Amman', 'Riyadh', 'Dubai', 'Cairo', 'Doha', 'Baghdad'] as const

export const FEATURED_HUB_INDICES: number[] = FEATURED_CITY_NAMES.map((name) =>
  ME_HUBS.findIndex((h) => h.en === name),
).filter((idx) => idx >= 0)

export function livePairKey(enA: string, enB: string): string {
  return [enA.trim().toLowerCase(), enB.trim().toLowerCase()].sort().join('|')
}

export const HERO_HUBS_BY_DEGREE: number[] = ME_HUBS.map((_, hi) => hi).sort(
  (a, b) => (HERO_HUB_DEGREE[b] ?? 0) - (HERO_HUB_DEGREE[a] ?? 0),
)

export type HeroAllowedModes = Record<'road' | 'air' | 'sea' | 'rail', boolean>

export interface MiddleEastRoute {
  hubs: number[]
  edges: number[]
  minutes: number
}

const DEFAULT_MODES: HeroAllowedModes = { road: true, air: true, sea: true, rail: true }

/**
 * Shortest-path regional route finder across ME_HUBS & ME_CORRIDORS.
 * Respects closed corridors, enabled travel modes, and surge congestion multipliers.
 */
export function findMiddleEastRoute(
  fromIdx: number,
  toIdx: number,
  closedSet: Set<number>,
  scenario: MEScenario,
  allowedModes: HeroAllowedModes = DEFAULT_MODES,
): MiddleEastRoute | null {
  if (
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= ME_HUBS.length ||
    toIdx >= ME_HUBS.length ||
    fromIdx === toIdx
  ) {
    return null
  }

  const n = ME_HUBS.length
  const dist = new Array<number>(n).fill(Infinity)
  const prevHub = new Array<number>(n).fill(-1)
  const prevEdge = new Array<number>(n).fill(-1)
  const visited = new Array<boolean>(n).fill(false)
  dist[fromIdx] = 0

  for (let step = 0; step < n; step++) {
    let u = -1
    let best = Infinity
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i]
        u = i
      }
    }
    if (u === -1 || u === toIdx || !Number.isFinite(best)) break
    visited[u] = true

    for (let ci = 0; ci < ME_CORRIDORS.length; ci++) {
      const c = ME_CORRIDORS[ci]
      if (c.capacity === 0 || closedSet.has(ci) || !allowedModes[c.kind]) continue
      const v = c.a === u ? c.b : c.b === u ? c.a : -1
      if (v === -1 || visited[v]) continue
      const surgeFactor =
        scenario === 'surge' && (c.kind === 'road' || c.kind === 'rail') ? 1.28 : 1
      const alt = dist[u] + Math.round(c.minutes * surgeFactor)
      if (alt < dist[v]) {
        dist[v] = alt
        prevHub[v] = u
        prevEdge[v] = ci
      }
    }
  }

  if (!Number.isFinite(dist[toIdx])) return null

  const hubs: number[] = []
  const edges: number[] = []
  let cur = toIdx
  while (cur !== -1) {
    hubs.unshift(cur)
    if (prevEdge[cur] !== -1) edges.unshift(prevEdge[cur])
    cur = prevHub[cur]
  }
  return { hubs, edges, minutes: dist[toIdx] }
}

const HUB_SEARCH_INDEX = ME_HUBS.map((h) => ({ en: h.en.toLowerCase(), ar: h.ar }))

/** Rank Middle East hubs matching query (starts-with first, then substring). */
export function searchHeroHubs(query: string, limit = 6): number[] {
  const raw = query.trim()
  const q = raw.toLowerCase()
  if (!q) return FEATURED_HUB_INDICES.slice(0, limit)
  const starts: number[] = []
  const contains: number[] = []
  for (let hi = 0; hi < ME_HUBS.length; hi++) {
    const idx = HUB_SEARCH_INDEX[hi]
    if (idx.en.startsWith(q) || idx.ar.startsWith(raw)) starts.push(hi)
    else if (idx.en.includes(q) || idx.ar.includes(raw)) contains.push(hi)
  }
  return [...starts, ...contains].slice(0, limit)
}

/** Frame a multi-leg route cleanly inside the hero viewport without colliding with the start scrim. */
export function getRouteFrameViewBox(
  hubIndices: number[],
  isRtl: boolean,
  isDesktop: boolean,
): ViewBox {
  const pts = hubIndices.map((hi) => ME_HUBS[hi]).filter(Boolean)
  if (pts.length === 0) return getHeroDefaultViewBox(isRtl, isDesktop)
  const minX = Math.min(...pts.map((p) => p.x))
  const maxX = Math.max(...pts.map((p) => p.x))
  const minY = Math.min(...pts.map((p) => p.y))
  const maxY = Math.max(...pts.map((p) => p.y))
  const pad = 110
  const spanW = Math.max(380, maxX - minX + pad * 2)
  const spanH = Math.max(280, maxY - minY + pad * 2)
  const w = Math.min(HERO_WORLD_BOUNDS.maxW, Math.max(spanW, (spanH * 16) / 10))
  const h = Math.min(HERO_WORLD_BOUNDS.maxH, (w * 10) / 16)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const offsetX = isDesktop ? (isRtl ? w * 0.14 : -w * 0.16) : 0
  return clampHeroViewBox({ x: cx - w / 2 + offsetX, y: cy - h / 2, w, h })
}

export const FEATURED_CORRIDOR_PRESETS: { fromIdx: number; toIdx: number }[] = [
  ['Amman', 'Riyadh'],
  ['Amman', 'Dubai'],
  ['Cairo', 'Amman'],
  ['Dubai', 'Doha'],
]
  .map(([a, b]) => ({
    fromIdx: ME_HUBS.findIndex((h) => h.en === a),
    toIdx: ME_HUBS.findIndex((h) => h.en === b),
  }))
  .filter((p) => p.fromIdx >= 0 && p.toIdx >= 0)
