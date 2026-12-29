'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  COUNTRY_META,
  ME_CORRIDORS,
  ME_HUBS,
  ME_SCENARIOS,
  SEA_LABELS,
  type MEScenario,
} from '@/middleEastModel'
import {
  bezierPointAndTangent,
  computeScaleBar,
  drawHub3DTower,
  drawVehicleIcon,
  placeHubLabels,
  projectAtlasPoint,
  type LabelCandidate,
  type ViewBox,
} from '@/lib/atlas/renderHelpers'
import {
  clampHeroViewBox,
  computeNetworkTelemetry,
  FEATURED_HUB_INDICES,
  findMiddleEastRoute,
  getHeroDefaultViewBox,
  getRouteFrameViewBox,
  HERO_COLORS,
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
  type HeroVehicle,
} from '@/lib/atlas/heroSimulation'

export type HeroCorridorAction = (kind: 'ride' | 'parcel', from: string, to: string) => void

export interface HeroRouteFocus {
  fromIdx: number
  toIdx: number
  nonce: number
}

export interface HeroNetworkSimulationProps {
  lang: 'en' | 'ar'
  scenario: MEScenario
  onScenarioChange: (scenario: MEScenario) => void
  onPrimaryAction: () => void
  onExploreAction: () => void
  onCorridorAction?: HeroCorridorAction
  liveCorridors?: Map<string, { trips: number; seats: number; parcels: number }>
  liveStats?: { activeTrips: number; seatsOpen: number; driversOnline: number } | null
  routeFocus?: HeroRouteFocus | null
}

const COPY = {
  en: {
    badge: 'LIVE MIDDLE EAST SIMULATION',
    h1a: 'Middle East,',
    h1b: 'in motion.',
    sub: 'One mobility operating system uniting intercity buses, shared rides, parcels, and regional corridor intelligence across 17 countries.',
    ctaPrimary: 'Reserve a bus seat',
    ctaSecondary: 'Open Network OS',
    quickFocus: 'Jump to hub',
    searchPlaceholder: 'Find any city…',
    dragHint: 'Drag to pan · ◀▶ browse hubs · R random · 3 for 3D · Ctrl+Scroll zoom',
    modes: { road: 'Road', air: 'Air', sea: 'Sea', rail: 'Rail' },
    view3d: '3D',
    corridors: 'corridors',
    open: 'open',
    bookRide: 'Book a Ride',
    sendParcel: 'Send a Parcel',
    fullRoute: 'Full Network OS →',
    closed: 'CLOSED',
    roads: 'Road',
    airs: 'Air',
    seas: 'Sea',
    rails: 'Rail',
    hoverHint: 'Click to inspect corridors',
    simBadge: 'MIDDLE EAST · NETWORK SIM',
    routeTo: 'Preview route to',
    chooseDest: 'Select destination…',
    clearRoute: 'Clear',
    legs: 'legs',
    noRoute: 'No open path with current modes/closures.',
  },
  ar: {
    badge: 'محاكاة شبكة الشرق الأوسط الحية',
    h1a: 'الشرق الأوسط،',
    h1b: 'في حركة.',
    sub: 'نظام تشغيل موحّد يربط الحافلات والرحلات المشتركة والطرود ومراقبة المسارات الإقليمية عبر ١٧ دولة.',
    ctaPrimary: 'احجز مقعد حافلة',
    ctaSecondary: 'افتح نظام الشبكة',
    quickFocus: 'انتقل إلى مدينة',
    searchPlaceholder: 'ابحث عن مدينة…',
    dragHint: 'اسحب للتحريك · ◀▶ تنقّل بين المدن · R عشوائي · 3 ثلاثي الأبعاد',
    modes: { road: 'طرق', air: 'جوي', sea: 'بحري', rail: 'قطار' },
    view3d: 'ثلاثي الأبعاد',
    corridors: 'مسارات',
    open: 'مفتوح',
    bookRide: 'احجز رحلة',
    sendParcel: 'أرسل طردًا',
    fullRoute: 'نظام الشبكة الكامل ←',
    closed: 'مغلق',
    roads: 'طريق',
    airs: 'جوي',
    seas: 'بحري',
    rails: 'قطار',
    hoverHint: 'انقر لاستكشاف المسارات',
    simBadge: 'الشرق الأوسط · محاكاة الشبكة',
    routeTo: 'معاينة المسار إلى',
    chooseDest: 'اختر الوجهة…',
    clearRoute: 'مسح',
    legs: 'مقاطع',
    noRoute: 'لا يوجد مسار مفتوح وفق الإغلاقات والوسائط الحالية.',
  },
} as const

function formatDuration(minutes: number, isAr: boolean): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return isAr ? `${m} د` : `${m}m`
  if (m === 0) return isAr ? `${h} س` : `${h}h`
  return isAr ? `${h} س ${m} د` : `${h}h ${m}m`
}

