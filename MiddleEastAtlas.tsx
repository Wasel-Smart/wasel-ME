'use client'
import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import {
  ME_HUBS,
  ME_CORRIDORS,
  COUNTRY_META,
  COUNTRY_OUTLINES,
  ME_SCENARIOS,
  SEA_LABELS,
  type Country,
  type MEScenario,
} from './middleEastModel'
import {
  bezierPointAndTangent,
  computeScaleBar,
  drawHub3DTower,
  drawVehicleIcon,
  placeHubLabels,
  projectAtlasPoint,
  type LabelCandidate,
  type ViewBox,
} from './lib/atlas/renderHelpers'

// ── Colour palette ───────────────────────────────────────────────────────────
const CYAN = '#16C7F2'
const LIME = '#C7FF1A'
const RED = '#FF6B6B'
const BG = '#020D1C'

// ── Load-time geometry precomputation ────────────────────────────────────────
// Outline path strings are parsed once at module load instead of re-regexed on
// every animation frame.
const OUTLINE_POINTS: { country: Country; pts: [number, number][] }[] = COUNTRY_OUTLINES.map(
  (outline) => ({
    country: outline.country,
    pts: (outline.d.match(/[ML]\s*[\d.]+\s+[\d.]+/g) ?? []).map((cmd) => {
      const parts = cmd.trim().split(/\s+/)
      return [parseFloat(parts[1]), parseFloat(parts[2])] as [number, number]
    }),
  }),
)

// Bezier control point (bow for arcs), in world coordinates, computed once.
// Parallel corridors sharing the same endpoint pair bow on opposite sides so modes stay distinct.
function cpOf(x1: number, y1: number, x2: number, y2: number, bow = 0.15): [number, number] {
  const mx = (x1 + x2) / 2,
    my = (y1 + y2) / 2
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = -(y2 - y1) / len,
    ny = (x2 - x1) / len
  return [mx + nx * len * bow, my + ny * len * bow]
}
const pairSeenCount = new Map<string, number>()
const CORR_CP: [number, number][] = ME_CORRIDORS.map((c) => {
  const a = ME_HUBS[c.a],
    b = ME_HUBS[c.b]
  const pairKey = c.a < c.b ? `${c.a}-${c.b}` : `${c.b}-${c.a}`
  const seen = pairSeenCount.get(pairKey) ?? 0
  pairSeenCount.set(pairKey, seen + 1)
  const bow = c.kind === 'air' ? 0.22 : seen > 0 ? -0.14 : 0.12
  return cpOf(a.x, a.y, b.x, b.y, bow)
})

function corrAltitude(kind: string): number {
  if (kind === 'air') return 64
  if (kind === 'rail') return 20
  if (kind === 'road') return 12
  return 6
}

function corrColor(kind: string, closed: boolean): string {
  if (closed) return RED
  if (kind === 'air') return '#A78BFA'
  if (kind === 'sea') return '#60A5FA'
  if (kind === 'rail') return '#A3E635'
  return CYAN
}
// Search index built once: lowercase names so each keystroke only compares.
// `n` is the punctuation-folded Latin form so "maan" matches "Ma'an".
const HUB_SEARCH_INDEX = ME_HUBS.map((h) => ({
  en: h.en.toLowerCase(),
  n: normLatin(h.en),
  ar: h.ar,
  na: h.ar.replace(/\s+/g, ''),
}))

// Fold punctuation/accents so "maan" matches "Ma'an" and "irbid" matches "Irbid".
// Arabic is compared as-is (no case); Latin queries are stripped of apostrophes,
// spaces and periods before matching.
function normLatin(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’\s.\-/]+/g, '')
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ñ]/g, 'n')
    .replace(/[ç]/g, 'c')
}

// ── Vehicle sim ──────────────────────────────────────────────────────────────
interface MEVeh {
  id: number
  corr: number
  t: number
  spd: number
  dir: 1 | -1
  type: 'passenger' | 'parcel'
  // cached screen position (written by draw loop, read by hit-test)
  sx: number
  sy: number
}
function initVehicles(): MEVeh[] {
  return ME_CORRIDORS.flatMap((c, ci) => {
    if (c.capacity === 0) return []
    const n = Math.max(1, Math.floor(c.capacity * 0.6))
    return Array.from({ length: n }, (_, i) => ({
      id: ci * 10 + i,
      corr: ci,
      t: i / n,
      spd: 0.00008 + Math.random() * 0.00005,
      dir: 1 as 1 | -1,
      type: (Math.random() < 0.35 ? 'parcel' : 'passenger') as 'passenger' | 'parcel',
      sx: 0,
      sy: 0,
    }))
  })
}

// ── Component ────────────────────────────────────────────────────────────────
export type CorridorActionKind = 'ride' | 'parcel'
export type CorridorAction = (kind: CorridorActionKind, from: string, to: string) => void