export function HeroNetworkSimulation({
  lang,
  scenario,
  onScenarioChange,
  onPrimaryAction,
  onExploreAction,
  onCorridorAction,
  liveCorridors,
  liveStats,
  routeFocus,
}: HeroNetworkSimulationProps) {
  const isAr = lang === 'ar'
  const t = COPY[lang]

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const staticKeyRef = useRef('')
  const rafRef = useRef(0)
  const effDprRef = useRef(1)
  const tRef = useRef(0)
  const visibleRef = useRef(true)
  const reducedMotionRef = useRef(false)
  const isDesktopRef = useRef(true)

  const vehRef = useRef<HeroVehicle[] | null>(null)
  if (!vehRef.current) vehRef.current = initHeroVehicles()

  const vbRef = useRef<ViewBox>(getHeroDefaultViewBox(isAr, true))
  const targetVbRef = useRef<ViewBox | null>(null)
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(
    null,
  )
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

  const [selectedHub, setSelectedHub] = useState<number | null>(null)
  const [routeDest, setRouteDest] = useState<number | null>(null)
  const [kbIdx, setKbIdx] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [showRoad, setShowRoad] = useState(true)
  const [showAir, setShowAir] = useState(true)
  const [showSea, setShowSea] = useState(true)
  const [showRail, setShowRail] = useState(true)
  const [show3D, setShow3D] = useState(false)

  const scenarioMeta = ME_SCENARIOS[scenario]
  const closedSet = useMemo(() => new Set(scenarioMeta.closedCorridors), [scenarioMeta])
  const telemetry = useMemo(
    () => computeNetworkTelemetry(closedSet, scenario),
    [closedSet, scenario],
  )

  const previewRoute = useMemo(() => {
    if (selectedHub === null || routeDest === null) return null
    return findMiddleEastRoute(selectedHub, routeDest, closedSet, scenario, {
      road: showRoad,
      air: showAir,
      sea: showSea,
      rail: showRail,
    })
  }, [selectedHub, routeDest, closedSet, scenario, showRoad, showAir, showSea, showRail])

  const searchMatches = useMemo(() => searchHeroHubs(searchQuery, 6), [searchQuery])

  const sortedHubOptions = useMemo(
    () =>
      ME_HUBS.map((h, hi) => ({ hi, label: isAr ? h.ar : h.en })).sort((a, b) =>
        a.label.localeCompare(b.label, isAr ? 'ar' : 'en'),
      ),
    [isAr],
  )

  const stars = useMemo(
    () =>
      Array.from({ length: 75 }, (_, i) => {
        const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453)
        const b = Math.abs(Math.sin(i * 78.233) * 12345.6789)
        return { x: -280 + (a - Math.floor(a)) * 1760, y: (b - Math.floor(b)) * 900 }
      }),
    [],
  )

  // External route preset trigger (e.g., from homepage corridor preset pills)
  useEffect(() => {
    if (!routeFocus) return
    setSelectedHub(routeFocus.fromIdx)
    setRouteDest(routeFocus.toIdx)
    const computed = findMiddleEastRoute(
      routeFocus.fromIdx,
      routeFocus.toIdx,
      closedSet,
      scenario,
      {
        road: showRoad,
        air: showAir,
        sea: showSea,
        rail: showRail,
      },
    )
    const frameHubs = computed ? computed.hubs : [routeFocus.fromIdx, routeFocus.toIdx]
    const nextVb = getRouteFrameViewBox(frameHubs, isAr, isDesktopRef.current)
    if (reducedMotionRef.current) {
      vbRef.current = nextVb
    } else {
      targetVbRef.current = nextVb
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeFocus])

  // Track responsive layout & RTL direction for camera default framing
  useEffect(() => {
    const checkDesktop = () => {
      const desktop = window.innerWidth >= 1024
      const changed = isDesktopRef.current !== desktop
      isDesktopRef.current = desktop
      if (changed && selectedHub === null) {
        targetVbRef.current = getHeroDefaultViewBox(isAr, desktop)
      }
    }
    isDesktopRef.current = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    if (selectedHub === null) {
      vbRef.current = getHeroDefaultViewBox(isAr, isDesktopRef.current)
      targetVbRef.current = null
      staticKeyRef.current = ''
    }
    window.addEventListener('resize', checkDesktop)
    return () => window.removeEventListener('resize', checkDesktop)
  }, [isAr, selectedHub])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mq.matches
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const drawStatic = useCallback(
    (sctx: CanvasRenderingContext2D, W: number, H: number, vb: ViewBox, uiScale: number) => {
      const sx = W / vb.w
      const fontFamily = isAr
        ? "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif"
        : "'Plus Jakarta Sans', system-ui, sans-serif"
      const proj = (wx: number, wy: number, wz = 0) =>
        projectAtlasPoint(wx, wy, wz, vb, W, H, show3D)

      // Oceanic backdrop gradient
      const bgGrad = sctx.createRadialGradient(
        W * 0.62,
        H * 0.48,
        0,
        W * 0.55,
        H * 0.5,
        Math.max(W, H) * 0.85,
      )
      bgGrad.addColorStop(0, '#07223D')
      bgGrad.addColorStop(0.55, '#04162A')
      bgGrad.addColorStop(1, HERO_COLORS.bg)
      sctx.fillStyle = bgGrad
      sctx.fillRect(0, 0, W, H)

      // Subtle coordinate graticule spanning extended hero bounds
      sctx.strokeStyle = 'rgba(22, 199, 242, 0.045)'
      sctx.lineWidth = Math.max(0.75, 0.7 * uiScale)
      for (let gx = -280; gx <= 1480; gx += 80) {
        const p0 = proj(gx, -40)
        const p1 = proj(gx, 940)
        sctx.beginPath()
        sctx.moveTo(p0.x, p0.y)
        sctx.lineTo(p1.x, p1.y)
        sctx.stroke()
      }
      for (let gy = -40; gy <= 940; gy += 80) {
        const p0 = proj(-280, gy)
        const p1 = proj(1480, gy)
        sctx.beginPath()
        sctx.moveTo(p0.x, p0.y)
        sctx.lineTo(p1.x, p1.y)
        sctx.stroke()
      }

      // Ambient corner accents
      const drawGlow = (cx: number, cy: number, color: string) => {
        const rg = sctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.62)
        rg.addColorStop(0, color)
        rg.addColorStop(1, 'rgba(0,0,0,0)')
        sctx.fillStyle = rg
        sctx.fillRect(0, 0, W, H)
      }
      drawGlow(W * 0.65, H * 0.38, 'rgba(22, 199, 242, 0.14)')
      drawGlow(W * 0.85, H * 0.8, 'rgba(199, 255, 26, 0.07)')

      // 3D extruded landmass base
      if (show3D) {
        OUTLINE_POLYGONS.forEach(({ pts }) => {
          sctx.beginPath()
          pts.forEach(([wx, wy], i) => {
            const p = proj(wx, wy, -12)
            if (i === 0) sctx.moveTo(p.x, p.y)
            else sctx.lineTo(p.x, p.y)
          })
          sctx.closePath()
          sctx.fillStyle = 'rgba(3, 18, 34, 0.92)'
          sctx.strokeStyle = 'rgba(22, 199, 242, 0.18)'
          sctx.lineWidth = 1.1 * uiScale
          sctx.fill()
          sctx.stroke()
        })
      }

      // Country fills + glowing outlines
      OUTLINE_POLYGONS.forEach(({ country, pts }) => {
        const meta = COUNTRY_META[country]
        sctx.beginPath()
        pts.forEach(([wx, wy], i) => {
          const p = proj(wx, wy, 0)
          if (i === 0) sctx.moveTo(p.x, p.y)
          else sctx.lineTo(p.x, p.y)
        })
        sctx.closePath()
        sctx.fillStyle = 'rgba(10, 34, 58, 0.80)'
        sctx.fill()
        sctx.fillStyle = `${meta.color}16`
        sctx.strokeStyle = `${meta.color}5E`
        sctx.lineWidth = 1.1 * uiScale
        sctx.fill()
        sctx.stroke()
      })

      // Sea cartographic labels
      sctx.font = `600 ${Math.round(9 * uiScale)}px ${fontFamily}`
      sctx.fillStyle = 'rgba(135, 195, 235, 0.24)'
      sctx.textAlign = 'center'
      SEA_LABELS.forEach((sea) => {
        const p = proj(sea.x, sea.y, 0)
        sctx.fillText(isAr ? sea.ar : sea.en, p.x, p.y)
      })

      const strokeArc = (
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
        const steps = 16
        sctx.beginPath()
        for (let i = 0; i <= steps; i++) {
          const tt = i / steps
          const pt = bezierPointAndTangent(ax, ay, cpx, cpy, bx, by, tt)
          const p = proj(pt.x, pt.y, 4 * peakZ * tt * (1 - tt))
          if (i === 0) sctx.moveTo(p.x, p.y)
          else sctx.lineTo(p.x, p.y)
        }
      }

      // Base corridors + glow
      ME_CORRIDORS.forEach((corr, ci) => {
        if (corr.capacity === 0) return
        if (!showRoad && corr.kind === 'road') return
        if (!showAir && corr.kind === 'air') return
        if (!showSea && corr.kind === 'sea') return
        if (!showRail && corr.kind === 'rail') return
        const a = ME_HUBS[corr.a]
        const b = ME_HUBS[corr.b]
        const closed = closedSet.has(ci)
        const col = heroCorrColor(corr.kind, closed)
        const [cwx, cwy] = HERO_CORR_CP[ci]
        const peakZ = heroCorrAltitude(corr.kind)

        if (show3D) {
          strokeArc(a.x, a.y, cwx, cwy, b.x, b.y, 0)
          sctx.strokeStyle = 'rgba(0,0,0,0.3)'
          sctx.lineWidth = 2 * uiScale
          sctx.setLineDash([])
          sctx.stroke()
        }

        strokeArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        sctx.strokeStyle = `${col}20`
        sctx.lineWidth = 5.5 * uiScale
        sctx.setLineDash([])
        sctx.stroke()

        strokeArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        sctx.strokeStyle = closed ? `${HERO_COLORS.red}AA` : `${col}7E`
        sctx.lineWidth = (corr.kind === 'air' ? 1.25 : 1.75) * uiScale
        sctx.setLineDash(
          closed
            ? [6 * uiScale, 4 * uiScale]
            : corr.kind === 'air'
              ? [4 * uiScale, 6 * uiScale]
              : corr.kind === 'sea'
                ? [3 * uiScale, 5 * uiScale]
                : corr.kind === 'rail'
                  ? [9 * uiScale, 3 * uiScale]
                  : [],
        )
        sctx.stroke()
        sctx.setLineDash([])
      })

      // Subtle hub activity aura
      ME_HUBS.forEach((hub, hi) => {
        const deg = HERO_HUB_DEGREE[hi] ?? 1
        if (deg < 3 && hub.r < 5) return
        const p = proj(hub.x, hub.y, 0)
        const hr = (14 + Math.min(deg, 8) * 3.5) * sx * 0.9 * p.scale
        const gr = sctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, hr)
        gr.addColorStop(0, `${COUNTRY_META[hub.country].color}22`)
        gr.addColorStop(1, 'transparent')
        sctx.fillStyle = gr
        sctx.beginPath()
        sctx.arc(p.x, p.y, hr, 0, Math.PI * 2)
        sctx.fill()
      })

      // Hub nodes (2D rings or 3D extruded towers)
      ME_HUBS.forEach((hub, hi) => {
        const col = COUNTRY_META[hub.country].color
        const deg = HERO_HUB_DEGREE[hi] ?? 1
        if (show3D) {
          const towerZ = 14 + deg * 3.2 + (hub.r >= 7 ? 10 : 0)
          const pBase = proj(hub.x, hub.y, 0)
          const pTop = proj(hub.x, hub.y, towerZ)
          const radius = Math.max(3.4, hub.r * 0.72) * uiScale * pBase.scale
          drawHub3DTower(sctx, pBase.x, pBase.y, pTop.x, pTop.y, radius, col, selectedHub === hi)
          return
        }
        const p = proj(hub.x, hub.y, 0)
        const r = Math.max(3.2, hub.r * (0.78 + 0.22 * Math.min(sx / uiScale, 2.2)) * uiScale)

        sctx.strokeStyle = `${col}55`
        sctx.lineWidth = 1 * uiScale
        sctx.beginPath()
        sctx.arc(p.x, p.y, r + 3.5 * uiScale, 0, Math.PI * 2)
        sctx.stroke()

        const core = sctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
        core.addColorStop(0, `${col}60`)
        core.addColorStop(1, `${col}18`)
        sctx.fillStyle = core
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
        sctx.arc(p.x, p.y, r * 0.38, 0, Math.PI * 2)
        sctx.fill()
      })
    },
    [closedSet, isAr, selectedHub, show3D, showAir, showRail, showRoad, showSea],
  )

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = canvas.width
    const H = canvas.height
    if (W === 0 || H === 0) return

    const vb = vbRef.current
    const uiScale = effDprRef.current
    const zoomFactor = 1200 / vb.w
    const fontFamily = isAr
      ? "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif"
      : "'Plus Jakarta Sans', system-ui, sans-serif"
    const proj = (wx: number, wy: number, wz = 0) => projectAtlasPoint(wx, wy, wz, vb, W, H, show3D)

    const key = `${W}|${H}|${uiScale.toFixed(2)}|${vb.x.toFixed(1)}|${vb.y.toFixed(1)}|${vb.w.toFixed(1)}|${vb.h.toFixed(1)}|${scenario}|${showRoad}|${showAir}|${showSea}|${showRail}|${show3D}|${selectedHub}|${isAr}`
    if (staticKeyRef.current !== key) {
      let sc = staticCanvasRef.current
      if (!sc) {
        sc = document.createElement('canvas')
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
    if (staticCanvasRef.current) {
      ctx.drawImage(staticCanvasRef.current, 0, 0)
    }

    // Subtle twinkling stars
    stars.forEach((s, i) => {
      const tw = 0.35 + 0.35 * Math.sin(tRef.current * 1.5 + i * 1.7)
      ctx.fillStyle = `rgba(234,246,255,${(0.06 + tw * 0.1).toFixed(3)})`
      const p = proj(s.x, s.y, 0)
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.7, 0.9 * uiScale), 0, Math.PI * 2)
      ctx.fill()
    })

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
      const steps = 16
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const tt = i / steps
        const pt = bezierPointAndTangent(ax, ay, cpx, cpy, bx, by, tt)
        const p = proj(pt.x, pt.y, 4 * peakZ * tt * (1 - tt))
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
    }

    // Live Wasel corridor overlay when backend snapshot has active demand
    if (liveCorridors && liveCorridors.size > 0) {
      ME_CORRIDORS.forEach((corr, ci) => {
        if (corr.capacity === 0 || closedSet.has(ci)) return
        const row = liveCorridors.get(livePairKey(ME_HUBS[corr.a].en, ME_HUBS[corr.b].en))
        if (!row || (row.trips === 0 && row.parcels === 0)) return
        const a = ME_HUBS[corr.a]
        const b = ME_HUBS[corr.b]
        const [cwx, cwy] = HERO_CORR_CP[ci]
        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, heroCorrAltitude(corr.kind))
        ctx.strokeStyle = 'rgba(199, 255, 26, 0.72)'
        ctx.lineWidth = 2.4 * uiScale
        ctx.setLineDash([])
        ctx.stroke()
      })
    }

    // Highlighted multi-leg preview route in glowing lime
    const routeHubSet = new Set<number>(previewRoute?.hubs ?? [])
    if (previewRoute && previewRoute.edges.length > 0) {
      previewRoute.edges.forEach((ci) => {
        const corr = ME_CORRIDORS[ci]
        if (!corr) return
        const a = ME_HUBS[corr.a]
        const b = ME_HUBS[corr.b]
        const [cwx, cwy] = HERO_CORR_CP[ci]
        const peakZ = heroCorrAltitude(corr.kind)

        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        ctx.strokeStyle = 'rgba(199, 255, 26, 0.25)'
        ctx.lineWidth = 7.5 * uiScale
        ctx.setLineDash([])
        ctx.stroke()

        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, peakZ)
        ctx.strokeStyle = HERO_COLORS.lime
        ctx.lineWidth = 2.8 * uiScale
        ctx.setLineDash([9 * uiScale, 5 * uiScale])
        ctx.lineDashOffset = -(tRef.current * 36 * uiScale)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineDashOffset = 0
      })

      previewRoute.hubs.forEach((hi, idx) => {
        const h = ME_HUBS[hi]
        if (!h) return
        const p = proj(h.x, h.y, 0)
        const isEnd = idx === 0 || idx === previewRoute.hubs.length - 1
        ctx.strokeStyle = HERO_COLORS.lime
        ctx.lineWidth = 2 * uiScale
        ctx.beginPath()
        ctx.arc(p.x, p.y, (isEnd ? 11.5 : 7) * uiScale * p.scale, 0, Math.PI * 2)
        ctx.stroke()
      })
    }

    // Highlight selected hub corridors with animated flow dashes
    if (selectedHub !== null) {
      ME_CORRIDORS.forEach((corr, ci) => {
        if ((corr.a !== selectedHub && corr.b !== selectedHub) || corr.capacity === 0) return
        if (previewRoute?.edges.includes(ci)) return
        const a = ME_HUBS[corr.a]
        const b = ME_HUBS[corr.b]
        const col = heroCorrColor(corr.kind, closedSet.has(ci))
        const [cwx, cwy] = HERO_CORR_CP[ci]
        strokeLiveArc(a.x, a.y, cwx, cwy, b.x, b.y, heroCorrAltitude(corr.kind))
        ctx.strokeStyle = closedSet.has(ci) ? `${HERO_COLORS.red}CC` : `${col}E0`
        ctx.lineWidth = 2.4 * uiScale
        ctx.setLineDash([8 * uiScale, 4 * uiScale])
        ctx.lineDashOffset = closedSet.has(ci) ? 0 : -(tRef.current * 28 * uiScale)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineDashOffset = 0
      })

      const sh = ME_HUBS[selectedHub]
      const p = proj(sh.x, sh.y, 0)
      ctx.strokeStyle = '#FFFFFFB0'
      ctx.lineWidth = 1.6 * uiScale
      ctx.setLineDash([4 * uiScale, 3 * uiScale])
      ctx.beginPath()
      ctx.arc(p.x, p.y, (sh.r + 9) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Surge visual feedback
    if (scenario === 'surge') {
      const pulse = 0.5 + 0.5 * Math.sin(tRef.current * 3.4)
      ME_HUBS.forEach((hub, hi) => {
        if ((HERO_HUB_DEGREE[hi] ?? 0) < 4) return
        const p = proj(hub.x, hub.y, 0)
        ctx.strokeStyle = `rgba(255, 210, 117, ${(0.18 + pulse * 0.28).toFixed(2)})`
        ctx.lineWidth = 1.4 * uiScale
        ctx.beginPath()
        ctx.arc(p.x, p.y, (hub.r + 10 + pulse * 10) * uiScale * p.scale, 0, Math.PI * 2)
        ctx.stroke()
      })
    }

    // Animated tracer pulses + vector vehicle icons along corridors
    const vehs = vehRef.current!
    for (let vi = 0; vi < vehs.length; vi++) {
      const v = vehs[vi]
      const corr = ME_CORRIDORS[v.corr]
      if (!corr || corr.capacity === 0 || closedSet.has(v.corr)) continue
      if (!showRoad && corr.kind === 'road') continue
      if (!showAir && corr.kind === 'air') continue
      if (!showSea && corr.kind === 'sea') continue
      if (!showRail && corr.kind === 'rail') continue

      const a = ME_HUBS[corr.a]
      const b = ME_HUBS[corr.b]
      const [cwx, cwy] = HERO_CORR_CP[v.corr]
      const peakZ = heroCorrAltitude(corr.kind)
      const pt = bezierPointAndTangent(a.x, a.y, cwx, cwy, b.x, b.y, v.t)
      const wz = show3D ? 4 * peakZ * v.t * (1 - v.t) : 0
      const p = proj(pt.x, pt.y, wz)
      const pNext = proj(pt.x + pt.dx * 0.01 * v.dir, pt.y + pt.dy * 0.01 * v.dir, wz)
      const angle = Math.atan2(pNext.y - p.y, pNext.x - p.x)
      const col =
        v.kind === 'parcel' && corr.kind === 'road'
          ? HERO_COLORS.lime
          : heroCorrColor(corr.kind, false)
      const size = (corr.kind === 'air' ? 5 : 4) * uiScale * p.scale

      // Glowing tracer tail behind moving vehicle
      const tailT = Math.max(0, Math.min(1, v.t - 0.035 * v.dir))
      const tailPt = bezierPointAndTangent(a.x, a.y, cwx, cwy, b.x, b.y, tailT)
      const tailWz = show3D ? 4 * peakZ * tailT * (1 - tailT) : 0
      const pTail = proj(tailPt.x, tailPt.y, tailWz)
      const grad = ctx.createLinearGradient(pTail.x, pTail.y, p.x, p.y)
      grad.addColorStop(0, `${col}00`)
      grad.addColorStop(1, `${col}AA`)
      ctx.strokeStyle = grad
      ctx.lineWidth = 2.2 * uiScale
      ctx.beginPath()
      ctx.moveTo(pTail.x, pTail.y)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()

      if (show3D && wz > 4) {
        const pGround = proj(pt.x, pt.y, 0)
        ctx.fillStyle = 'rgba(0,0,0,0.42)'
        ctx.beginPath()
        ctx.arc(pGround.x, pGround.y, size * 0.55, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = `${col}3A`
      ctx.beginPath()
      ctx.arc(p.x, p.y, size * 1.9, 0, Math.PI * 2)
      ctx.fill()

      drawVehicleIcon(ctx, corr.kind, p.x, p.y, angle, size, col)
    }

    // Sonar breathing pulses on major hubs, selected hub, and route endpoints
    ME_HUBS.forEach((hub, hi) => {
      const sel = selectedHub === hi || routeDest === hi
      if (!sel && (HERO_HUB_DEGREE[hi] ?? 0) < 5) return
      const col = routeHubSet.has(hi) ? HERO_COLORS.lime : COUNTRY_META[hub.country].color
      const p = proj(hub.x, hub.y, 0)
      const phase = (tRef.current * 0.55 + (hi % 7) * 0.14) % 1
      ctx.globalAlpha = (1 - phase) * (sel ? 0.58 : 0.3)
      ctx.strokeStyle = col
      ctx.lineWidth = 1.2 * uiScale
      ctx.beginPath()
      ctx.arc(p.x, p.y, (hub.r + (6 + phase * 26)) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
    })

    // Hover halo
    if (hoverRef.current !== null) {
      const hub = ME_HUBS[hoverRef.current]
      const col = COUNTRY_META[hub.country].color
      const p = proj(hub.x, hub.y, 0)
      ctx.strokeStyle = `${col}D0`
      ctx.lineWidth = 1.8 * uiScale
      ctx.beginPath()
      ctx.arc(p.x, p.y, (hub.r + 7) * uiScale * p.scale, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Prioritised collision-free hub labels
    const zoomBoost = Math.min(1.2, Math.pow(Math.max(1, zoomFactor), 0.22))
    const labelCandidates: LabelCandidate[] = ME_HUBS.map((hub, hi) => {
      const deg = HERO_HUB_DEGREE[hi] ?? 1
      const isSel = selectedHub === hi
      const isHov = hoverRef.current === hi
      const isRoute = routeHubSet.has(hi)
      const isFeatured = FEATURED_HUB_INDICES.includes(hi)
      const towerZ = show3D ? 14 + deg * 3.2 + (hub.r >= 7 ? 10 : 0) : 0
      const p = proj(hub.x, hub.y, towerZ)
      const baseFont = hub.r >= 7 || hub.kind === 'capital' ? 11.2 : 9.8
      return {
        hi,
        text: isAr ? hub.ar : hub.en,
        hx: p.x,
        hy: p.y,
        r: Math.max(4, hub.r * uiScale * p.scale),
        color: isRoute ? HERO_COLORS.lime : COUNTRY_META[hub.country].color,
        fontSize: Math.round(baseFont * uiScale * zoomBoost),
        priority:
          (isSel ? 1000 : 0) +
          (isHov ? 900 : 0) +
          (isRoute ? 600 : 0) +
          (isFeatured ? 400 : 0) +
          (hub.kind === 'capital' || hub.kind === 'hub' ? 120 : 0) +
          hub.r * 8 +
          deg * 2,
        forceShow: isSel || isHov || isRoute,
      }
    })

    const placed = placeHubLabels(
      ctx,
      labelCandidates,
      fontFamily,
      10 * uiScale,
      6 * uiScale,
      5 * uiScale,
    )
    placed.forEach((lbl) => {
      ctx.fillStyle = 'rgba(2, 13, 28, 0.86)'
      ctx.strokeStyle = lbl.forceShow ? `${lbl.color}BB` : `${lbl.color}48`
      ctx.lineWidth = (lbl.forceShow ? 1.15 : 0.75) * uiScale
      ctx.beginPath()
      ctx.roundRect(lbl.px, lbl.py, lbl.pw, lbl.ph, 4 * uiScale)
      ctx.fill()
      ctx.stroke()
      ctx.font = `600 ${lbl.fontSize}px ${fontFamily}`
      ctx.fillStyle = '#EDF8FF'
      ctx.textAlign = lbl.align
      ctx.fillText(lbl.text, lbl.tx, lbl.ty)
    })

    // Hover tooltip HUD
    if (hoverRef.current !== null && !dragRef.current?.moved) {
      const hi = hoverRef.current
      const hub = ME_HUBS[hi]
      const deg = HERO_HUB_DEGREE[hi] ?? 0
      const openCount = ME_CORRIDORS.filter(
        (c, ci) => !closedSet.has(ci) && (c.a === hi || c.b === hi),
      ).length
      const p = proj(hub.x, hub.y, show3D ? 18 + deg * 3.2 : 0)
      const title = `${isAr ? hub.ar : hub.en} · ${COUNTRY_META[hub.country][isAr ? 'ar' : 'en']}`
      const sub = `${openCount}/${deg} ${t.open} · ${t.hoverHint}`
      const fTitle = Math.round(11.5 * uiScale)
      const fSub = Math.round(10 * uiScale)
      ctx.font = `700 ${fTitle}px ${fontFamily}`
      const w1 = ctx.measureText(title).width
      ctx.font = `500 ${fSub}px ${fontFamily}`
      const w2 = ctx.measureText(sub).width
      const boxW = Math.max(w1, w2) + 22 * uiScale
      const boxH = 40 * uiScale
      const bx = Math.max(12 * uiScale, Math.min(W - boxW - 12 * uiScale, p.x - boxW / 2))
      const by = Math.max(54 * uiScale, p.y - boxH - 18 * uiScale)

      ctx.fillStyle = 'rgba(3, 14, 28, 0.94)'
      ctx.strokeStyle = `${COUNTRY_META[hub.country].color}AA`
      ctx.lineWidth = 1.2 * uiScale
      ctx.beginPath()
      ctx.roundRect(bx, by, boxW, boxH, 8 * uiScale)
      ctx.fill()
      ctx.stroke()

      ctx.textAlign = 'left'
      ctx.font = `700 ${fTitle}px ${fontFamily}`
      ctx.fillStyle = '#EDF8FF'
      ctx.fillText(title, bx + 11 * uiScale, by + 16 * uiScale)
      ctx.font = `500 ${fSub}px ${fontFamily}`
      ctx.fillStyle = '#9BC2DC'
      ctx.fillText(sub, bx + 11 * uiScale, by + 31 * uiScale)
    }

    // Dynamic bottom-end km scale bar (placed away from hero copy)
    const scaleBar = computeScaleBar(vb.w, W, uiScale)
    const sbX = isAr ? 18 * uiScale : W - scaleBar.px - 22 * uiScale
    const sbY = H - 16 * uiScale
    ctx.strokeStyle = 'rgba(155, 194, 220, 0.72)'
    ctx.lineWidth = 1.4 * uiScale
    ctx.beginPath()
    ctx.moveTo(sbX, sbY - 5 * uiScale)
    ctx.lineTo(sbX, sbY)
    ctx.lineTo(sbX + scaleBar.px, sbY)
    ctx.lineTo(sbX + scaleBar.px, sbY - 5 * uiScale)
    ctx.stroke()
    ctx.font = `600 ${Math.round(9.5 * uiScale)}px ${fontFamily}`
    ctx.fillStyle = 'rgba(184, 212, 232, 0.85)'
    ctx.textAlign = 'left'
    ctx.fillText(`${scaleBar.km} ${isAr ? 'كم' : 'km'}`, sbX + 2 * uiScale, sbY - 7 * uiScale)
  }, [
    closedSet,
    drawStatic,
    isAr,
    liveCorridors,
    previewRoute,
    routeDest,
    scenario,
    selectedHub,
    show3D,
    showAir,
    showRail,
    showRoad,
    showSea,
    stars,
    t.hoverHint,
    t.open,
  ])

  // Animation loop with smooth camera interpolation & intersection-aware sleep
  useEffect(() => {
    function frame() {
      rafRef.current = requestAnimationFrame(frame)
      if (!visibleRef.current) return

      if (targetVbRef.current) {
        const cur = vbRef.current
        const tgt = targetVbRef.current
        const lerp = 0.14
        const dx = tgt.x - cur.x
        const dy = tgt.y - cur.y
        const dw = tgt.w - cur.w
        const dh = tgt.h - cur.h
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dw) + Math.abs(dh) < 0.8) {
          vbRef.current = tgt
          targetVbRef.current = null
        } else {
          vbRef.current = {
            x: cur.x + dx * lerp,
            y: cur.y + dy * lerp,
            w: cur.w + dw * lerp,
            h: cur.h + dh * lerp,
          }
        }
      }

      if (reducedMotionRef.current) {
        draw()
        cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
        return
      }

      tRef.current += 0.016
      const speedMul = scenario === 'surge' ? 2.15 : 1
      const vehs = vehRef.current!
      for (let i = 0; i < vehs.length; i++) {
        const v = vehs[i]
        let nextT = v.t + v.spd * speedMul * v.dir
        let nextDir: 1 | -1 = v.dir
        if (nextT > 1) {
          nextT = 2 - nextT
          nextDir = -1
        } else if (nextT < 0) {
          nextT = -nextT
          nextDir = 1
        }
        v.t = nextT
        v.dir = nextDir
      }
      draw()
    }
    rafRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafRef.current)
  }, [draw, scenario])

  // HiDPI ResizeObserver
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const dpr = window.devicePixelRatio || 1
      const cssW = Math.max(1, entry.contentRect.width)
      const cssH = Math.max(1, entry.contentRect.height)
      const newW = Math.min(Math.round(cssW * dpr), 2400)
      const newH = Math.min(Math.round(cssH * dpr), 1600)
      effDprRef.current = newW / cssW
      const canvas = canvasRef.current
      if (canvas && (canvas.width !== newW || canvas.height !== newH)) {
        canvas.width = newW
        canvas.height = newH
        staticKeyRef.current = ''
        if (reducedMotionRef.current) draw()
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [draw])

  // Pause rAF when scrolled off-screen
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
      },
      { threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  function hitHub(clientX: number, clientY: number): number | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const vb = vbRef.current
    const uiScale = effDprRef.current
    const px = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width
    const py = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height
    let best = -1
    let bestD = Infinity
    ME_HUBS.forEach((h, hi) => {
      const pBase = projectAtlasPoint(h.x, h.y, 0, vb, canvas.width, canvas.height, show3D)
      let d = Math.hypot(pBase.x - px, pBase.y - py)
      if (show3D) {
        const towerZ = 14 + (HERO_HUB_DEGREE[hi] ?? 1) * 3.2 + (h.r >= 7 ? 10 : 0)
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

  function focusHub(hi: number, toggleIfSame = true) {
    if (toggleIfSame && selectedHub === hi) {
      setSelectedHub(null)
      setRouteDest(null)
      targetVbRef.current = getHeroDefaultViewBox(isAr, isDesktopRef.current)
      return
    }
    setSelectedHub(hi)
    if (routeDest === hi) setRouteDest(null)
    setSearchQuery('')
    setSearchOpen(false)
    const hub = ME_HUBS[hi]
    const w = isDesktopRef.current ? 560 : 460
    const h = isDesktopRef.current ? 360 : 340
    const offsetX = isDesktopRef.current ? (isAr ? 65 : -85) : 0
    const next = clampHeroViewBox({
      x: hub.x - w / 2 + offsetX,
      y: hub.y - h / 2,
      w,
      h,
    })
    if (reducedMotionRef.current) {
      vbRef.current = next
      draw()
    } else {
      targetVbRef.current = next
    }
  }

  function selectRouteDestination(destIdx: number | null) {
    setRouteDest(destIdx)
    if (selectedHub === null || destIdx === null) return
    const computed = findMiddleEastRoute(selectedHub, destIdx, closedSet, scenario, {
      road: showRoad,
      air: showAir,
      sea: showSea,
      rail: showRail,
    })
    const hubs = computed ? computed.hubs : [selectedHub, destIdx]
    const next = getRouteFrameViewBox(hubs, isAr, isDesktopRef.current)
    if (reducedMotionRef.current) {
      vbRef.current = next
      draw()
    } else {
      targetVbRef.current = next
    }
  }

  function resetCamera() {
    setSelectedHub(null)
    setRouteDest(null)
    setKbIdx(null)
    const next = getHeroDefaultViewBox(isAr, isDesktopRef.current)
    if (reducedMotionRef.current) {
      vbRef.current = next
      draw()
    } else {
      targetVbRef.current = next
    }
  }

  function zoomBy(factor: number, anchorX?: number, anchorY?: number) {
    targetVbRef.current = null
    vbRef.current = zoomHeroViewBox(vbRef.current, factor, anchorX, anchorY)
    if (reducedMotionRef.current) draw()
  }

  function handleCanvasKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
    const len = HERO_HUBS_BY_DEGREE.length
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      const next = kbIdx === null ? 0 : (kbIdx + 1) % len
      setKbIdx(next)
      setSelectedHub(HERO_HUBS_BY_DEGREE[next])
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = kbIdx === null ? len - 1 : (kbIdx - 1 + len) % len
      setKbIdx(next)
      setSelectedHub(HERO_HUBS_BY_DEGREE[next])
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (kbIdx !== null) focusHub(HERO_HUBS_BY_DEGREE[kbIdx], false)
    } else if (e.key === 'Escape') {
      resetCamera()
    } else if (e.key === 'r' || e.key === 'R') {
      focusHub(Math.floor(Math.random() * ME_HUBS.length), false)
    } else if (e.key === '3') {
      setShow3D((v) => !v)
    } else if (e.key === '+' || e.key === '=') {
      zoomBy(0.8)
    } else if (e.key === '-') {
      zoomBy(1.25)
    }
  }

  function handleWheel(e: React.WheelEvent) {
    // Allow normal vertical page scrolling unless Ctrl/Meta pinch-zoom is active
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const vb = vbRef.current
    const wx = ((e.clientX - rect.left) / rect.width) * vb.w + vb.x
    const wy = ((e.clientY - rect.top) / rect.height) * vb.h + vb.y
    zoomBy(e.deltaY > 0 ? 1.12 : 0.89, wx, wy)
  }

  function handleMouseDown(e: React.MouseEvent) {
    targetVbRef.current = null
    const vb = vbRef.current
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: vb.x, oy: vb.y, moved: false }
    if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing'
  }

  function handleMouseMove(e: React.MouseEvent) {
    const canvas = canvasRef.current
    if (!canvas) return
    const drag = dragRef.current
    if (drag) {
      const vb = vbRef.current
      const dx = (e.clientX - drag.sx) * (vb.w / Math.max(1, canvas.clientWidth))
      const dy = (e.clientY - drag.sy) * (vb.h / Math.max(1, canvas.clientHeight))
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
      vbRef.current = clampHeroViewBox({ ...vb, x: drag.ox - dx, y: drag.oy - dy })
      if (reducedMotionRef.current) draw()
      return
    }
    hoverRef.current = hitHub(e.clientX, e.clientY)
    canvas.style.cursor = hoverRef.current !== null ? 'pointer' : 'grab'
    if (reducedMotionRef.current) draw()
  }

  function handleMouseUp() {
    if (dragRef.current?.moved) suppressClickRef.current = true
    dragRef.current = null
    if (canvasRef.current) {
      canvasRef.current.style.cursor = hoverRef.current !== null ? 'pointer' : 'grab'
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    targetVbRef.current = null
    const vb = vbRef.current
    if (e.touches.length === 1) {
      const pt = e.touches[0]
      touchRef.current = {
        mode: 'pan',
        sx: pt.clientX,
        sy: pt.clientY,
        ox: vb.x,
        oy: vb.y,
        dist: 0,
        moved: false,
      }
    } else if (e.touches.length >= 2) {
      const p1 = e.touches[0]
      const p2 = e.touches[1]
      touchRef.current = {
        mode: 'pinch',
        sx: (p1.clientX + p2.clientX) / 2,
        sy: (p1.clientY + p2.clientY) / 2,
        ox: vb.x,
        oy: vb.y,
        dist: Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY) || 1,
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
      const pt = e.touches[0]
      const dxPx = pt.clientX - st.sx
      const dyPx = pt.clientY - st.sy
      if (Math.abs(dxPx) + Math.abs(dyPx) > 6) st.moved = true
      vbRef.current = clampHeroViewBox({
        ...vb,
        x: st.ox - dxPx * (vb.w / Math.max(1, canvas.clientWidth)),
        y: st.oy - dyPx * (vb.h / Math.max(1, canvas.clientHeight)),
      })
      if (reducedMotionRef.current) draw()
    } else if (st.mode === 'pinch' && e.touches.length >= 2) {
      const p1 = e.touches[0]
      const p2 = e.touches[1]
      const nd = Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY)
      if (nd > 0) {
        const rect = canvas.getBoundingClientRect()
        const mx = (p1.clientX + p2.clientX) / 2
        const my = (p1.clientY + p2.clientY) / 2
        const wx = ((mx - rect.left) / rect.width) * vb.w + vb.x
        const wy = ((my - rect.top) / rect.height) * vb.h + vb.y
        zoomBy(st.dist / nd, wx, wy)
        st.dist = nd
      }
    }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const st = touchRef.current
    if (st.mode === 'pinch') suppressClickRef.current = true
    if (e.touches.length === 0) {
      if (st.mode === 'pan' && st.moved) suppressClickRef.current = true
      st.mode = null
    } else if (e.touches.length === 1 && st.mode === 'pinch') {
      const pt = e.touches[0]
      st.mode = 'pan'
      st.sx = pt.clientX
      st.sy = pt.clientY
      st.ox = vbRef.current.x
      st.oy = vbRef.current.y
      st.moved = true
    }
  }

  function handleCanvasClick(e: React.MouseEvent) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const hit = hitHub(e.clientX, e.clientY)
    if (hit === null) {
      setSelectedHub(null)
      setRouteDest(null)
    } else {
      focusHub(hit)
    }
  }

  const selHub = selectedHub !== null ? ME_HUBS[selectedHub] : null
  const selCorridors = useMemo(() => {
    if (selectedHub === null) return []
    return ME_CORRIDORS.map((c, i) => ({ ...c, i })).filter(
      (c) => c.a === selectedHub || c.b === selectedHub,
    )
  }, [selectedHub])

  const pillCls = (active: boolean) =>
    `inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-bold transition-colors ${
      active
        ? 'border-wasel-cyan bg-wasel-cyan/18 text-wasel-cyan'
        : 'border-white/12 bg-[#030e1c]/75 text-[#9BC2DC] hover:border-wasel-cyan/45 hover:text-wasel-text'
    }`

  const inspectorCard = selHub && (
    <aside
      aria-live="polite"
      className="glass rounded-2xl border border-wasel-cyan/30 bg-[#041426]/92 p-4 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ background: COUNTRY_META[selHub.country].color }}
              aria-hidden="true"
            />
            <h3 className="font-grotesk text-base font-bold text-wasel-text">
              {isAr ? selHub.ar : selHub.en}
            </h3>
            <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-[#ADC8DC]">
              {COUNTRY_META[selHub.country][isAr ? 'ar' : 'en']}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#9BC2DC]">
            {selCorridors.filter((c) => !closedSet.has(c.i)).length}/{selCorridors.length} {t.open}{' '}
            {t.corridors}
          </p>
        </div>
        <button
          type="button"
          onClick={resetCamera}
          aria-label={isAr ? 'إغلاق' : 'Close hub inspector'}
          className="grid size-7 cursor-pointer place-items-center rounded-lg border border-white/10 bg-white/5 text-xs text-[#ADC8DC] hover:text-wasel-cyan"
        >
          ✕
        </button>
      </div>

      {/* Inline Multi-Leg Route Simulator */}
      <div className="mt-3 rounded-xl border border-white/10 bg-[#020D1C]/85 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="hero-route-dest"
            className="text-[11px] font-bold tracking-wide text-wasel-lime uppercase"
          >
            {t.routeTo}
          </label>
          {routeDest !== null && (
            <button
              type="button"
              onClick={() => selectRouteDestination(null)}
              className="cursor-pointer text-[11px] font-semibold text-[#8CB0C8] hover:text-wasel-cyan"
            >
              {t.clearRoute}
            </button>
          )}
        </div>
        <select
          id="hero-route-dest"
          value={routeDest ?? ''}
          onChange={(e) => {
            const val = e.target.value
            selectRouteDestination(val === '' ? null : Number(val))
          }}
          className="mt-1.5 h-8 w-full cursor-pointer rounded-lg border border-white/15 bg-[#041426] px-2 text-xs font-semibold text-wasel-text outline-none focus:border-wasel-lime"
        >
          <option value="">{t.chooseDest}</option>
          {sortedHubOptions
            .filter((opt) => opt.hi !== selectedHub)
            .map((opt) => (
              <option key={opt.hi} value={opt.hi}>
                {opt.label}
              </option>
            ))}
        </select>

        {routeDest !== null && (
          <div className="mt-2">
            {previewRoute ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-grotesk font-bold text-wasel-lime">
                    {formatDuration(previewRoute.minutes, isAr)}
                  </span>
                  <span className="text-[#9BC2DC]">
                    {previewRoute.edges.length} {t.legs}
                  </span>
                </div>
                <p className="text-[11px] leading-4 text-[#C3D7E6]">
                  {previewRoute.hubs
                    .map((hi) => (isAr ? ME_HUBS[hi].ar : ME_HUBS[hi].en))
                    .join(isAr ? ' ← ' : ' → ')}
                </p>
                {onCorridorAction && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onCorridorAction('ride', selHub.en, ME_HUBS[routeDest].en)}
                      className="flex-1 cursor-pointer rounded-lg border border-wasel-cyan/40 bg-wasel-cyan/12 px-2 py-1.5 text-[11px] font-bold text-wasel-cyan hover:bg-wasel-cyan/22"
                    >
                      {t.bookRide}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCorridorAction('parcel', selHub.en, ME_HUBS[routeDest].en)}
                      className="flex-1 cursor-pointer rounded-lg border border-wasel-lime/40 bg-wasel-lime/12 px-2 py-1.5 text-[11px] font-bold text-wasel-lime hover:bg-wasel-lime/22"
                    >
                      {t.sendParcel}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[#FF9BA0]">{t.noRoute}</p>
            )}
          </div>
        )}
      </div>

      {/* Connected Corridors List */}
      {routeDest === null && (
        <ul className="mt-3 space-y-1.5">
          {selCorridors.slice(0, 3).map((c) => {
            const otherIdx = c.a === selectedHub ? c.b : c.a
            const other = ME_HUBS[otherIdx]
            const isClosed = closedSet.has(c.i)
            const col = heroCorrColor(c.kind, isClosed)
            const liveRow = liveCorridors?.get(livePairKey(selHub.en, other.en))
            return (
              <li
                key={c.i}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#020D1C]/80 px-2.5 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => !isClosed && selectRouteDestination(otherIdx)}
                  className="min-w-0 cursor-pointer text-start"
                >
                  <p className="truncate font-semibold text-wasel-text hover:text-wasel-cyan">
                    {isAr ? `${other.ar} ← ${selHub.ar}` : `${selHub.en} → ${other.en}`}
                  </p>
                  <p className="flex items-center gap-2 text-[11px] text-[#8CB0C8]">
                    <span style={{ color: col }} className="font-bold uppercase">
                      {t.modes[c.kind]}
                    </span>
                    <span>·</span>
                    <span>{formatDuration(c.minutes, isAr)}</span>
                    {liveRow && (liveRow.trips > 0 || liveRow.parcels > 0) && (
                      <span className="font-bold text-wasel-lime">
                        · {liveRow.trips}🚗 {liveRow.parcels}📦
                      </span>
                    )}
                  </p>
                </button>
                {isClosed ? (
                  <span className="shrink-0 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-[#FF8389]">
                    {t.closed}
                  </span>
                ) : (
                  onCorridorAction && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => onCorridorAction('ride', selHub.en, other.en)}
                        className="cursor-pointer rounded-lg border border-wasel-cyan/40 bg-wasel-cyan/12 px-2 py-1 text-[11px] font-bold text-wasel-cyan hover:bg-wasel-cyan/22"
                      >
                        {t.bookRide}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCorridorAction('parcel', selHub.en, other.en)}
                        className="cursor-pointer rounded-lg border border-wasel-lime/40 bg-wasel-lime/12 px-2 py-1 text-[11px] font-bold text-wasel-lime hover:bg-wasel-lime/22"
                      >
                        {t.sendParcel}
                      </button>
                    </div>
                  )
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#7DA4C0]">
          {telemetry.simulatedVehicles} {isAr ? 'مركبة محاكاة' : 'sim vehicles'}
        </span>
        <button
          type="button"
          onClick={onExploreAction}
          className="cursor-pointer text-xs font-bold text-wasel-cyan hover:underline"
        >
          {t.fullRoute}
        </button>
      </div>
    </aside>
  )

  return (
    <section
      aria-label={t.simBadge}
      className="wasel-rise glass relative overflow-hidden rounded-[2rem] border border-wasel-cyan/25"
    >
      {/* Desktop full-bleed hero layout; mobile stacks cleanly */}
      <div className="relative flex flex-col lg:min-h-[640px] lg:justify-between">
        {/* Interactive Canvas Stage */}
        <div
          ref={containerRef}
          className="relative order-2 h-[370px] w-full sm:h-[450px] lg:order-none lg:absolute lg:inset-0 lg:h-full"
        >
          <canvas
            ref={canvasRef}
            width={1420}
            height={860}
            tabIndex={0}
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
            onBlur={() => setKbIdx(null)}
            className="block h-full w-full cursor-grab touch-none select-none focus:outline-2 focus:outline-wasel-cyan/60 focus:outline-offset-[-2px]"
            aria-label={
              isAr
                ? `محاكاة تفاعلية لشبكة التنقل في الشرق الأوسط — ${selectedHub !== null ? ME_HUBS[selectedHub].ar : 'لا مدينة محددة'}`
                : `Interactive Middle East mobility network map simulation — ${selectedHub !== null ? ME_HUBS[selectedHub].en : 'no city selected'}`
            }
          />

          {/* Floating Map Controls (Top-End on Desktop, Top-Right inside Canvas on Mobile) */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-end gap-1.5 sm:inset-x-5 sm:top-5">
            {/* Compact City Search */}
            <div className="pointer-events-auto relative hidden sm:block">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchMatches[0] !== undefined) {
                    focusHub(searchMatches[0], false)
                  } else if (e.key === 'Escape') {
                    setSearchQuery('')
                    setSearchOpen(false)
                  }
                }}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="h-9 w-40 rounded-full border border-white/15 bg-[#030e1c]/85 px-3.5 text-xs font-semibold text-wasel-text placeholder:text-[#7DA4C0] backdrop-blur-md outline-none focus:w-48 focus:border-wasel-cyan transition-all"
              />
              {searchOpen && searchMatches.length > 0 && (
                <ul className="absolute end-0 mt-1.5 w-56 overflow-hidden rounded-xl border border-wasel-cyan/25 bg-[#030e1c]/95 shadow-xl backdrop-blur-xl">
                  {searchMatches.map((hi) => {
                    const h = ME_HUBS[hi]
                    return (
                      <li key={hi}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            focusHub(hi, false)
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-wasel-cyan/12"
                        >
                          <span className="flex items-center gap-2 font-semibold text-wasel-text">
                            <span
                              className="size-1.5 rounded-full"
                              style={{ background: COUNTRY_META[h.country].color }}
                            />
                            {isAr ? h.ar : h.en}
                          </span>
                          <span className="text-[11px] text-[#7DA4C0]">
                            {COUNTRY_META[h.country][isAr ? 'ar' : 'en']}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/12 bg-[#030e1c]/82 p-1 backdrop-blur-md">
              {(Object.keys(ME_SCENARIOS) as MEScenario[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onScenarioChange(sc)}
                  className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors ${
                    scenario === sc
                      ? sc === 'border_closure'
                        ? 'bg-[#FF6B6B]/25 text-[#FF9BA0]'
                        : sc === 'surge'
                          ? 'bg-[#FFD275]/25 text-[#FFD275]'
                          : 'bg-wasel-cyan text-wasel-bg'
                      : 'text-[#9BC2DC] hover:text-wasel-text'
                  }`}
                >
                  {ME_SCENARIOS[sc][lang]}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto hidden items-center gap-1 rounded-full border border-white/12 bg-[#030e1c]/82 p-1 backdrop-blur-md sm:flex">
              {(
                [
                  ['road', t.modes.road, showRoad, setShowRoad],
                  ['air', t.modes.air, showAir, setShowAir],
                  ['sea', t.modes.sea, showSea, setShowSea],
                  ['rail', t.modes.rail, showRail, setShowRail],
                ] as const
              ).map(([key, label, active, setter]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setter((v) => !v)}
                  className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors ${
                    active
                      ? 'bg-wasel-cyan/20 text-wasel-cyan'
                      : 'text-[#6D93AD] hover:text-[#ADC8DC]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={show3D}
                onClick={() => setShow3D((v) => !v)}
                className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors ${
                  show3D
                    ? 'bg-wasel-lime/20 text-wasel-lime'
                    : 'text-[#6D93AD] hover:text-[#ADC8DC]'
                }`}
              >
                {t.view3d}
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/12 bg-[#030e1c]/82 p-1 backdrop-blur-md">
              <button
                type="button"
                aria-label={isAr ? 'تصغير' : 'Zoom out'}
                onClick={() => zoomBy(1.25)}
                className="grid size-7 cursor-pointer place-items-center rounded-full text-sm font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
              >
                −
              </button>
              <button
                type="button"
                aria-label={isAr ? 'إعادة ضبط العرض' : 'Reset map view'}
                onClick={resetCamera}
                className="grid size-7 cursor-pointer place-items-center rounded-full text-xs font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
              >
                ⊡
              </button>
              <button
                type="button"
                aria-label={isAr ? 'تكبير' : 'Zoom in'}
                onClick={() => zoomBy(0.8)}
                className="grid size-7 cursor-pointer place-items-center rounded-full text-sm font-bold text-[#9BC2DC] hover:bg-white/10 hover:text-wasel-cyan"
              >
                +
              </button>
            </div>
          </div>

          {/* Desktop Floating Hub Inspector */}
          {selHub && (
            <div className="pointer-events-auto absolute end-5 bottom-11 z-20 hidden w-88 lg:block">
              {inspectorCard}
            </div>
          )}

          {/* Subtle bottom-end legend / hint on desktop */}
          <div className="pointer-events-none absolute start-5 bottom-3 z-10 hidden items-center gap-4 text-[11px] font-medium text-[#8CB0C8] lg:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-wasel-cyan" />
              {t.roads}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-[#A78BFA]" />
              {t.airs}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-[#60A5FA]" />
              {t.seas}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-[#A3E635]" />
              {t.rails}
            </span>
            <span className="text-[#6E93AD]">· {t.dragHint}</span>
          </div>
        </div>

        {/* Directional readability scrim on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 z-10 hidden w-[48%] bg-gradient-to-r from-[#061726]/95 via-[#061726]/72 to-transparent lg:block rtl:bg-gradient-to-l"
        />

        {/* Hero Copy Overlay (Top on Mobile, Start Column on Desktop) */}
        <div className="pointer-events-none relative z-20 order-1 flex flex-col justify-between p-5 sm:p-7 lg:max-w-[490px] lg:p-9 lg:pt-16">
          <div className="pointer-events-auto">
            <p className="inline-flex items-center gap-2 rounded-full border border-wasel-cyan/35 bg-[#061726]/80 px-3 py-1.5 text-[11px] font-bold tracking-wider text-wasel-cyan backdrop-blur-md">
              <span className="size-2 rounded-full bg-wasel-lime shadow-[0_0_0_4px_rgba(199,255,26,0.22)]" />
              {t.badge}
            </p>

            <h1 className="mt-4 font-grotesk text-[clamp(2.4rem,6vw,4.35rem)] leading-[0.95] font-bold tracking-tighter text-wasel-text">
              <span className="block">{t.h1a}</span>
              <span className="text-gradient-brand block pb-1.5">{t.h1b}</span>
            </h1>

            <p className="mt-3 max-w-[40ch] text-sm leading-6 text-[#C3D7E6] sm:text-base sm:leading-7">
              {t.sub}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="sheen relative min-h-12 cursor-pointer overflow-hidden rounded-2xl bg-wasel-cyan px-6 text-sm font-bold text-wasel-bg shadow-[0_14px_34px_-10px_rgba(22,199,242,0.75)] transition-transform hover:bg-[#5CD9F8] active:scale-95"
              >
                {t.ctaPrimary}
              </button>
              <button
                type="button"
                onClick={onExploreAction}
                className="min-h-12 cursor-pointer rounded-2xl border border-white/20 bg-[#061726]/70 px-5 text-sm font-bold text-wasel-text backdrop-blur-md transition-colors hover:border-wasel-cyan/45 hover:bg-white/10"
              >
                {t.ctaSecondary}
              </button>
            </div>

            {/* Quick-focus regional hub pills */}
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-bold tracking-wider text-[#8CB0C8] uppercase">
                {t.quickFocus}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FEATURED_HUB_INDICES.map((hi) => {
                  const hub = ME_HUBS[hi]
                  const active = selectedHub === hi
                  return (
                    <button
                      key={hub.en}
                      type="button"
                      onClick={() => focusHub(hi)}
                      className={pillCls(active)}
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ background: COUNTRY_META[hub.country].color }}
                        aria-hidden="true"
                      />
                      {isAr ? hub.ar : hub.en}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {liveStats && (
            <div className="pointer-events-auto mt-5 hidden items-center gap-3 self-start rounded-2xl border border-wasel-lime/25 bg-[#071C24]/85 px-3.5 py-2 text-xs backdrop-blur-md lg:inline-flex">
              <span className="size-2 rounded-full bg-wasel-lime" aria-hidden="true" />
              <span className="font-semibold text-wasel-lime">
                {liveStats.activeTrips} {isAr ? 'رحلة نشطة' : 'live trips'}
              </span>
              <span className="text-[#6D93AD]">·</span>
              <span className="text-[#C3D7E6]">
                {liveStats.seatsOpen} {isAr ? 'مقعد متاح' : 'seats open'}
              </span>
              <span className="text-[#6D93AD]">·</span>
              <span className="text-[#C3D7E6]">
                {liveStats.driversOnline} {isAr ? 'سائق متاح' : 'drivers online'}
              </span>
            </div>
          )}
        </div>

        {/* Mobile Mode Toggles & Hub Inspector */}
        <div className="order-3 space-y-3 border-t border-white/10 bg-[#041426]/85 p-4 lg:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['road', t.modes.road, showRoad, setShowRoad],
                ['air', t.modes.air, showAir, setShowAir],
                ['sea', t.modes.sea, showSea, setShowSea],
                ['rail', t.modes.rail, showRail, setShowRail],
              ] as const
            ).map(([key, label, active, setter]) => (
              <button
                key={key}
                type="button"
                onClick={() => setter((v) => !v)}
                className={pillCls(active)}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={show3D}
              onClick={() => setShow3D((v) => !v)}
              className={pillCls(show3D)}
            >
              {t.view3d}
            </button>
          </div>
          {inspectorCard}
        </div>
      </div>
    </section>
  )
}