export default function MiddleEastAtlas({
  lang = 'en',
  variant = 'panel',
  scenario: scenarioProp,
  scenarios: scenarioKeysProp,
  onScenarioChange,
  onCorridorAction,
  liveCorridors,
  plannedRoute,
}: {
  lang?: string
  variant?: 'panel' | 'hero'
  scenario?: MEScenario
  scenarios?: MEScenario[]
  onScenarioChange?: (scenario: MEScenario) => void
  onCorridorAction?: CorridorAction
  /** Pre-aggregated live demand from /api/wasel/network, keyed by sorted city-pair "cityA|cityB". */
  liveCorridors?: Map<string, { trips: number; seats: number; parcels: number }>
  /** Highlighted route from NetworkPage's Route Planner, mapped to ME_HUBS indices. */
  plannedRoute?: { hubs: number[]; minutes: number } | null
}) {
  const isAr = lang === 'ar'
  const isHero = variant === 'hero'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const resumeAnimationRef = useRef<() => void>(() => {})
  const drawRef = useRef<() => void>(() => {})
  const effDprRef = useRef(1)
  const aspectRef = useRef(16 / 10)
  const userMovedCameraRef = useRef(false)
  // Lazy single allocation: useRef(...) evaluates its argument on every render,
  // which used to rebuild the whole vehicle array per render.
  const vehRef = useRef<MEVeh[] | null>(null)
  if (!vehRef.current) vehRef.current = initVehicles()
  const tRef = useRef(0) // animation time in seconds for pulses
  const reducedMotionRef = useRef(false)
  // The animation effect below owns the media-query subscription so it can
  // stop and restart the RAF loop when the OS preference changes.

  // Zoom / pan. The viewbox lives in a ref and is read by the rAF draw loop,
  // so pan/pinch/wheel mutate geometry without a React re-render per frame.
  const vbRef = useRef({ x: 0, y: 0, w: 1200, h: 900 })
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(
    null,
  )
  // Touch gesture state (one-finger pan / two-finger pinch)
  const touchRef = useRef<{
    mode: 'pan' | 'pinch' | null
    sx: number
    sy: number
    ox: number
    oy: number
    dist: number
    moved: boolean
  }>({ mode: null, sx: 0, sy: 0, ox: 0, oy: 0, dist: 0, moved: false })
  const suppressClickRef = useRef(false)
  const hoverRef = useRef<number | null>(null)
  const pressRef = useRef<number | null>(null)

  // Offscreen cache for every layer that only changes with view/filters.
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const staticKeyRef = useRef('')

  // City search
  const [cityQuery, setCityQuery] = useState('')
  const [searchActive, setSearchActive] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)

  // Keyboard-navigable hub list (shown when search is focused but empty)
  const topHubs = useMemo(() => {
    return ME_HUBS.map((h, hi) => ({
      hi,
      hub: h,
      deg: ME_CORRIDORS.filter((c) => c.a === hi || c.b === hi).length,
    }))
      .sort((a, b) => b.deg - a.deg)
      .slice(0, 10)
  }, [])
  const [hubListActive, setHubListActive] = useState(0)
  const [canvasKbIdx, setCanvasKbIdx] = useState<number | null>(null)

  // Scenario is controlled by the parent when a `scenario` prop is passed.
  const [innerScenario, setInnerScenario] = useState<MEScenario>('normal')
  const scenario = scenarioProp ?? innerScenario
  const scenarioKeys = scenarioKeysProp ?? (Object.keys(ME_SCENARIOS) as MEScenario[])
  const chooseScenario = (value: MEScenario) => {
    if (scenarioProp !== undefined) onScenarioChange?.(value)
    else setInnerScenario(value)
  }
  const [filterCountry, setFilterCountry] = useState<Country | 'all'>('all')
  const [selectedHub, setSelectedHub] = useState<number | null>(null)
  const [showRoad, setShowRoad] = useState(true)
  const [showAir, setShowAir] = useState(true)
  const [showSea, setShowSea] = useState(true)
  const [showRail, setShowRail] = useState(true)
  const [showHeat, setShowHeat] = useState(true)

  const [showAllCorridors, setShowAllCorridors] = useState(false)
  const [show3D, setShow3D] = useState(false)
  const scenarioMeta = ME_SCENARIOS[scenario]
  const closedSet = useMemo(() => new Set(scenarioMeta.closedCorridors), [scenarioMeta])
  const surgeRef = useRef(1)
  surgeRef.current = scenario === 'surge' ? 2.2 : 1

  // Live corridor lookup — same sorted key as NetworkPage's liveDemand memo
  const liveKey = (enA: string, enB: string) =>
    [enA.trim().toLowerCase(), enB.trim().toLowerCase()].sort().join('|')
  const liveRow = useCallback(
    (ci: number) => {
      if (!liveCorridors) return null
      const c = ME_CORRIDORS[ci]
      return liveCorridors.get(liveKey(ME_HUBS[c.a].en, ME_HUBS[c.b].en)) ?? null
    },
    [liveCorridors],
  )

  // ── Sticky-view state and derived beauty data ─────────────────────────────
  const [favs, setFavs] = useState<number[]>([])
  const [toast, setToast] = useState('')
  const [tick, setTick] = useState(0)
  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => {
        const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453)
        const b = Math.abs(Math.sin(i * 78.233) * 12345.6789)
        const rx = a - Math.floor(a)
        const ry = b - Math.floor(b)
        return isHero
          ? { x: -420 + rx * 2040, y: -120 + ry * 1140 }
          : { x: rx * 1200, y: ry * 900 }
      }),
    [isHero],
  )
  const hubDegree = useMemo(
    () =>
      ME_CORRIDORS.reduce<number[]>((acc, c) => {
        acc[c.a] = (acc[c.a] ?? 0) + 1
        acc[c.b] = (acc[c.b] ?? 0) + 1
        return acc
      }, []),
    [],
  )
  // Canvas keyboard navigation — cycle through hubs sorted by degree
  const hubsByDegree = useMemo(
    () => ME_HUBS.map((_, hi) => hi).sort((a, b) => (hubDegree[b] ?? 0) - (hubDegree[a] ?? 0)),
    [hubDegree],
  )
  const insights = useMemo(() => {
    const deg = ME_HUBS.map((_, hi) => ({
      hi,
      n: ME_CORRIDORS.filter((c) => c.a === hi || c.b === hi).length,
    }))
    const top = deg.reduce((m, d) => (d.n > m.n ? d : m), deg[0])
    const topHub = ME_HUBS[top.hi]
    const longest = ME_CORRIDORS.reduce(
      (m, c, ci) => (c.minutes > (ME_CORRIDORS[m]?.minutes ?? 0) ? ci : m),
      0,
    )
    const lc = ME_CORRIDORS[longest]
    return [
      {
        en: `Busiest hub: ${topHub.en} · ${top.n} links`,
        ar: `أكثر المدن ارتباطاً: ${topHub.ar} · ${top.n} مسارات`,
      },
      {
        en: `Longest run: ${ME_HUBS[lc.a].en} → ${ME_HUBS[lc.b].en} · ${Math.round(lc.minutes / 60)}h`,
        ar: `أطول مسار: ${ME_HUBS[lc.a].ar} → ${ME_HUBS[lc.b].ar} · ${Math.round(lc.minutes / 60)} ساعة`,
      },
      {
        en: `${ME_HUBS.length} cities · ${ME_CORRIDORS.length} corridors · 4 travel modes`,
        ar: `${ME_HUBS.length} مدينة · ${ME_CORRIDORS.length} مساراً · 4 وسائل سفر`,
      },
      {
        en: 'Press R to teleport somewhere new · +/− zoom · Esc clear',
        ar: 'اضغط R لاستكشاف مدينة · +/− تكبير · Esc مسح',
      },
    ]
  }, [])

  // ── Static layer: drawn to an offscreen canvas only when view/filters change ──
  const drawStatic = useCallback(
    (sctx: CanvasRenderingContext2D, W: number, H: number, vb: ViewBox, uiScale: number) => {
      const sx = W / vb.w
      const fontFamily = isAr
        ? "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif"
        : "'Plus Jakarta Sans', system-ui, sans-serif"
      const proj = (wx: number, wy: number, wz = 0) =>
        projectAtlasPoint(wx, wy, wz, vb, W, H, show3D)

      // Oceanic background gradient
      const bgGrad = sctx.createRadialGradient(W * 0.45, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.78)
      bgGrad.addColorStop(0, '#04182D')
      bgGrad.addColorStop(1, BG)
      sctx.fillStyle = bgGrad
      sctx.fillRect(0, 0, W, H)

      // Geographic graticule grid (world coordinates)
      sctx.strokeStyle = 'rgba(22,199,242,0.045)'
      sctx.lineWidth = Math.max(0.75, 0.7 * uiScale)
      const gMinX = isHero ? -440 : 40
      const gMaxX = isHero ? 1640 : 1160
      const gMinY = isHero ? -160 : 40
      const gMaxY = isHero ? 1040 : 860
      for (let gx = gMinX; gx <= gMaxX; gx += 80) {
        sctx.beginPath()
        const p0 = proj(gx, isHero ? -200 : 0)
        const p1 = proj(gx, isHero ? 1100 : 900)
        sctx.moveTo(p0.x, p0.y)
        sctx.lineTo(p1.x, p1.y)
        sctx.stroke()
      }
      for (let gy = gMinY; gy <= gMaxY; gy += 80) {
        sctx.beginPath()
        const p0 = proj(isHero ? -500 : 0, gy)
        const p1 = proj(isHero ? 1700 : 1200, gy)
        sctx.moveTo(p0.x, p0.y)
        sctx.lineTo(p1.x, p1.y)
        sctx.stroke()
      }

      // Ambient corner glows
      const glow = (cx: number, cy: number, col: string) => {
        const rg = sctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.72)
        rg.addColorStop(0, col)
        rg.addColorStop(1, 'rgba(0,0,0,0)')
        sctx.fillStyle = rg
        sctx.fillRect(0, 0, W, H)
      }
      glow(W * 0.14, H * 0.18, 'rgba(22,199,242,0.10)')
      glow(W * 0.86, H * 0.84, 'rgba(199,255,26,0.06)')

      // 3D extruded landmass slab under country outlines
      if (show3D) {
        OUTLINE_POINTS.forEach(({ country, pts }) => {
          if (filterCountry !== 'all' && country !== filterCountry) return
          sctx.beginPath()
          pts.forEach(([wx, wy], i) => {
            const p = proj(wx, wy, -12)
            if (i === 0) sctx.moveTo(p.x, p.y)
            else sctx.lineTo(p.x, p.y)
          })
          sctx.closePath()
          sctx.fillStyle = 'rgba(3, 18, 34, 0.92)'
          sctx.strokeStyle = 'rgba(22, 199, 242, 0.18)'
          sctx.lineWidth = 1.2 * uiScale
          sctx.fill()
          sctx.stroke()
        })
      }

      // Country outlines: unified landmass base + per-country tint & crisp border
      OUTLINE_POINTS.forEach(({ country, pts }) => {
        if (filterCountry !== 'all' && country !== filterCountry) return
        const meta = COUNTRY_META[country]
        sctx.beginPath()
        pts.forEach(([wx, wy], i) => {
          const p = proj(wx, wy, 0)
          if (i === 0) sctx.moveTo(p.x, p.y)
          else sctx.lineTo(p.x, p.y)
        })
        sctx.closePath()
        sctx.fillStyle = 'rgba(10, 32, 54, 0.78)'
        sctx.fill()
        sctx.fillStyle = meta.color + '14'
        sctx.strokeStyle = meta.color + '80'
        sctx.lineWidth = 1.5 * uiScale
        sctx.fill()
        sctx.stroke()
      })

      // Cartographic sea labels
      sctx.font = `600 ${Math.round(9.5 * uiScale)}px ${fontFamily}`
      sctx.fillStyle = 'rgba(135, 195, 235, 0.22)'
      sctx.textAlign = 'center'
      SEA_LABELS.forEach((sea) => {
        const p = proj(sea.x, sea.y, 0)
        sctx.fillText(isAr ? sea.ar : sea.en, p.x, p.y)
      })

      // Helper to stroke a corridor in 2D or elevated 3D parabolic arc
      const strokeCorridor = (
        ax: number,
        ay: number,
        cpx: number,
        cpy: number,
        bx: number,
        by: number,
        peakZ: number,
      ) => {
        if (!show3D) {
          const pA = proj(ax, ay, 0)
          const pC = proj(cpx, cpy, 0)
          const pB = proj(bx, by, 0)
          sctx.beginPath()
          sctx.moveTo(pA.x, pA.y)
          sctx.quadraticCurveTo(pC.x, pC.y, pB.x, pB.y)
          return
        }
        const steps = 18
        sctx.beginPath()
        for (let i = 0; i <= steps; i++) {
          const t = i / steps
          const pt = bezierPointAndTangent(ax, ay, cpx, cpy, bx, by, t)
          const z = 4 * peakZ * t * (1 - t)
          const p = proj(pt.x, pt.y, z)
          if (i === 0) sctx.moveTo(p.x, p.y)
          else sctx.lineTo(p.x, p.y)
        }
      }

      // Corridors (ground shadow in 3D + glow + base stroke)
      ME_CORRIDORS.forEach((corr, ci) => {
        if (corr.capacity === 0) return
        if (!showRoad && corr.kind === 'road') return
        if (!showAir && corr.kind === 'air') return
        if (!showSea && corr.kind === 'sea') return
        if (!showRail && corr.kind === 'rail') return
        const a = ME_HUBS[corr.a],
          b = ME_HUBS[corr.b]
        if (filterCountry !== 'all' && a.country !== filterCountry && b.country !== filterCountry)
          return
        const closed = closedSet.has(ci)
        const col = corrColor(corr.kind, closed)
        const [cwx, cwy] = CORR_CP[ci]
        const peakZ = corrAltitude(corr.kind)

        if (show3D) {
          strokeCorridor(a.x, a.y, cwx, cwy, b.x, b.y, 0)
          sctx.strokeStyle = 'rgba(0,0,0,0.32)'
          sctx.lineWidth = 2.2 * uiScale
          sctx.setLineDash([])
          sctx.stroke()
        }

        strokeCorridor(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        sctx.strokeStyle = col + '1C'
        sctx.lineWidth = 5.5 * uiScale
        sctx.setLineDash([])
        sctx.stroke()

        strokeCorridor(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        sctx.strokeStyle = closed ? RED + 'AA' : col + '78'
        sctx.lineWidth = (corr.kind === 'air' ? 1.25 : 1.75) * uiScale
        sctx.setLineDash(
          closed
            ? [6 * uiScale, 4 * uiScale]
            : corr.kind === 'air'
              ? [4 * uiScale, 6 * uiScale]
              : corr.kind === 'sea'
                ? [3 * uiScale, 5 * uiScale]
                : corr.kind === 'rail'
                  ? [10 * uiScale, 3 * uiScale]
                  : [],
        )
        sctx.stroke()
        sctx.setLineDash([])
      })

      // Heatmap rings
      if (showHeat) {
        ME_HUBS.forEach((hub, hi) => {
          if (filterCountry !== 'all' && hub.country !== filterCountry) return
          const conns = ME_CORRIDORS.filter(
            (c, ci) => !closedSet.has(ci) && (c.a === hi || c.b === hi),
          ).length
          if (conns === 0) return
          const norm = Math.min(conns / 8, 1)
          const p = proj(hub.x, hub.y, 0)
          const hr = (18 + norm * 36) * sx * 0.85 * p.scale
          const gr = sctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, hr)
          gr.addColorStop(0, COUNTRY_META[hub.country].color + '24')
          gr.addColorStop(1, 'transparent')
          sctx.fillStyle = gr
          sctx.beginPath()
          sctx.arc(p.x, p.y, hr, 0, Math.PI * 2)
          sctx.fill()
        })
      }

      // Hub nodes (2D concentric rings or 3D extruded towers)
      ME_HUBS.forEach((hub, hi) => {
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        const col = COUNTRY_META[hub.country].color
        const deg = hubDegree[hi] ?? 1
        if (show3D) {
          const towerZ = 14 + deg * 3.4 + (hub.r >= 7 ? 10 : 0)
          const pBase = proj(hub.x, hub.y, 0)
          const pTop = proj(hub.x, hub.y, towerZ)
          const radius = Math.max(3.5, hub.r * 0.72) * uiScale * pBase.scale
          drawHub3DTower(sctx, pBase.x, pBase.y, pTop.x, pTop.y, radius, col, selectedHub === hi)
          return
        }
        const p = proj(hub.x, hub.y, 0)
        const r = Math.max(3, hub.r * (0.75 + 0.25 * Math.min(sx / uiScale, 2.2)) * uiScale)
        sctx.strokeStyle = col + '55'
        sctx.lineWidth = 1 * uiScale
        sctx.beginPath()
        sctx.arc(p.x, p.y, r + 3.5 * uiScale, 0, Math.PI * 2)
        sctx.stroke()

        const gr2 = sctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
        gr2.addColorStop(0, col + '55')
        gr2.addColorStop(1, col + '14')
        sctx.fillStyle = gr2
        sctx.beginPath()
        sctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        sctx.fill()
        sctx.strokeStyle = col
        sctx.lineWidth = 1.4 * uiScale
        sctx.beginPath()
        sctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        sctx.stroke()

        sctx.fillStyle = col
        sctx.beginPath()
        sctx.arc(p.x, p.y, r * 0.36, 0, Math.PI * 2)
        sctx.fill()
      })
    },
    [
      filterCountry,
      closedSet,
      showRoad,
      showAir,
      showSea,
      showRail,
      showHeat,
      show3D,
      selectedHub,
      hubDegree,
      isAr,
      isHero,
    ],
  )

  // ── Live draw: only moving parts are re-rendered each frame ──────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = canvas.width,
      H = canvas.height
    const vb = vbRef.current
    const uiScale = effDprRef.current
    const zoomFactor = 1200 / vb.w
    const sx = W / vb.w
    const fontFamily = isAr
      ? "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif"
      : "'Plus Jakarta Sans', system-ui, sans-serif"
    const proj = (wx: number, wy: number, wz = 0) =>
      projectAtlasPoint(wx, wy, wz, vb, W, H, show3D)

    // Refresh the offscreen static layer only when view or filters changed.
    const key = `${W}|${H}|${uiScale.toFixed(2)}|${vb.x.toFixed(1)}|${vb.y.toFixed(1)}|${vb.w.toFixed(1)}|${vb.h.toFixed(1)}|${filterCountry}|${scenario}|${showRoad}|${showAir}|${showSea}|${showRail}|${showHeat}|${show3D}|${selectedHub}|${isAr}`
    if (staticKeyRef.current !== key) {
      let sc = staticCanvasRef.current
      if (!sc) {
        sc = document.createElement('canvas')
        sc.width = W
        sc.height = H
        staticCanvasRef.current = sc
      }
      if (sc.width !== W || sc.height !== H) {
        sc.width = W
        sc.height = H
      }
      const sctx = sc.getContext('2d')
      if (sctx) {
        drawStatic(sctx, W, H, vb, uiScale)
        staticKeyRef.current = key
      }
    }
    ctx.drawImage(staticCanvasRef.current!, 0, 0)

    const strokeLiveArc = (
      ax: number,
      ay: number,
      cpx: number,
      cpy: number,
      bx: number,
      by: number,
      peakZ: number,
    ) => {
      if (!show3D) {
        const pA = proj(ax, ay, 0)
        const pC = proj(cpx, cpy, 0)
        const pB = proj(bx, by, 0)
        ctx.beginPath()
        ctx.moveTo(pA.x, pA.y)
        ctx.quadraticCurveTo(pC.x, pC.y, pB.x, pB.y)
        return
      }
      const steps = 18
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const pt = bezierPointAndTangent(ax, ay, cpx, cpy, bx, by, t)
        const p = proj(pt.x, pt.y, 4 * peakZ * t * (1 - t))
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
    }

    // Live corridor overlay — colour + mid-point badge for corridors with real demand
    if (liveCorridors && liveCorridors.size > 0) {
      ME_CORRIDORS.forEach((corr, ci) => {
        if (corr.capacity === 0 || closedSet.has(ci)) return
        const row = liveRow(ci)
        if (!row || (row.trips === 0 && row.parcels === 0)) return
        const a = ME_HUBS[corr.a],
          b = ME_HUBS[corr.b]
        if (filterCountry !== 'all' && a.country !== filterCountry && b.country !== filterCountry)
          return
        const [cwx, cwy] = CORR_CP[ci]
        const peakZ = corrAltitude(corr.kind)
        const load = row.trips / Math.max(1, corr.capacity)
        const liveCol = load >= 1 ? '#FF6B6B' : load >= 0.6 ? '#FFD275' : '#4ADE80'
        // Thickness grows with total demand (rides + parcels); parcels get a
        // distinct lime dashed overlay so the two modes stay distinguishable.
        const demand = row.trips + row.parcels
        const width = Math.max(2, Math.round(2.4 * Math.sqrt(demand))) * uiScale

        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        ctx.strokeStyle = liveCol + 'CC'
        ctx.lineWidth = width
        ctx.setLineDash([])
        ctx.stroke()
        if (row.parcels > 0) {
          ctx.strokeStyle = '#C7FF1A' + 'B3'
          ctx.lineWidth = Math.max(1.4 * uiScale, width * 0.55)
          ctx.setLineDash([6 * uiScale, 4 * uiScale])
          ctx.stroke()
          ctx.setLineDash([])
        }

        const mid = bezierPointAndTangent(a.x, a.y, cwx, cwy, b.x, b.y, 0.5)
        const pMid = proj(mid.x, mid.y, show3D ? peakZ : 0)
        const label = row.parcels > 0 ? `${row.trips} · ${row.parcels}p` : `${row.trips} trips`
        const fSize = Math.max(10, Math.round(10 * uiScale))
        ctx.font = `700 ${fSize}px ${fontFamily}`
        const tw2 = ctx.measureText(label).width
        const bw = tw2 + 12 * uiScale,
          bh = fSize + 7 * uiScale
        ctx.fillStyle = 'rgba(2,13,28,0.9)'
        ctx.strokeStyle = liveCol + '90'
        ctx.lineWidth = 1 * uiScale
        ctx.beginPath()
        ctx.roundRect(pMid.x - bw / 2, pMid.y - bh * 0.72, bw, bh, 4 * uiScale)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = liveCol
        ctx.textAlign = 'center'
        ctx.fillText(label, pMid.x, pMid.y)
      })
    }

    // Twinkling starfield (subtle backdrop)
    stars.forEach((s, i) => {
      const tw = 0.35 + 0.35 * Math.sin(tRef.current * 1.6 + i * 1.7)
      ctx.fillStyle = `rgba(234,246,255,${(0.06 + tw * 0.1).toFixed(3)})`
      const p = proj(s.x, s.y, 0)
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.7, 0.9 * uiScale), 0, Math.PI * 2)
      ctx.fill()
    })

    // Highlighted Route Planner path from NetworkPage
    const plannedSet = new Set<number>(plannedRoute?.hubs ?? [])
    if (plannedRoute && plannedRoute.hubs.length >= 2) {
      for (let i = 0; i < plannedRoute.hubs.length - 1; i++) {
        const hiA = plannedRoute.hubs[i]
        const hiB = plannedRoute.hubs[i + 1]
        const a = ME_HUBS[hiA],
          b = ME_HUBS[hiB]
        if (!a || !b) continue
        const [cwx, cwy] = cpOf(a.x, a.y, b.x, b.y, 0.14)
        const peakZ = 34
        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        ctx.strokeStyle = 'rgba(199,255,26,0.28)'
        ctx.lineWidth = 7 * uiScale
        ctx.setLineDash([])
        ctx.stroke()

        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        ctx.strokeStyle = LIME
        ctx.lineWidth = 2.6 * uiScale
        ctx.setLineDash([8 * uiScale, 5 * uiScale])
        ctx.lineDashOffset = -(tRef.current * 34 * uiScale)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineDashOffset = 0
      }
      plannedRoute.hubs.forEach((hi, idx) => {
        const h = ME_HUBS[hi]
        if (!h) return
        const p = proj(h.x, h.y, 0)
        ctx.strokeStyle = LIME
        ctx.lineWidth = 2 * uiScale
        ctx.beginPath()
        ctx.arc(p.x, p.y, (idx === 0 || idx === plannedRoute.hubs.length - 1 ? 11 : 7) * uiScale, 0, Math.PI * 2)
        ctx.stroke()
      })
    }

    // Selected hub: emphasized corridors with animated dash offset + ring
    if (selectedHub !== null) {
      ME_CORRIDORS.forEach((corr, ci) => {
        if (corr.a !== selectedHub && corr.b !== selectedHub) return
        if (corr.capacity === 0) return
        const a = ME_HUBS[corr.a],
          b = ME_HUBS[corr.b]
        const col = corrColor(corr.kind, closedSet.has(ci))
        const [cwx, cwy] = CORR_CP[ci]
        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, corrAltitude(corr.kind))
        ctx.strokeStyle = closedSet.has(ci) ? RED + 'CC' : col + 'DD'
        ctx.lineWidth = 2.6 * uiScale
        ctx.setLineDash(closedSet.has(ci) ? [6 * uiScale, 4 * uiScale] : [8 * uiScale, 4 * uiScale])
        ctx.lineDashOffset = closedSet.has(ci) ? 0 : -(tRef.current * 28 * uiScale)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineDashOffset = 0
      })
      const sh = ME_HUBS[selectedHub]
      const p = proj(sh.x, sh.y, 0)
      ctx.strokeStyle = '#FFFFFF99'
      ctx.lineWidth = 1.6 * uiScale
      ctx.setLineDash([4 * uiScale, 3 * uiScale])
      ctx.beginPath()
      ctx.arc(p.x, p.y, (sh.r + 8) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Vehicles: rotated crisp vector icons along Bezier tangent (elevated in 3D + ground shadow)
    const vehs = vehRef.current!
    for (let vi = 0; vi < vehs.length; vi++) {
      const v = vehs[vi]
      const corr = ME_CORRIDORS[v.corr]
      if (!corr || corr.capacity === 0) continue
      if (!showRoad && corr.kind === 'road') continue
      if (!showAir && corr.kind === 'air') continue
      if (!showSea && corr.kind === 'sea') continue
      if (!showRail && corr.kind === 'rail') continue
      if (closedSet.has(v.corr)) continue
      const a = ME_HUBS[corr.a],
        b = ME_HUBS[corr.b]
      if (filterCountry !== 'all' && a.country !== filterCountry && b.country !== filterCountry)
        continue
      const [cwx, cwy] = CORR_CP[v.corr]
      const pt = bezierPointAndTangent(a.x, a.y, cwx, cwy, b.x, b.y, v.t)
      const wz = show3D ? 4 * corrAltitude(corr.kind) * v.t * (1 - v.t) : 0
      const p = proj(pt.x, pt.y, wz)
      const pNext = proj(pt.x + pt.dx * 0.01 * v.dir, pt.y + pt.dy * 0.01 * v.dir, wz)
      const angle = Math.atan2(pNext.y - p.y, pNext.x - p.x)
      const col = corrColor(corr.kind, false)
      const size = (corr.kind === 'air' ? 5.2 : 4.2) * uiScale * p.scale

      if (show3D && wz > 4) {
        const pGround = proj(pt.x, pt.y, 0)
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        ctx.beginPath()
        ctx.arc(pGround.x, pGround.y, size * 0.55, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = col + '44'
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 1.9, 0, Math.PI * 2)
      ctx.fill()

      drawVehicleIcon(ctx, corr.kind, p.x, p.y, angle, size, col)
    }

    // Hover halo + press feedback
    if (hoverRef.current !== null) {
      const hub = ME_HUBS[hoverRef.current]
      const col = COUNTRY_META[hub.country].color
      const p = proj(hub.x, hub.y, 0)
      ctx.strokeStyle = col + 'CC'
      ctx.lineWidth = 1.8 * uiScale
      ctx.beginPath()
      ctx.arc(p.x, p.y, (hub.r + 7) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
    }
    if (pressRef.current !== null) {
      const hub = ME_HUBS[pressRef.current]
      const col = COUNTRY_META[hub.country].color
      const p = proj(hub.x, hub.y, 0)
      ctx.fillStyle = col + '28'
      ctx.beginPath()
      ctx.arc(p.x, p.y, (hub.r + 10) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.fill()
    }

    // Breathing pulses: selected hub and high-degree hubs
    ME_HUBS.forEach((hub, hi) => {
      if (filterCountry !== 'all' && hub.country !== filterCountry) return
      const sel = selectedHub === hi
      if (!sel && (hubDegree[hi] ?? 0) < 6) return
      const col = COUNTRY_META[hub.country].color
      const p = proj(hub.x, hub.y, 0)
      const phase = (tRef.current * 0.55 + (hi % 7) * 0.14) % 1
      ctx.globalAlpha = (1 - phase) * (sel ? 0.5 : 0.28)
      ctx.strokeStyle = col
      ctx.lineWidth = 1.2 * uiScale
      ctx.beginPath()
      ctx.arc(p.x, p.y, (hub.r + (6 + phase * 28)) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
    })

    // Favourite hubs — gold star glyph near each saved city
    if (favs.length > 0) {
      ctx.font = `${Math.round(11 * uiScale)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      favs.forEach((hi) => {
        const hub = ME_HUBS[hi]
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        const towerZ = show3D ? 14 + (hubDegree[hi] ?? 1) * 3.4 + (hub.r >= 7 ? 10 : 0) : 0
        const p = proj(hub.x, hub.y, towerZ)
        ctx.fillStyle = '#FFD84A'
        ctx.fillText('★', p.x + (hub.r + 7) * uiScale, p.y - (hub.r + 4) * uiScale)
      })
      ctx.textBaseline = 'alphabetic'
    }

    // Surge visual — pulsing amber rings on active hubs + top-5 corridors
    if (scenario === 'surge') {
      const pulse = 0.5 + 0.5 * Math.sin(tRef.current * 3.5)
      ME_HUBS.forEach((hub) => {
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        const p = proj(hub.x, hub.y, 0)
        ctx.strokeStyle = `rgba(255,210,117,${0.15 + pulse * 0.25})`
        ctx.lineWidth = 1.5 * uiScale
        ctx.beginPath()
        ctx.arc(p.x, p.y, (hub.r + 12 + pulse * 10) * uiScale * p.scale, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.fillStyle = `rgba(255,167,51,${0.05 + pulse * 0.05})`
      ctx.fillRect(0, 0, W, H)

      const sorted = ME_CORRIDORS.map((c, ci) => ({ c, ci }))
        .filter(({ c, ci }) => c.capacity > 0 && !closedSet.has(ci))
        .sort((a, b) => b.c.capacity - a.c.capacity)
        .slice(0, 5)
      sorted.forEach(({ c, ci }) => {
        const a = ME_HUBS[c.a],
          b = ME_HUBS[c.b]
        const [cwx, cwy] = CORR_CP[ci]
        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, corrAltitude(c.kind))
        ctx.strokeStyle = 'rgba(255,167,51,0.6)'
        ctx.lineWidth = 2.8 * uiScale
        ctx.setLineDash([])
        ctx.stroke()
      })
    }

    // Collision-free prioritised hub labels (drawn live so hover/selection always wins)
    const zoomBoost = Math.min(1.22, Math.pow(Math.max(1, zoomFactor), 0.22))
    const labelCandidates: LabelCandidate[] = []
    ME_HUBS.forEach((hub, hi) => {
      if (filterCountry !== 'all' && hub.country !== filterCountry) return
      const deg = hubDegree[hi] ?? 1
      const isSel = selectedHub === hi
      const isHov = hoverRef.current === hi
      const isPlanned = plannedSet.has(hi)
      const isFav = favs.includes(hi)
      const towerZ = show3D ? 14 + deg * 3.4 + (hub.r >= 7 ? 10 : 0) : 0
      const p = proj(hub.x, hub.y, towerZ)
      const baseFont = hub.r >= 7 || hub.kind === 'capital' ? 11.5 : 10
      const priority =
        (isSel ? 1000 : 0) +
        (isHov ? 900 : 0) +
        (isPlanned ? 500 : 0) +
        (isFav ? 300 : 0) +
        (hub.kind === 'capital' || hub.kind === 'hub' ? 100 : 0) +
        hub.r * 8 +
        deg * 2
      labelCandidates.push({
        hi,
        text: isAr ? hub.ar : hub.en,
        hx: p.x,
        hy: p.y,
        r: Math.max(4, hub.r * uiScale * p.scale),
        color: isPlanned ? LIME : COUNTRY_META[hub.country].color,
        fontSize: Math.round(baseFont * uiScale * zoomBoost),
        priority,
        forceShow: isSel || isHov || isPlanned,
      })
    })
    const placedLabels = placeHubLabels(
      ctx,
      labelCandidates,
      fontFamily,
      10 * uiScale,
      6 * uiScale,
      4 * uiScale,
    )
    placedLabels.forEach((lbl) => {
      ctx.fillStyle = 'rgba(2,13,28,0.86)'
      ctx.strokeStyle = lbl.forceShow ? lbl.color + 'AA' : lbl.color + '48'
      ctx.lineWidth = (lbl.forceShow ? 1.1 : 0.75) * uiScale
      ctx.beginPath()
      ctx.roundRect(lbl.px, lbl.py, lbl.pw, lbl.ph, 4 * uiScale)
      ctx.fill()
      ctx.stroke()
      ctx.font = `600 ${lbl.fontSize}px ${fontFamily}`
      ctx.fillStyle = '#EDF8FF'
      ctx.textAlign = lbl.align
      ctx.fillText(lbl.text, lbl.tx, lbl.ty)
    })

    // Hover tooltip HUD (when hovering a hub and not dragging)
    if (hoverRef.current !== null && !dragRef.current?.moved) {
      const hi = hoverRef.current
      const hub = ME_HUBS[hi]
      const deg = hubDegree[hi] ?? 0
      const openCount = ME_CORRIDORS.filter(
        (c, ci) => !closedSet.has(ci) && (c.a === hi || c.b === hi),
      ).length
      const p = proj(hub.x, hub.y, show3D ? 18 + deg * 3.4 : 0)
      const title = `${isAr ? hub.ar : hub.en} · ${COUNTRY_META[hub.country][isAr ? 'ar' : 'en']}`
      const sub = isAr
        ? `${openCount}/${deg} مسارات مفتوحة · انقر للتفاصيل`
        : `${openCount}/${deg} open corridors · Click to inspect`
      const fTitle = Math.round(11.5 * uiScale)
      const fSub = Math.round(10 * uiScale)
      ctx.font = `700 ${fTitle}px ${fontFamily}`
      const w1 = ctx.measureText(title).width
      ctx.font = `500 ${fSub}px ${fontFamily}`
      const w2 = ctx.measureText(sub).width
      const boxW = Math.max(w1, w2) + 20 * uiScale
      const boxH = 40 * uiScale
      const bx = Math.max(10 * uiScale, Math.min(W - boxW - 10 * uiScale, p.x - boxW / 2))
      const by = Math.max(38 * uiScale, p.y - boxH - 18 * uiScale)
      ctx.fillStyle = 'rgba(3, 14, 28, 0.94)'
      ctx.strokeStyle = COUNTRY_META[hub.country].color + 'AA'
      ctx.lineWidth = 1.2 * uiScale
      ctx.beginPath()
      ctx.roundRect(bx, by, boxW, boxH, 7 * uiScale)
      ctx.fill()
      ctx.stroke()
      ctx.textAlign = 'left'
      ctx.font = `700 ${fTitle}px ${fontFamily}`
      ctx.fillStyle = '#EDF8FF'
      ctx.fillText(title, bx + 10 * uiScale, by + 16 * uiScale)
      ctx.font = `500 ${fSub}px ${fontFamily}`
      ctx.fillStyle = '#9BC2DC'
      ctx.fillText(sub, bx + 10 * uiScale, by + 31 * uiScale)
    }

    if (!isHero) {
      // HUD: top-center mode badge
      const badgeFont = Math.round(10.5 * uiScale)
      ctx.font = `700 ${badgeFont}px ${fontFamily}`
      const badge = isAr
        ? `الشرق الأوسط · ${show3D ? 'عرض ثلاثي الأبعاد' : 'محاكاة'}`
        : `MIDDLE EAST · ${show3D ? '3D VIEW' : 'SIMULATION'}`
      const bw = ctx.measureText(badge).width + 22 * uiScale
      const bh = 22 * uiScale
      const bx = (W - bw) / 2
      const by = 12 * uiScale
      ctx.fillStyle = 'rgba(2,13,28,0.88)'
      ctx.strokeStyle = 'rgba(22,199,242,0.38)'
      ctx.lineWidth = 1 * uiScale
      ctx.beginPath()
      ctx.roundRect(bx, by, bw, bh, 6 * uiScale)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#8FE4FA'
      ctx.textAlign = 'center'
      ctx.fillText(badge, W / 2, by + bh * 0.68)

      // HUD: top-right compass (clean spacing between 'N' and north pointer)
      const cx2 = W - 28 * uiScale
      const cy2 = 28 * uiScale
      const cr = 16 * uiScale
      ctx.strokeStyle = CYAN + '70'
      ctx.lineWidth = 1.1 * uiScale
      ctx.fillStyle = 'rgba(2,13,28,0.85)'
      ctx.beginPath()
      ctx.arc(cx2, cy2, cr, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#EAF6FF'
      ctx.font = `700 ${Math.round(9 * uiScale)}px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.fillText('N', cx2, cy2 - cr + 10.5 * uiScale)
      ctx.fillStyle = CYAN
      ctx.beginPath()
      ctx.moveTo(cx2, cy2 - 1 * uiScale)
      ctx.lineTo(cx2 - 4 * uiScale, cy2 + 7 * uiScale)
      ctx.lineTo(cx2 + 4 * uiScale, cy2 + 7 * uiScale)
      ctx.closePath()
      ctx.fill()
    }

    // HUD: dynamic km scale bar (bottom-left in panel; bottom-end in hero)
    const scaleBar = computeScaleBar(vb.w, W, uiScale)
    const sbX = isHero && !isAr ? W - scaleBar.px - 20 * uiScale : 16 * uiScale
    const sbY = H - 16 * uiScale
    ctx.strokeStyle = '#9BC2DC'
    ctx.lineWidth = 1.5 * uiScale
    ctx.beginPath()
    ctx.moveTo(sbX, sbY - 5 * uiScale)
    ctx.lineTo(sbX, sbY)
    ctx.lineTo(sbX + scaleBar.px, sbY)
    ctx.lineTo(sbX + scaleBar.px, sbY - 5 * uiScale)
    ctx.stroke()
    ctx.font = `600 ${Math.round(10 * uiScale)}px ${fontFamily}`
    ctx.fillStyle = '#B8D4E8'
    ctx.textAlign = 'left'
    ctx.fillText(`≈${scaleBar.km} ${isAr ? 'كم' : 'km'}`, sbX + 2 * uiScale, sbY - 8 * uiScale)
  }, [
    scenario,
    filterCountry,
    selectedHub,
    showRoad,
    showAir,
    showSea,
    showRail,
    showHeat,
    show3D,
    closedSet,
    isAr,
    isHero,
    stars,
    hubDegree,
    drawStatic,
    favs,
    liveCorridors,
    liveRow,
    plannedRoute,
  ])

  drawRef.current = draw

  // Draw a static frame even when reduced motion is enabled. The previous
  // loop skipped its first draw and permanently stopped after a preference
  // change; this version draws on mount, pauses animation, and resumes cleanly.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let running = true
    let frameId = 0
    reducedMotionRef.current = mq.matches

    const stop = () => {
      if (frameId) window.cancelAnimationFrame(frameId)
      frameId = 0
      rafRef.current = 0
    }
    const frame = () => {
      if (!running) return
      if (!visibleRef.current) {
        frameId = 0
        rafRef.current = 0
        return
      }
      if (!mq.matches) {
        tRef.current += 0.016
        const spd = surgeRef.current
        const vehicles = vehRef.current ?? []
        for (const vehicle of vehicles) {
          let next = vehicle.t + vehicle.spd * spd * vehicle.dir
          let direction: 1 | -1 = vehicle.dir
          if (next > 1) {
            next = 2 - next
            direction = -1
          } else if (next < 0) {
            next = -next
            direction = 1
          }
          vehicle.t = next
          vehicle.dir = direction
        }
        draw()
      }
      frameId = window.requestAnimationFrame(frame)
      rafRef.current = frameId
    }
    const start = () => {
      if (!frameId && running && !mq.matches && visibleRef.current) {
        frameId = window.requestAnimationFrame(frame)
        rafRef.current = frameId
      }
    }
    resumeAnimationRef.current = start
    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches
      if (event.matches) {
        stop()
        draw()
      } else {
        start()
      }
    }

    draw()
    start()
    mq.addEventListener('change', onMotionChange)
    return () => {
      running = false
      resumeAnimationRef.current = () => {}
      stop()
      mq.removeEventListener('change', onMotionChange)
    }
  }, [draw])

  // React state changes (filters, selection, scenario, favourites) must still
  // repaint the canvas while animation is intentionally paused.
  useEffect(() => {
    if (reducedMotionRef.current) draw()
  }, [draw])

  // ── Zoom / pan (ref-mutating so gestures never re-render React) ──────────
  function heroDefaultViewBox(aspect: number, rtl: boolean): ViewBox {
    const safeAspect = Math.max(0.45, Math.min(2.6, aspect))
    if (safeAspect >= 1.15) {
      const h = 880
      const w = h * safeAspect
      // Shift region slightly away from the start-side minimal hero overlay on wide viewports
      const x = rtl ? 590 - w * 0.4 : 610 - w * 0.62
      return { x, y: 10, w, h }
    }
    const w = 1120
    const h = w / safeAspect
    return { x: 40, y: 420 - h * 0.44, w, h }
  }
  function clampBox(vb: ViewBox): ViewBox {
    if (!isHero) {
      return {
        x: Math.max(0, Math.min(1200 - vb.w, vb.x)),
        y: Math.max(0, Math.min(900 - vb.h, vb.y)),
        w: vb.w,
        h: vb.h,
      }
    }
    return {
      x: Math.max(-480, Math.min(1680 - vb.w, vb.x)),
      y: Math.max(-180, Math.min(1080 - vb.h, vb.y)),
      w: vb.w,
      h: vb.h,
    }
  }
  function zoomTo(factor: number, anchorX?: number, anchorY?: number) {
    const v = vbRef.current
    userMovedCameraRef.current = true
    if (isHero) {
      const aspect = Math.max(0.45, Math.min(2.6, aspectRef.current))
      const maxW = Math.max(1200, 880 * aspect)
      const nw = Math.min(maxW, Math.max(240, v.w * factor))
      const nh = nw / aspect
      const ax = anchorX !== undefined ? anchorX : v.x + v.w / 2
      const ay = anchorY !== undefined ? anchorY : v.y + v.h / 2
      vbRef.current = clampBox({
        x: ax - ((ax - v.x) / v.w) * nw,
        y: ay - ((ay - v.y) / v.h) * nh,
        w: nw,
        h: nh,
      })
      return
    }
    const nw = Math.min(1200, Math.max(200, v.w * factor))
    const nh = Math.min(900, Math.max(150, v.h * factor))
    const ax = anchorX !== undefined ? anchorX : v.x + v.w / 2
    const ay = anchorY !== undefined ? anchorY : v.y + v.h / 2
    vbRef.current = clampBox({
      x: ax - ((ax - v.x) / v.w) * nw,
      y: ay - ((ay - v.y) / v.h) * nh,
      w: nw,
      h: nh,
    })
  }
  function hitHub(clientX: number, clientY: number): number | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const vb = vbRef.current
    const uiScale = effDprRef.current
    const px = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width
    const py = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height
    let best = -1,
      bestD = Infinity
    ME_HUBS.forEach((h, hi) => {
      if (filterCountry !== 'all' && h.country !== filterCountry) return
      const pBase = projectAtlasPoint(h.x, h.y, 0, vb, canvas.width, canvas.height, show3D)
      let d = Math.hypot(pBase.x - px, pBase.y - py)
      if (show3D) {
        const towerZ = 14 + (hubDegree[hi] ?? 1) * 3.4 + (h.r >= 7 ? 10 : 0)
        const pTop = projectAtlasPoint(h.x, h.y, towerZ, vb, canvas.width, canvas.height, true)
        d = Math.min(d, Math.hypot(pTop.x - px, pTop.y - py))
      }
      const hitRadius = Math.max(20 * uiScale, (h.r + 10) * (canvas.width / vb.w))
      if (d < hitRadius && d < bestD) {
        bestD = d
        best = hi
      }
    })
    return best >= 0 ? best : null
  }
  function handleWheel(e: React.WheelEvent) {
    if (isHero && !e.ctrlKey && !e.metaKey) return
    if (isHero) e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const vb = vbRef.current
    const wx = ((e.clientX - rect.left) / rect.width) * vb.w + vb.x
    const wy = ((e.clientY - rect.top) / rect.height) * vb.h + vb.y
    zoomTo(e.deltaY > 0 ? 1.12 : 0.9, wx, wy)
    if (reducedMotionRef.current) draw()
  }
  function handleMouseDown(e: React.MouseEvent) {
    const vb = vbRef.current
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: vb.x, oy: vb.y, moved: false }
    pressRef.current = hoverRef.current
    if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing'
  }
  function handleMouseMove(e: React.MouseEvent) {
    const canvas = canvasRef.current
    const drag = dragRef.current
    if (!canvas) return
    if (drag) {
      const vb = vbRef.current
      const scaleX = vb.w / canvas.clientWidth,
        scaleY = vb.h / canvas.clientHeight
      const dx = (e.clientX - drag.sx) * scaleX
      const dy = (e.clientY - drag.sy) * scaleY
      if (Math.abs(dx) + Math.abs(dy) > 2) {
        drag.moved = true
        userMovedCameraRef.current = true
      }
      vbRef.current = clampBox({ ...vb, x: drag.ox - dx, y: drag.oy - dy })
      if (reducedMotionRef.current) draw()
      return
    }
    hoverRef.current = hitHub(e.clientX, e.clientY)
    canvas.style.cursor = hoverRef.current !== null ? 'pointer' : isHero ? 'grab' : 'crosshair'
    if (reducedMotionRef.current) draw()
  }
  function handleMouseUp() {
    if (dragRef.current?.moved) suppressClickRef.current = true
    dragRef.current = null
    pressRef.current = null
    if (canvasRef.current)
      canvasRef.current.style.cursor =
        hoverRef.current !== null ? 'pointer' : isHero ? 'grab' : 'crosshair'
  }

  // Touch: one-finger pan, two-finger pinch (zoom anchored at pinch midpoint)
  function handleTouchStart(e: React.TouchEvent) {
    const vb = vbRef.current
    if (e.touches.length === 1) {
      const t = e.touches[0]
      touchRef.current = {
        mode: 'pan',
        sx: t.clientX,
        sy: t.clientY,
        ox: vb.x,
        oy: vb.y,
        dist: 0,
        moved: false,
      }
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      touchRef.current = {
        mode: 'pinch',
        sx: (t1.clientX + t2.clientX) / 2,
        sy: (t1.clientY + t2.clientY) / 2,
        ox: vb.x,
        oy: vb.y,
        dist: Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || 1,
        moved: true,
      }
    }
  }
  function handleTouchMove(e: React.TouchEvent) {
    const st = touchRef.current
    const canvas = canvasRef.current
    if (!st.mode || !canvas) return
    const vb = vbRef.current
    if (st.mode === 'pan' && e.touches.length === 1) {
      const t = e.touches[0]
      const dxPx = t.clientX - st.sx
      const dyPx = t.clientY - st.sy
      if (Math.abs(dxPx) + Math.abs(dyPx) > 6) {
        st.moved = true
        userMovedCameraRef.current = true
      }
      const scaleX = vb.w / canvas.clientWidth
      const scaleY = vb.h / canvas.clientHeight
      vbRef.current = clampBox({ ...vb, x: st.ox - dxPx * scaleX, y: st.oy - dyPx * scaleY })
      if (reducedMotionRef.current) draw()
    } else if (st.mode === 'pinch' && e.touches.length >= 2) {
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const nd = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
      if (nd > 0) {
        const rect = canvas.getBoundingClientRect()
        const mx = (t1.clientX + t2.clientX) / 2
        const my = (t1.clientY + t2.clientY) / 2
        const wx = ((mx - rect.left) / rect.width) * vb.w + vb.x
        const wy = ((my - rect.top) / rect.height) * vb.h + vb.y
        zoomTo(st.dist / nd, wx, wy)
        st.dist = nd
        if (reducedMotionRef.current) draw()
      }
    }
  }
  function handleTouchEnd(e: React.TouchEvent) {
    const st = touchRef.current
    const vb = vbRef.current
    if (st.mode === 'pinch') suppressClickRef.current = true
    if (e.touches.length === 0) {
      if (st.mode === 'pan' && st.moved) suppressClickRef.current = true
      st.mode = null
    } else if (e.touches.length === 1 && st.mode === 'pinch') {
      // pinch → pan handoff with the remaining finger
      const t = e.touches[0]
      st.mode = 'pan'
      st.sx = t.clientX
      st.sy = t.clientY
      st.ox = vb.x
      st.oy = vb.y
      st.moved = true
    }
  }

  // Hub click / tap
  function handleCanvasClick(e: React.MouseEvent) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const hit = hitHub(e.clientX, e.clientY)
    setSelectedHub(hit === null ? null : hit === selectedHub ? null : hit)
    setShowAllCorridors(false)
  }

  const selHub = selectedHub !== null ? ME_HUBS[selectedHub] : null
  const selCorridors =
    selectedHub !== null
      ? ME_CORRIDORS.map((c, i) => ({ ...c, i })).filter(
          (c) => c.a === selectedHub || c.b === selectedHub,
        )
      : []

  // City search: index compares lowercase names, starts-with ranks first so
  // the first keystroke already surfaces the intended city.
  const searchResults = useMemo(() => {
    const raw = cityQuery.trim()
    const q = normLatin(raw)
    const arQ = raw.replace(/\s+/g, '')
    if (!q && !arQ) return [] as { hi: number; hub: (typeof ME_HUBS)[number] }[]
    const starts: { hi: number; hub: (typeof ME_HUBS)[number] }[] = []
    const contains: { hi: number; hub: (typeof ME_HUBS)[number] }[] = []
    ME_HUBS.forEach((hub, hi) => {
      const idx = HUB_SEARCH_INDEX[hi]
      const enMatch = q && (idx.n.startsWith(q) || idx.n.includes(q))
      const arMatch = arQ && (idx.na.startsWith(arQ) || idx.na.includes(arQ))
      if (enMatch || arMatch || idx.ar.startsWith(raw)) starts.push({ hub, hi })
      else if ((q && idx.en.includes(q)) || (arQ && idx.ar.includes(arQ))) contains.push({ hub, hi })
    })
    return [...starts, ...contains].slice(0, 8)
  }, [cityQuery])
  useEffect(() => {
    setSearchActive(0)
  }, [cityQuery])
  function handleSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    const results = cityQuery.trim() ? searchResults : topHubs.map(({ hi, hub }) => ({ hi, hub }))
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (results.length === 0) return
      e.preventDefault()
      if (cityQuery.trim()) {
        setSearchActive((a) =>
          e.key === 'ArrowDown'
            ? (a + 1) % results.length
            : (a - 1 + results.length) % results.length,
        )
      } else {
        setHubListActive((a) =>
          e.key === 'ArrowDown'
            ? (a + 1) % results.length
            : (a - 1 + results.length) % results.length,
        )
      }
    } else if (e.key === 'Enter') {
      const idx = cityQuery.trim() ? searchActive : hubListActive
      const pick = results[idx] ?? results[0]
      if (pick) focusHub(pick.hi)
    } else if (e.key === 'Escape') {
      setCityQuery('')
      ;(e.target as HTMLInputElement).blur()
    }
  }

  function handleCanvasKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
    const len = hubsByDegree.length
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      setCanvasKbIdx((i) => {
        const next = i === null ? 0 : (i + 1) % len
        setSelectedHub(hubsByDegree[next])
        return next
      })
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      setCanvasKbIdx((i) => {
        const next = i === null ? len - 1 : (i - 1 + len) % len
        setSelectedHub(hubsByDegree[next])
        return next
      })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (canvasKbIdx !== null) focusHub(hubsByDegree[canvasKbIdx])
    } else if (e.key === 'Escape') {
      setSelectedHub(null)
      setCanvasKbIdx(null)
    } else if (e.key === 'r' || e.key === 'R') {
      randomHub()
    }
  }
  function focusHub(hi: number) {
    setSelectedHub(hi)
    setCityQuery('')
    const hub = ME_HUBS[hi]
    const w = 420,
      h = 315
    vbRef.current = {
      x: Math.max(0, Math.min(1200 - w, hub.x - w / 2)),
      y: Math.max(0, Math.min(900 - h, hub.y - h / 2)),
      w,
      h,
    }
  }
  // ── Stickiness: favourites, deep links, keyboard, ticker ─────────────────
  const randomHub = () => focusHub(Math.floor(Math.random() * ME_HUBS.length))
  const toggleFav = (hi: number) =>
    setFavs((f) => (f.includes(hi) ? f.filter((x) => x !== hi) : [...f, hi]))
  const copyLink = async () => {
    try {
      // V7: build the URL inline from current state instead of relying on the effect
      const p = new URLSearchParams()
      if (selectedHub !== null) p.set('hub', String(selectedHub))
      if (filterCountry !== 'all') p.set('c', filterCountry)
      const qs = p.toString()
      const url = `${window.location.origin}${window.location.pathname}${qs ? '#' + qs : ''}`
      await navigator.clipboard.writeText(url)
      setToast(isAr ? 'تم نسخ الرابط' : 'Link copied')
    } catch {
      setToast(isAr ? 'انسخ الرابط من شريط العنوان' : 'Copy the link from the address bar')
    }
  }

  // Restore the visitor's last view; a deep link (#hub=12&c=SA) wins over saved state.
  useEffect(() => {
    if (isHero) return
    try {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      const saved = JSON.parse(window.localStorage.getItem('wasel.atlas.view') ?? '{}')
      const hubValue = hash.get('hub') ?? saved.hub
      const hub = hubValue === null || hubValue === undefined || hubValue === '' ? NaN : Number(hubValue)
      if (Number.isInteger(hub) && ME_HUBS[hub]) setSelectedHub(hub)
      const c = (hash.get('c') ?? saved.country) as Country | 'all' | undefined
      if (c === 'all' || (typeof c === 'string' && Object.hasOwn(COUNTRY_META, c)))
        setFilterCountry(c as Country | 'all')
      if (saved.kinds) {
        setShowRoad(saved.kinds.road !== false)
        setShowAir(saved.kinds.air !== false)
        setShowSea(saved.kinds.sea !== false)
        setShowRail(saved.kinds.rail !== false)
        setShowHeat(saved.kinds.heat !== false)
      }
      if (Array.isArray(saved.favs))
        setFavs(saved.favs.filter((hi: unknown) => typeof hi === 'number' && Number.isInteger(hi) && hi >= 0 && hi < ME_HUBS.length))
      if (typeof saved.show3D === 'boolean') setShow3D(saved.show3D)
      if (scenarioProp === undefined && typeof saved.scenario === 'string' && Object.hasOwn(ME_SCENARIOS, saved.scenario))
        setInnerScenario(saved.scenario as MEScenario)
    } catch {
      /* private mode: start fresh */
    }
  }, [isHero])

  // Persist the view so returning visitors land where they left off.
  useEffect(() => {
    if (isHero) return
    const state = {
      hub: selectedHub,
      country: filterCountry,
      scenario,
      kinds: { road: showRoad, air: showAir, sea: showSea, rail: showRail, heat: showHeat },
      favs,
      show3D,
    }
    try {
      window.localStorage.setItem('wasel.atlas.view', JSON.stringify(state))
    } catch {
      /* ignore */
    }
    const p = new URLSearchParams()
    if (selectedHub !== null) p.set('hub', String(selectedHub))
    if (filterCountry !== 'all') p.set('c', filterCountry)
    const qs = p.toString()
    window.history.replaceState(null, '', qs ? `#${qs}` : window.location.pathname)
  }, [
    isHero,
    selectedHub,
    filterCountry,
    scenario,
    showRoad,
    showAir,
    showSea,
    showRail,
    showHeat,
    favs,
    show3D,
  ])

  // Keyboard shortcuts: R explore, +/− zoom, 3 toggle 3D, Esc clear.
  // Mount-once is enough: handlers only touch refs and stable setters.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'CANVAS') return
      if (e.key === 'r' || e.key === 'R') randomHub()
      else if (e.key === '3') setShow3D((v) => !v)
      else if (e.key === '+' || e.key === '=') zoomTo(1 / 0.7)
      else if (e.key === '-') zoomTo(0.7)
      else if (e.key === 'Escape') setSelectedHub(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Rotating insight ticker + toast auto-clear.
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 5200)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  // HiDPI ResizeObserver — scale up to 2400x1800 so text and curves stay crisp on Retina/4K displays.
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const dpr = window.devicePixelRatio || 1
      const cssW = Math.max(1, entry.contentRect.width)
      const cssH = Math.max(1, entry.contentRect.height)
      const rawW = Math.round(cssW * dpr)
      const rawH = Math.round(cssH * dpr)
      const newW = Math.min(rawW, 2400)
      const newH = Math.min(rawH, 1800)
      effDprRef.current = newW / cssW
      if (isHero) {
        const aspect = cssW / cssH
        aspectRef.current = aspect
        if (!userMovedCameraRef.current) {
          vbRef.current = heroDefaultViewBox(aspect, isAr)
        }
      }
      const canvas = canvasRef.current
      if (canvas && (canvas.width !== newW || canvas.height !== newH)) {
        canvas.width = newW
        canvas.height = newH
        staticKeyRef.current = '' // invalidate static cache
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [isHero, isAr])

  useEffect(() => {
    if (isHero && !userMovedCameraRef.current) {
      vbRef.current = heroDefaultViewBox(aspectRef.current, isAr)
      staticKeyRef.current = ''
    }
  }, [isHero, isAr])

  // Pause the RAF loop when the atlas scrolls out of the viewport; resume on re-entry.
  // Uses a ref so the frame loop can read it without a React dependency.
  const visibleRef = useRef(true)
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) {
          if (reducedMotionRef.current) drawRef.current()
          else resumeAnimationRef.current()
        }
      },
      { threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const focusRoute = () => {
    if (!plannedRoute || plannedRoute.hubs.length < 2) return
    const pts = plannedRoute.hubs.map((hi) => ME_HUBS[hi]).filter(Boolean)
    if (pts.length === 0) return
    const minX = Math.min(...pts.map((p) => p.x))
    const maxX = Math.max(...pts.map((p) => p.x))
    const minY = Math.min(...pts.map((p) => p.y))
    const maxY = Math.max(...pts.map((p) => p.y))
    const pad = 90
    const spanW = Math.max(240, maxX - minX + pad * 2)
    const spanH = Math.max(180, maxY - minY + pad * 2)
    const w = Math.min(1200, Math.max(spanW, (spanH * 4) / 3))
    const h = Math.min(900, (w * 3) / 4)
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    vbRef.current = {
      x: Math.max(0, Math.min(1200 - w, cx - w / 2)),
      y: Math.max(0, Math.min(900 - h, cy - h / 2)),
      w,
      h,
    }
    staticKeyRef.current = ''
  }

  const btnCls = (active: boolean) =>
    [
      'inline-flex items-center gap-1 rounded-full border px-3 h-8 text-xs font-bold transition-all cursor-pointer active:scale-[0.97]',
      active
        ? 'border-[#16C7F2] bg-[#16C7F2]/10 text-[#16C7F2]'
        : 'border-[#1e3e5a] text-[#7DA4C0] hover:border-[#16C7F2]/50 hover:bg-[#0a1a30]',
    ].join(' ')
  const countries = Object.keys(COUNTRY_META) as Country[]

  if (isHero) {
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ background: BG }}>
        <div ref={containerRef} className="relative h-full w-full">
          <canvas
            ref={canvasRef}
            width={1420}
            height={880}
            tabIndex={0}
            className="block h-full w-full cursor-grab select-none touch-none focus:outline-2 focus:outline-[#16C7F2]/60 focus:outline-offset-[-2px]"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onClick={handleCanvasClick}
            onKeyDown={handleCanvasKeyDown}
            onBlur={() => setCanvasKbIdx(null)}
            aria-label={
              isAr
                ? `خريطة شبكة الشرق الأوسط — ${selectedHub !== null ? ME_HUBS[selectedHub].ar : 'لا مدينة محددة'}`
                : `Middle East mobility network map — ${selectedHub !== null ? ME_HUBS[selectedHub].en : 'no city selected'}`
            }
          />
        </div>

        <div className="absolute start-4 top-4 z-20 rounded-full border border-white/10 bg-[#030e1c]/75 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-[#9BC2DC] backdrop-blur-md">
          {isAr ? 'شبكة توضيحية · بيانات محاكاة' : 'Illustrative network · Simulated data'}
        </div>

        {/* Minimal floating map controls (top-end) */}
        <div className="absolute end-4 top-4 z-20 flex items-center gap-1 rounded-full border border-white/15 bg-[#030e1c]/82 p-1 backdrop-blur-md">
          <button
            type="button"
            aria-pressed={show3D}
            onClick={() => setShow3D((v) => !v)}
            className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors ${
              show3D ? 'bg-wasel-lime/20 text-wasel-lime' : 'text-[#9BC2DC] hover:text-wasel-text'
            }`}
          >
            3D
          </button>
          <button
            type="button"
            aria-label={isAr ? 'تصغير' : 'Zoom out'}
            onClick={() => zoomTo(1.2)}
            className="grid size-7 cursor-pointer place-items-center rounded-full text-sm font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
          >
            −
          </button>
          <button
            type="button"
            aria-label={isAr ? 'إعادة ضبط العرض' : 'Reset map view'}
            onClick={() => {
              userMovedCameraRef.current = false
              setSelectedHub(null)
              vbRef.current = heroDefaultViewBox(aspectRef.current, isAr)
              staticKeyRef.current = ''
              if (reducedMotionRef.current) draw()
            }}
            className="grid size-7 cursor-pointer place-items-center rounded-full text-xs font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
          >
            ⊡
          </button>
          <button
            type="button"
            aria-label={isAr ? 'تكبير' : 'Zoom in'}
            onClick={() => zoomTo(0.8)}
            className="grid size-7 cursor-pointer place-items-center rounded-full text-sm font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
          >
            +
          </button>
        </div>

        {/* Compact floating hub details when a city is clicked */}
        {selHub && (
          <aside
            aria-live="polite"
            className="absolute end-4 bottom-10 z-20 w-80 max-w-[calc(100%-2rem)] rounded-2xl border border-wasel-cyan/35 bg-[#030e1c]/92 p-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: COUNTRY_META[selHub.country].color }}
                  aria-hidden="true"
                />
                <h3 className="font-grotesk text-sm font-bold text-[#eaf6ff]">
                  {isAr ? selHub.ar : selHub.en}
                </h3>
                <span className="text-xs text-[#8CB0C8]">
                  {COUNTRY_META[selHub.country][isAr ? 'ar' : 'en']}
                </span>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'إغلاق' : 'Close'}
                onClick={() => setSelectedHub(null)}
                className="grid size-6 cursor-pointer place-items-center rounded-md text-xs text-[#8CB0C8] hover:text-wasel-cyan"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-[#9BC2DC]">
              {selCorridors.filter((c) => !closedSet.has(c.i)).length}/{selCorridors.length}{' '}
              {isAr ? 'مسارات مفتوحة' : 'open corridors'}
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {selCorridors.slice(0, 3).map((c) => {
                const other = ME_HUBS[c.a === selectedHub ? c.b : c.a]
                const isClosed = closedSet.has(c.i)
                const col = corrColor(c.kind, isClosed)
                return (
                  <li
                    key={c.i}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#020d1c]/85 px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#eaf6ff]">
                        {isAr ? `${other.ar} ← ${selHub.ar}` : `${selHub.en} → ${other.en}`}
                      </p>
                      <p className="text-[11px] text-[#7DA4C0]">
                        <span style={{ color: col }} className="font-bold uppercase">
                          {c.kind}
                        </span>{' '}
                        · {Math.round(c.minutes / 60)}h
                      </p>
                    </div>
                    {!isClosed && onCorridorAction && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => onCorridorAction('ride', selHub.en, other.en)}
                          className="cursor-pointer rounded-lg border border-wasel-cyan/40 bg-wasel-cyan/12 px-2 py-1 text-[11px] font-bold text-wasel-cyan hover:bg-wasel-cyan/22"
                        >
                          {isAr ? 'رحلة' : 'Ride'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCorridorAction('parcel', selHub.en, other.en)}
                          className="cursor-pointer rounded-lg border border-wasel-lime/40 bg-wasel-lime/12 px-2 py-1 text-[11px] font-bold text-wasel-lime hover:bg-wasel-lime/22"
                        >
                          {isAr ? 'طرد' : 'Parcel'}
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </aside>
        )}
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-0 overflow-hidden rounded-2xl border border-[#1a3050]"
      style={{ background: BG }}
    >
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[#1a3050] px-4 py-3">
        <span className="font-bold text-sm text-[#eaf6ff]">
          {isAr ? 'شرق الأوسط | نظام التنقل' : 'Middle East  ·  Mobility OS'}
        </span>
        <span className="rounded-full border border-[#1e3e5a] px-2.5 py-0.5 text-[0.7rem] font-bold text-[#6a95b0]">
          {ME_HUBS.length} {isAr ? 'مدينة' : 'cities'} ·{' '}
          {ME_CORRIDORS.filter((c) => c.capacity > 0).length} {isAr ? 'مسار' : 'corridors'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1e4a30] bg-[rgba(30,80,50,0.4)] px-2.5 py-0.5 text-[0.7rem] font-bold text-[#5dd97a]">
          <span className="size-1.5 rounded-full bg-[#5dd97a]" aria-hidden="true" />
          {isAr ? 'محاكاة — بيانات اصطناعية' : 'Vehicle sim · Live corridor data'}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" className={btnCls(true)} onClick={randomHub} title="R">
            {isAr ? '🎧 استكشف مدينة' : '🎧 Surprise me'}
          </button>
          <button type="button" className={btnCls(true)} onClick={() => void copyLink()}>
            {isAr ? '🔗 انسخ الرابط' : '🔗 Copy link'}
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 border-b border-[#1a3050] px-4 py-1.5">
        <span className="size-1.5 shrink-0 rounded-full bg-[#C7FF1A]" aria-hidden="true" />
        <p className="truncate text-[0.72rem] font-semibold text-[#9ab8cc]">
          {insights[tick % insights.length][isAr ? 'ar' : 'en']}
        </p>
        {toast && (
          <span className="ml-auto rounded-full bg-[#16C7F2]/15 px-2 py-0.5 text-[0.68rem] font-bold text-[#16C7F2]">
            {toast}
          </span>
        )}
      </div>
      {favs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1a3050] px-4 py-2">
          <span className="text-[0.7rem] font-bold text-[#6a95b0]">
            {isAr ? '★ مدنك المفضلة' : '★ Your cities'}
          </span>
          {favs.map((hi) => (
            <button
              key={hi}
              type="button"
              className={btnCls(hi === selectedHub)}
              onClick={() => focusHub(hi)}
            >
              {isAr ? ME_HUBS[hi].ar : ME_HUBS[hi].en}
            </button>
          ))}
        </div>
      )}

      {/* ── Scenario + layer toggles ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1a3050] px-4 py-2.5">
        <select
          value={scenario}
          onChange={(e) => chooseScenario(e.target.value as MEScenario)}
          className="rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-2.5 h-8 text-xs font-bold text-[#eaf6ff] cursor-pointer hover:border-[#16C7F2]/50 transition-colors"
        >
          {scenarioKeys.map((k) => (
            <option key={k} value={k}>
              {ME_SCENARIOS[k][isAr ? 'ar' : 'en']}
            </option>
          ))}
        </select>
        {/* V2: border_closure badge — list which specific corridors are closed */}
        {scenario === 'border_closure' && scenarioMeta.closedCorridors.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {scenarioMeta.closedCorridors.map((ci) => {
              const c = ME_CORRIDORS[ci]
              if (!c) return null
              const aName = isAr ? ME_HUBS[c.a].ar : ME_HUBS[c.a].en
              const bName = isAr ? ME_HUBS[c.b].ar : ME_HUBS[c.b].en
              return (
                <span
                  key={ci}
                  className="inline-flex items-center gap-0.5 rounded-full border border-red-800/50 bg-red-900/30 px-2 py-0.5 text-[0.65rem] font-bold text-red-400"
                >
                  {aName}-{bName} ✕
                </span>
              )
            })}
          </div>
        )}
        <select
          value={filterCountry}
          onChange={(e) => setFilterCountry(e.target.value as Country | 'all')}
          className="rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-2.5 h-8 text-xs font-bold text-[#eaf6ff] cursor-pointer hover:border-[#16C7F2]/50 transition-colors"
        >
          <option value="all">{isAr ? 'كل الدول' : 'All countries'}</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {COUNTRY_META[c][isAr ? 'ar' : 'en']}
            </option>
          ))}
        </select>
        <div className="flex gap-1.5 flex-wrap">
          {(
            [
              ['road', isAr ? 'طرق' : 'Roads', showRoad, setShowRoad],
              ['air', isAr ? 'جوي' : 'Air', showAir, setShowAir],
              ['sea', isAr ? 'بحري' : 'Sea', showSea, setShowSea],
              ['rail', isAr ? 'قطار' : 'Rail', showRail, setShowRail],
              ['heat', isAr ? 'حرارة' : 'Heat', showHeat, setShowHeat],
            ] as [string, string, boolean, React.Dispatch<React.SetStateAction<boolean>>][]
          ).map(([k, label, active, setter]) => (
            <button
              key={k}
              type="button"
              className={btnCls(active)}
              onClick={() => setter((v) => !v)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={show3D}
            className={btnCls(show3D)}
            onClick={() => setShow3D((v) => !v)}
            title="3"
          >
            {isAr ? 'ثلاثي الأبعاد 3D' : '3D View'}
          </button>
          {plannedRoute && plannedRoute.hubs.length >= 2 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-full border border-[#C7FF1A] bg-[#C7FF1A]/12 px-3 h-8 text-xs font-bold text-[#C7FF1A] transition-all cursor-pointer hover:bg-[#C7FF1A]/20 active:scale-[0.97]"
              onClick={focusRoute}
            >
              {isAr ? '⌖ تركيز المسار' : '⌖ Focus route'}
            </button>
          )}
        </div>
        <div className="flex gap-1 ml-auto">
          {(
            [
              ['−', 0.7],
              ['⊡', 1],
              ['+', 1 / 0.7],
            ] as [string, number][]
          ).map(([icon, f]) => (
            <button
              key={icon}
              type="button"
              onClick={() =>
                f === 1
                  ? ((vbRef.current = { x: 0, y: 0, w: 1200, h: 900 }), (staticKeyRef.current = ''))
                  : zoomTo(f)
              }
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#1e3e5a] text-[#6a95b0] text-sm font-bold hover:text-[#16C7F2] hover:border-[#16C7F2]/50 active:scale-[0.95] transition-all cursor-pointer"
              aria-label={icon}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* ── City search ── */}
      <div className="relative border-b border-[#1a3050] px-4 py-2.5">
        <input
          type="text"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={searchFocused && (cityQuery.trim() ? searchResults.length > 0 : true)}
          aria-controls="atlas-search-list"
          aria-autocomplete="list"
          aria-activedescendant={
            searchFocused
              ? cityQuery.trim()
                ? `atlas-opt-${searchResults[searchActive]?.hi}`
                : `atlas-opt-${topHubs[hubListActive]?.hi}`
              : undefined
          }
          value={cityQuery}
          onChange={(e) => setCityQuery(e.target.value)}
          onKeyDown={handleSearchKey}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
          placeholder={isAr ? 'ابحث عن مدينة…' : 'Search city… (↕ · Enter)'}
          aria-label={isAr ? 'بحث عن مدينة' : 'City search'}
          className="w-full rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-3 h-8 text-xs font-semibold text-[#eaf6ff] placeholder:text-[#7DA4C0] outline-none focus:border-[#16C7F2]/60 transition-colors"
        />
        {searchFocused && (cityQuery.trim() ? searchResults.length > 0 : true) && (
          <ul
            id="atlas-search-list"
            role="listbox"
            aria-label={isAr ? 'نتائج البحث' : 'City results'}
            className="absolute z-10 left-4 right-4 mt-1 rounded-xl border border-[#1a3050] bg-[#030e1c] overflow-hidden shadow-lg"
          >
            {cityQuery.trim() && searchResults.length === 0 ? (
              <li className="px-3 py-2 text-[0.7rem] text-[#FFD275]">
                {isAr ? 'لا توجد مدينة مطابقة — جرّب إربد أو معان أو العقبة' : 'No matching city — try Irbid, Ma\'an, or Aqaba'}
              </li>
            ) : (
              (cityQuery.trim() ? searchResults : topHubs.map(({ hi, hub }) => ({ hi, hub }))).map(
                ({ hub, hi }, i) => {
                  const activeIdx = cityQuery.trim() ? searchActive : hubListActive
                  return (
                    <li key={hi} role="option" aria-selected={i === activeIdx} id={`atlas-opt-${hi}`}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          focusHub(hi)
                        }}
                        onMouseEnter={() =>
                          cityQuery.trim() ? setSearchActive(i) : setHubListActive(i)
                        }
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer ${
                          i === activeIdx ? 'bg-[#0a1a30]' : 'hover:bg-[#0a1a30]'
                        }`}
                      >
                        <span className="font-semibold text-[#eaf6ff]">{isAr ? hub.ar : hub.en}</span>
                        <span className="text-[#6a95b0]">
                          {COUNTRY_META[hub.country][isAr ? 'ar' : 'en']}
                        </span>
                      </button>
                    </li>
                  )
                },
              )
            )}
            {!cityQuery.trim() && (
              <li className="px-3 py-1.5 text-[0.65rem] text-[#7DA4C0] border-t border-[#1a3050]">
                {isAr
                  ? 'أكثر المدن ارتباطاً — اضغط ↕ للتنقل، Enter للاختيار'
                  : 'Most-connected cities — ↕ navigate, Enter to select'}
              </li>
            )}
          </ul>
        )}
      </div>

      {/* ── Map canvas ── */}
      <div ref={containerRef} className="relative" style={{ aspectRatio: '4/3' }}>
        <canvas
          ref={canvasRef}
          width={1200}
          height={900}
          tabIndex={0}
          className="block w-full h-full cursor-crosshair select-none touch-none focus:outline-2 focus:outline-[#16C7F2]/60 focus:outline-offset-[-2px]"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onClick={handleCanvasClick}
          onKeyDown={handleCanvasKeyDown}
          onBlur={() => setCanvasKbIdx(null)}
          aria-label={
            isAr
              ? `خريطة شبكة الشرق الأوسط — ${selectedHub !== null ? ME_HUBS[selectedHub].ar : 'لا مدينة محددة'} — ◀▶ للتنقل بين المدن، Enter للتحديد`
              : `Middle East mobility network map — ${selectedHub !== null ? ME_HUBS[selectedHub].en : 'no city selected'} — ◀▶ to browse cities, Enter to select`
          }
        />
      </div>

      {/* ── Hub panel ── */}
      {selHub && (
        <div className="border-t border-[#1a3050] px-4 py-4 bg-[#030e1c]/80" aria-live="polite">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ background: COUNTRY_META[selHub.country].color }}
                aria-hidden="true"
              />
              <h3 className="font-bold text-base text-[#eaf6ff]">{isAr ? selHub.ar : selHub.en}</h3>
              {selectedHub !== null && (
                <button
                  type="button"
                  aria-label={isAr ? 'تبديل المفضلة' : 'Toggle favourite'}
                  className={`cursor-pointer text-sm transition-colors active:scale-90 ${
                    favs.includes(selectedHub)
                      ? 'text-[#FFD84A]'
                      : 'text-[#4a7090] hover:text-[#FFD84A]'
                  }`}
                  onClick={() => toggleFav(selectedHub)}
                >
                  {favs.includes(selectedHub) ? '★' : '☆'}
                </button>
              )}
              <span className="text-xs text-[#6a95b0]">
                {COUNTRY_META[selHub.country][isAr ? 'ar' : 'en']}
              </span>
            </div>
            <button
              type="button"
              className="text-xs text-[#6a95b0] hover:text-[#16C7F2] cursor-pointer transition-colors"
              onClick={() => setSelectedHub(null)}
            >
              ✕
            </button>
          </div>
          <dl className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label: isAr ? 'المسارات' : 'Corridors', value: selCorridors.length },
              {
                label: isAr ? 'مفتوحة' : 'Open',
                value: selCorridors.filter((c) => !closedSet.has(c.i)).length,
              },
              { label: isAr ? 'النوع' : 'Kind', value: selHub.kind },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-[#1e3252] bg-[#020d1c] px-2.5 py-2"
              >
                <dt className="text-[0.68rem] text-[#6a95b0]">{m.label}</dt>
                <dd className="font-bold text-[#16C7F2] mt-0.5">{m.value}</dd>
              </div>
            ))}
          </dl>
          {/* V2: border_closure badge in hub panel */}
          {scenario === 'border_closure' && scenarioMeta.closedCorridors.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {scenarioMeta.closedCorridors.map((ci) => {
                const c = ME_CORRIDORS[ci]
                if (!c) return null
                const aName = isAr ? ME_HUBS[c.a].ar : ME_HUBS[c.a].en
                const bName = isAr ? ME_HUBS[c.b].ar : ME_HUBS[c.b].en
                return (
                  <span
                    key={ci}
                    className="inline-flex items-center gap-0.5 rounded-full border border-red-800/50 bg-red-900/30 px-2 py-0.5 text-[0.65rem] font-bold text-red-400"
                  >
                    {aName}-{bName} ✕
                  </span>
                )
              })}
            </div>
          )}
          <ul className="space-y-1">
            {/* V3: show all corridors with show-more toggle when >7 */}
            {(showAllCorridors || selCorridors.length <= 7
              ? selCorridors
              : selCorridors.slice(0, 7)
            ).map((c) => {
              const other = ME_HUBS[c.a === selectedHub ? c.b : c.a]
              const col = corrColor(c.kind, closedSet.has(c.i))
              const isClosed = closedSet.has(c.i)
              const fromName = isAr ? selHub!.ar : selHub!.en
              const fromEn = selHub!.en
              const toEn = other.en
              const live = liveRow(c.i)
              const liveLoad = live && c.capacity > 0 ? live.trips / c.capacity : 0
              const liveCol = liveLoad >= 1 ? '#FF6B6B' : liveLoad >= 0.6 ? '#FFD275' : '#4ADE80'
              return (
                <li key={c.i} className="rounded-lg border border-[#1e3252] px-3 py-2 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#eaf6ff]">
                      {fromName} → {isAr ? other.ar : other.en}
                    </span>
                    <span className="flex items-center gap-2">
                      <span style={{ color: col }} className="font-bold">
                        {c.kind}
                      </span>
                      <span className="text-[#6a95b0]">{Math.round(c.minutes / 60)}h</span>
                      {isClosed && (
                        <span className="rounded-full bg-red-900/40 text-red-400 px-1.5 py-0.5 text-[0.65rem] font-bold">
                          {isAr ? 'مغلق' : 'CLOSED'}
                        </span>
                      )}
                      {!isClosed && live && (live.trips > 0 || live.parcels > 0) && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold"
                          style={{
                            color: liveCol,
                            background: liveCol + '18',
                            border: `1px solid ${liveCol}40`,
                          }}
                        >
                          {live.trips > 0 && `${live.trips}🚗`}
                          {live.trips > 0 && live.parcels > 0 && ' '}
                          {live.parcels > 0 && `${live.parcels}📦`}
                        </span>
                      )}
                    </span>
                  </div>
                  {!isClosed && onCorridorAction && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onCorridorAction('ride', fromEn, toEn)}
                        className="flex-1 min-h-8 rounded-md border border-[#16C7F2]/50 bg-[#071e2e] text-[0.72rem] font-bold text-[#16C7F2] hover:bg-[#0d2f47] transition-colors cursor-pointer"
                      >
                        {isAr ? '🚗 احجز رحلة' : '🚗 Book a Ride'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCorridorAction('parcel', fromEn, toEn)}
                        className="flex-1 min-h-8 rounded-md border border-[#C7FF1A]/40 bg-[#0d1f04] text-[0.72rem] font-bold text-[#C7FF1A] hover:bg-[#162d06] transition-colors cursor-pointer"
                      >
                        {isAr ? '📦 أرسل طردًا' : '📦 Send a Parcel'}
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {selCorridors.length > 7 && (
            <button
              type="button"
              onClick={() => setShowAllCorridors((v) => !v)}
              className="mt-1.5 text-[0.68rem] font-bold text-[#16C7F2] hover:underline cursor-pointer"
            >
              {showAllCorridors
                ? isAr
                  ? '▲ طيّ'
                  : '▲ Collapse'
                : isAr
                  ? `▼ عرض كل المسارات (${selCorridors.length})`
                  : `▼ Show all (${selCorridors.length})`}
            </button>
          )}
          <p className="mt-2 text-[0.65rem] text-[#7DA4C0] italic">
            {isAr
              ? 'المواقع تقريبية — بيانات محاكاة فقط'
              : 'Positions approximate · Simulation data only'}
          </p>
        </div>
      )}

      {/* ── Legend ── */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[#1a3050] px-4 py-2.5">
        {(
          [
            ['#16C7F2', isAr ? 'طريق' : 'Road'],
            ['#A78BFA', isAr ? 'جوي' : 'Air'],
            ['#60A5FA', isAr ? 'بحري' : 'Sea'],
            ['#A3E635', isAr ? 'قطار' : 'Rail'],
            [LIME, isAr ? 'مسار مخطط' : 'Planned'],
            [RED, isAr ? 'مغلق' : 'Closed'],
          ] as [string, string][]
        ).map(([col, label]) => (
          <span
            key={label}
            className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-[#9ab8cc]"
          >
            <span
              className="w-5 h-0.5 rounded-full inline-block"
              style={{ background: col }}
              aria-hidden="true"
            />
            {label}
          </span>
        ))}
        <span className="ml-auto text-[0.65rem] text-[#7DA4C0] italic">
          {isAr
            ? 'تضاريس نموذجية · ليست للملاحة الفعلية'
            : 'Schematic corridors · Not for navigation'}
        </span>
      </div>
      {/* V5: keyboard shortcuts hint — always visible */}
      <div className="flex flex-wrap items-center gap-3 border-t border-[#1a3050] px-4 py-1.5 text-[0.65rem] font-mono text-[#7DA4C0]">
        <span>⌨</span>
        <span>
          <kbd className="rounded border border-[#1e3e5a] px-1">R</kbd>{' '}
          {isAr ? 'مدينة عشوائية' : 'random city'}
        </span>
        <span>
          <kbd className="rounded border border-[#1e3e5a] px-1">3</kbd>{' '}
          {isAr ? 'تبديل 3D' : '3D view'}
        </span>
        <span>
          <kbd className="rounded border border-[#1e3e5a] px-1">+</kbd>{' '}
          <kbd className="rounded border border-[#1e3e5a] px-1">−</kbd> {isAr ? 'تكبير' : 'zoom'}
        </span>
        <span>
          <kbd className="rounded border border-[#1e3e5a] px-1">Esc</kbd> {isAr ? 'مسح' : 'clear'}
        </span>
      </div>
    </div>
  )
}
