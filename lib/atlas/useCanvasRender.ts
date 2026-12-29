// useCanvasRender — all canvas drawing logic: offscreen static cache, live
// overlay, vehicle simulation, animation loop. Zero React state; reads refs
// and config passed by the orchestrator.

import { useCallback, useEffect, useRef } from 'react'
import {
  COUNTRY_META,
  COUNTRY_OUTLINES,
  ME_HUBS,
  ME_CORRIDORS,
  type Country,
} from '@/middleEastModel'
import {
  ATLAS,
  type AtlasHub,
  type AtlasCorridor,
  type AtlasLiveRow,
  type AtlasRenderConfig,
} from '@/lib/atlas/constants'
import {
  corridorColor,
  liveCorridorColor,
  liveKey,
  worldToScreen,
  bezierPoint,
  corridorControlPoint,
} from '@/lib/atlas/geometry'

// ── Vehicle sim ───────────────────────────────────────────────────────────
interface MEVeh {
  id: number
  corr: number
  t: number
  spd: number
  dir: 1 | -1
  type: 'passenger' | 'parcel'
  sx: number
  sy: number
}

function initVehicles(corridors: AtlasCorridor[]): MEVeh[] {
  return corridors.flatMap((c, ci) => {
    if (c.capacity === 0) return []
    const n = Math.max(ATLAS.VEHICLE_COUNT_MIN, Math.floor(c.capacity * ATLAS.VEHICLE_COUNT_RATIO))
    return Array.from({ length: n }, (_, i) => ({
      id: ci * 10 + i,
      corr: ci,
      t: i / n,
      spd: ATLAS.VEHICLE_INITIAL_SPEED + Math.random() * ATLAS.VEHICLE_SPEED_VARIANCE,
      dir: 1 as 1 | -1,
      type: Math.random() < ATLAS.VEHICLE_PARCEL_CHANCE ? 'parcel' : 'passenger',
      sx: 0,
      sy: 0,
    }))
  })
}

export function useCanvasRender({
  canvasRef,
  staticCanvasRef,
  staticKeyRef,
  vbRef,
  dragRef,
  touchRef,
  hoverRef,
  pressRef,
  visibleRef,
  rafRef,
  tRef,
  vehRef,
  reducedMotionRef,
  config,
}: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  staticCanvasRef: React.RefObject<HTMLCanvasElement | null>
  staticKeyRef: React.RefObject<string>
  vbRef: React.RefObject<{ x: number; y: number; w: number; h: number }>
  dragRef: React.RefObject<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>
  touchRef: React.RefObject<{
    mode: 'pan' | 'pinch' | null
    sx: number
    sy: number
    ox: number
    oy: number
    dist: number
    moved: boolean
  }>
  hoverRef: React.RefObject<number | null>
  pressRef: React.RefObject<number | null>
  visibleRef: React.RefObject<boolean>
  rafRef: React.RefObject<number>
  tRef: React.RefObject<number>
  vehRef: React.RefObject<MEVeh[] | null>
  reducedMotionRef: React.RefObject<boolean>
  config: AtlasRenderConfig & {
    followCam?: boolean
    trackedVehicle?: number | null
  }
}) {
  const {
    hubs, corridors, liveCorridors, selectedHub, favs, scenario,
    filterCountry, showRoad, showAir, showSea, showRail, showHeat, isAr, closedSet,
    followCam, trackedVehicle, hubDegree,
  } = config

  // ── Precomputed geometry (computed once) ────────────────────────────────
  const outlinePtsRef = useRef<{ country: Country; pts: [number, number][] }[]>([])
  const corrCPRef = useRef<[number, number][]>([])
  const starRef = useRef<{ x: number; y: number }[]>([])

  if (outlinePtsRef.current.length === 0) {
    outlinePtsRef.current = COUNTRY_OUTLINES.map((outline) => ({
      country: outline.country,
      pts: (outline.d.match(/[ML]\s*[\d.]+\s+[\d.]+/g) ?? []).map((cmd) => {
        const parts = cmd.trim().split(/\s+/)
        return [parseFloat(parts[1]), parseFloat(parts[2])] as [number, number]
      }),
    }))
    corrCPRef.current = corridors.map((c) =>
      corridorControlPoint(hubs[c.a], hubs[c.b], c.kind),
    )
    starRef.current = Array.from({ length: ATLAS.STAR_COUNT }, (_, i) => {
      const a = Math.abs(Math.sin(i * ATLAS.STAR_A_COEFF) * ATLAS.STAR_A_MUL)
      const b = Math.abs(Math.sin(i * ATLAS.STAR_B_COEFF) * ATLAS.STAR_B_MUL)
      return {
        x: (a - Math.floor(a)) * ATLAS.STAR_X_MAX,
        y: (b - Math.floor(b)) * ATLAS.STAR_Y_MAX,
      }
    })
  }

  // ── Lazily allocated vehicle array ─────────────────────────────────────
  if (!vehRef.current) vehRef.current = initVehicles(corridors)

  // ── Static layer draw ───────────────────────────────────────────────────
  const drawStatic = useCallback(
    (sctx: CanvasRenderingContext2D, sx: number, sy: number, tx: (n: number) => number, ty: (n: number) => number) => {
      const W = ATLAS.WORLD_W
      const H = ATLAS.WORLD_H

      // Background
      sctx.fillStyle = ATLAS.BG
      sctx.fillRect(0, 0, W, H)

      // Fine grid
      sctx.strokeStyle = `rgba(22,199,242,${ATLAS.GRID_ALPHA})`
      sctx.lineWidth = ATLAS.GRID_WIDTH
      for (let gx = 0; gx < W; gx += ATLAS.GRID_STEP * sx) {
        sctx.beginPath()
        sctx.moveTo(gx, 0)
        sctx.lineTo(gx, H)
        sctx.stroke()
      }
      for (let gy = 0; gy < H; gy += ATLAS.GRID_STEP * sy) {
        sctx.beginPath()
        sctx.moveTo(0, gy)
        sctx.lineTo(W, gy)
        sctx.stroke()
      }

      // Ambient corner glows
      const glow = (cx: number, cy: number, col: string) => {
        const rg = sctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75)
        rg.addColorStop(0, col)
        rg.addColorStop(1, 'rgba(0,0,0,0)')
        sctx.fillStyle = rg
        sctx.fillRect(0, 0, W, H)
      }
      glow(W * 0.12, H * 0.18, 'rgba(22,199,242,0.10)')
      glow(W * 0.88, H * 0.86, 'rgba(199,255,26,0.07)')

      // Country outlines
      outlinePtsRef.current.forEach(({ country, pts }) => {
        if (filterCountry !== 'all' && country !== filterCountry) return
        const meta = COUNTRY_META[country]
        if (!meta) return
        sctx.beginPath()
        pts.forEach(([wx, wy], i) => {
          if (i === 0) sctx.moveTo(tx(wx), ty(wy))
          else sctx.lineTo(tx(wx), ty(wy))
        })
        sctx.closePath()
        sctx.fillStyle = meta.color + '08'
        sctx.strokeStyle = meta.color + '30'
        sctx.lineWidth = 0.8
        sctx.fill()
        sctx.stroke()
      })

      // Corridors
      corridors.forEach((corr, ci) => {
        if (corr.capacity === 0) return
        if (!showRoad && corr.kind === 'road') return
        if (!showAir && corr.kind === 'air') return
        if (!showSea && corr.kind === 'sea') return
        if (!showRail && corr.kind === 'rail') return
        const a = hubs[corr.a]
        const b = hubs[corr.b]
        if (filterCountry !== 'all' && a.country !== filterCountry && b.country !== filterCountry) return
        const closed = closedSet.has(ci)
        const col = corridorColor(corr.kind, closed)
        const ax = tx(a.x), ay = ty(a.y)
        const bx = tx(b.x), by = ty(b.y)
        const [cwx, cwy] = corrCPRef.current[ci]
        const cpx = tx(cwx), cpy = ty(cwy)
        sctx.beginPath()
        sctx.moveTo(ax, ay)
        sctx.quadraticCurveTo(cpx, cpy, bx, by)
        sctx.strokeStyle = col + ATLAS.CORRIDOR_GLOW_ALPHA
        sctx.lineWidth = ATLAS.CORRIDOR_BASE_WIDTH * sx
        sctx.stroke()
        sctx.beginPath()
        sctx.moveTo(ax, ay)
        sctx.quadraticCurveTo(cpx, cpy, bx, by)
        sctx.strokeStyle = closed ? ATLAS.RED + ATLAS.CORRIDOR_CLOSED_ALPHA : col + ATLAS.CORRIDOR_ACTIVE_ALPHA
        sctx.lineWidth = corr.kind === 'air' ? ATLAS.CORRIDOR_AIR_WIDTH * sx : ATLAS.CORRIDOR_STROKE_WIDTH * sx
        sctx.setLineDash(
          closed ? ATLAS.DASH_CLOSED
            : corr.kind === 'air' ? ATLAS.DASH_AIR
              : corr.kind === 'sea' ? ATLAS.DASH_SEA
                : corr.kind === 'rail' ? ATLAS.DASH_RAIL
                  : ATLAS.DASH_ROAD,
        )
        sctx.stroke()
        sctx.setLineDash([])
      })

      // Heatmap rings
      if (showHeat) {
        hubs.forEach((hub, hi) => {
          if (filterCountry !== 'all' && hub.country !== filterCountry) return
          const conns = corridors.filter((c, ci) => !closedSet.has(ci) && (c.a === hi || c.b === hi)).length
          if (conns === 0) return
          const norm = Math.min(conns / ATLAS.HEAT_MAX_CONNS, 1)
          const hx = tx(hub.x), hy = ty(hub.y)
          const hr = (ATLAS.HEAT_RING_BASE + norm * ATLAS.HEAT_RING_VAR) * sx
          const gr = sctx.createRadialGradient(hx, hy, 0, hx, hy, hr)
          const meta = COUNTRY_META[hub.country]
          const baseColor = meta ? meta.color : ATLAS.CYAN
          gr.addColorStop(0, baseColor + ATLAS.HEAT_ALPHA_START)
          gr.addColorStop(1, 'transparent')
          sctx.fillStyle = gr
          sctx.beginPath()
          sctx.arc(hx, hy, hr, 0, Math.PI * 2)
          sctx.fill()
        })
      }

      // Hub nodes + labels
      hubs.forEach((hub) => {
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        const meta = COUNTRY_META[hub.country]
        const col = meta ? meta.color : ATLAS.CYAN
        const r = hub.r * sx
        const hx = tx(hub.x), hy = ty(hub.y)
        // Glow ring
        sctx.strokeStyle = col + '50'
        sctx.lineWidth = ATLAS.HUB_GLOW_STROKE_WIDTH * sx
        sctx.beginPath()
        sctx.arc(hx, hy, r + ATLAS.HUB_GLOW_R_OFFSET * sx, 0, Math.PI * 2)
        sctx.stroke()
        // Core
        const gr2 = sctx.createRadialGradient(hx, hy, 0, hx, hy, r)
        gr2.addColorStop(0, col + '50')
        gr2.addColorStop(1, col + '10')
        sctx.fillStyle = gr2
        sctx.beginPath()
        sctx.arc(hx, hy, r, 0, Math.PI * 2)
        sctx.fill()
        sctx.strokeStyle = col
        sctx.lineWidth = ATLAS.HUB_STROKE_WIDTH * sx
        sctx.beginPath()
        sctx.arc(hx, hy, r, 0, Math.PI * 2)
        sctx.stroke()
        // Inner dot
        sctx.fillStyle = col
        sctx.beginPath()
        sctx.arc(hx, hy, r * ATLAS.HUB_INNER_DOT_RATIO, 0, Math.PI * 2)
        sctx.fill()
        // Label
        const lText = isAr ? hub.ar : hub.en
        const fontSize = Math.max(ATLAS.HUB_MIN_FONT, Math.round((hub.r === ATLAS.HUB_LARGE_R ? ATLAS.HUB_LARGE_FONT : ATLAS.HUB_NORMAL_FONT) * Math.min(sx, ATLAS.HUB_MAX_FONT_SCALE)))
        sctx.font = `${fontSize}px Inter,sans-serif`
        const tw = sctx.measureText(lText).width
        const ly = hy + (hub.r + ATLAS.HUB_LABEL_Y_OFFSET) * sx
        const pw = tw + ATLAS.HUB_LABEL_PILL_PAD_X, ph = fontSize + ATLAS.HUB_LABEL_PILL_PAD_Y
        const px2 = hx - pw / 2, py2 = ly - ph * 0.8
        sctx.fillStyle = `rgba(2,13,28,${ATLAS.HUB_LABEL_BG_ALPHA})`
        sctx.strokeStyle = col + Math.round(ATLAS.HUB_LABEL_STROKE_ALPHA * 255).toString(16).padStart(2, '0')
        sctx.lineWidth = 0.7
        sctx.beginPath()
        sctx.roundRect(px2, py2, pw, ph, ATLAS.HUB_LABEL_ROUND)
        sctx.fill()
        sctx.stroke()
        sctx.fillStyle = ATLAS.HUB_LABEL_TEXT
        sctx.textAlign = 'center'
        sctx.fillText(lText, hx, ly)
      })

      // Badge
      sctx.font = `italic bold ${Math.round(ATLAS.BADGE_FONT_SCALE * sx)}px Inter,sans-serif`
      const badge = isAr ? 'الشرق الأوسط — محاكاة' : 'MIDDLE EAST  ·  SIMULATION'
      const bw = sctx.measureText(badge).width + 20, bh = ATLAS.BADGE_HEIGHT * sy
      const bx = (ATLAS.WORLD_W - bw) / 2, by = ATLAS.BADGE_Y_OFFSET * sy
      sctx.fillStyle = 'rgba(2,13,28,0.85)'
      sctx.strokeStyle = 'rgba(22,199,242,0.3)'
      sctx.lineWidth = 1
      sctx.beginPath()
      sctx.roundRect(bx, by, bw, bh, ATLAS.BADGE_ROUND)
      sctx.fill()
      sctx.stroke()
      sctx.fillStyle = 'rgba(22,199,242,0.6)'
      sctx.textAlign = 'left'
      sctx.fillText(badge, bx + ATLAS.BADGE_PAD_X, by + bh * 0.72)

      // Compass
      const cx2 = ATLAS.WORLD_W - ATLAS.COMPASS_X_OFFSET * sx
      const cy2 = ATLAS.COMPASS_Y_OFFSET * sy
      const cr = ATLAS.COMPASS_R * sx
      sctx.strokeStyle = ATLAS.CYAN + ATLAS.COMPASS_ALPHA
      sctx.lineWidth = ATLAS.COMPASS_STROKE_WIDTH * sx
      sctx.fillStyle = `rgba(2,13,28,${ATLAS.COMPASS_FILL_ALPHA})`
      sctx.beginPath()
      sctx.arc(cx2, cy2, cr, 0, Math.PI * 2)
      sctx.fill()
      sctx.stroke()
      sctx.fillStyle = '#FFFFFF'
      sctx.font = `bold ${Math.round(ATLAS.COMPASS_N_FONT_SCALE * sx)}px Inter,sans-serif`
      sctx.textAlign = 'center'
      sctx.fillText('N', cx2, cy2 - cr + 10 * sy)
      sctx.fillStyle = ATLAS.CYAN
      sctx.beginPath()
      sctx.moveTo(cx2, cy2 - cr + 5 * sy)
      sctx.lineTo(cx2 - ATLAS.COMPASS_TRIANGLE_SIZE * sx, cy2 + ATLAS.COMPASS_TRIANGLE_SIZE * sy)
      sctx.lineTo(cx2 + ATLAS.COMPASS_TRIANGLE_SIZE * sx, cy2 + ATLAS.COMPASS_TRIANGLE_SIZE * sy)
      sctx.closePath()
      sctx.fill()
    },
    [corridors, hubs, filterCountry, closedSet, showRoad, showAir, showSea, showRail, showHeat, isAr],
  )

  // ── Live draw ───────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = canvas.width
    const H = canvas.height
    const vb = vbRef.current
    const sx = W / vb.w
    const sy = H / vb.h
    const tx = (worldX: number) => (worldX - vb.x) * sx
    const ty = (worldY: number) => (worldY - vb.y) * sy

    // Refresh offscreen static layer when view/filters changed
    const key = `${vb.x}|${vb.y}|${vb.w}|${vb.h}|${filterCountry}|${scenario}|${showRoad}|${showAir}|${showSea}|${showRail}|${showHeat}|${isAr}`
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
        drawStatic(sctx, sx, sy, tx, ty)
        staticKeyRef.current = key
      }
    }
    ctx.drawImage(staticCanvasRef.current!, 0, 0)

    // Live corridor overlay
    if (liveCorridors && liveCorridors.size > 0) {
      corridors.forEach((corr, ci) => {
        if (corr.capacity === 0 || closedSet.has(ci)) return
        const row = liveCorridors.get(liveKey(hubs[corr.a].en, hubs[corr.b].en))
        if (!row || (row.trips === 0 && row.parcels === 0)) return
        if (filterCountry !== 'all') {
          const a = hubs[corr.a], b = hubs[corr.b]
          if (a.country !== filterCountry && b.country !== filterCountry) return
        }
        const a = hubs[corr.a], b = hubs[corr.b]
        const [cwx, cwy] = corrCPRef.current[ci]
        const load = row.trips / Math.max(1, corr.capacity)
        const liveCol = liveCorridorColor(load)
        ctx.beginPath()
        ctx.moveTo(tx(a.x), ty(a.y))
        ctx.quadraticCurveTo(tx(cwx), ty(cwy), tx(b.x), ty(b.y))
        ctx.strokeStyle = liveCol + 'CC'
        ctx.lineWidth = 2.4 * sx
        ctx.setLineDash([])
        ctx.stroke()
        const mx = tx(0.25 * a.x + 0.5 * cwx + 0.25 * b.x)
        const my = ty(0.25 * a.y + 0.5 * cwy + 0.25 * b.y)
        const label = row.parcels > 0 ? `${row.trips}🚗 ${row.parcels}📦` : `${row.trips}🚗`
        const fSize = Math.max(9, Math.round(10 * Math.min(sx, 1.4)))
        ctx.font = `bold ${fSize}px Inter,sans-serif`
        const tw2 = ctx.measureText(label).width
        const bw2 = tw2 + 10, bh2 = fSize + 7
        ctx.fillStyle = 'rgba(2,13,28,0.88)'
        ctx.strokeStyle = liveCol + '80'
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.roundRect(mx - bw2 / 2, my - bh2 * 0.75, bw2, bh2, 3)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = liveCol
        ctx.textAlign = 'center'
        ctx.fillText(label, mx, my)
      })
    }

    // Starfield
    starRef.current.forEach((s, i) => {
      const tw = 0.35 + 0.35 * Math.sin(tRef.current * ATLAS.TWINKLE_SPEED + i * ATLAS.TWINKLE_PHASE)
      ctx.fillStyle = `rgba(234,246,255,${(ATLAS.TWINKLE_ALPHA_BASE + tw * ATLAS.TWINKLE_ALPHA_VAR).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(tx(s.x), ty(s.y), Math.max(0.6, 1.1 * sx), 0, Math.PI * 2)
      ctx.fill()
    })

    // Selected hub emphasis
    if (selectedHub !== null) {
      corridors.forEach((corr, ci) => {
        if (corr.a !== selectedHub && corr.b !== selectedHub) return
        if (corr.capacity === 0) return
        const a = hubs[corr.a], b = hubs[corr.b]
        const col = corridorColor(corr.kind, closedSet.has(ci))
        const [cwx, cwy] = corrCPRef.current[ci]
        ctx.beginPath()
        ctx.moveTo(tx(a.x), ty(a.y))
        ctx.quadraticCurveTo(tx(cwx), ty(cwy), tx(b.x), ty(b.y))
        ctx.strokeStyle = closedSet.has(ci) ? ATLAS.RED + 'CC' : col + 'CC'
        ctx.lineWidth = 2.6 * sx
        ctx.setLineDash(closedSet.has(ci) ? ATLAS.DASH_CLOSED : [])
        ctx.lineDashOffset = closedSet.has(ci) ? 0 : -(tRef.current * 26)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineDashOffset = 0
      })
      const sh = hubs[selectedHub]
      ctx.strokeStyle = ATLAS.HUB_SELECTED_STROKE
      ctx.lineWidth = ATLAS.HUB_SELECTED_STROKE_WIDTH * sx
      ctx.setLineDash(ATLAS.HUB_SELECTED_DASH)
      ctx.beginPath()
      ctx.arc(tx(sh.x), ty(sh.y), (sh.r + ATLAS.HUB_SELECTED_RING_OFFSET) * sx, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Vehicles
    const vehs = vehRef.current!
    for (let vi = 0; vi < vehs.length; vi++) {
      const v = vehs[vi]
      const corr = corridors[v.corr]
      if (!corr || corr.capacity === 0) continue
      if (!showRoad && corr.kind === 'road') continue
      if (!showAir && corr.kind === 'air') continue
      if (!showSea && corr.kind === 'sea') continue
      if (!showRail && corr.kind === 'rail') continue
      if (closedSet.has(v.corr)) continue
      const a = hubs[corr.a], b = hubs[corr.b]
      if (filterCountry !== 'all' && a.country !== filterCountry && b.country !== filterCountry) continue
      const [cwx, cwy] = corrCPRef.current[v.corr]
      const [vx, vy] = bezierPoint(tx(a.x), ty(a.y), tx(cwx), ty(cwy), tx(b.x), ty(b.y), v.t)
      const col = corridorColor(corr.kind, false)
      const r = (corr.kind === 'air' ? ATLAS.VEHICLE_R_AIR : ATLAS.VEHICLE_R_ROAD) * sx
      // Glow halo
      ctx.fillStyle = col + ATLAS.VEHICLE_GLOW_ALPHA
      ctx.beginPath()
      ctx.arc(vx, vy, r * ATLAS.VEHICLE_GLOW_RATIO, 0, Math.PI * 2)
      ctx.fill()
      // Mode glyph
      const glyph = corr.kind === 'air' ? ATLAS.VEHICLE_AIR_GLYPH
        : corr.kind === 'sea' ? ATLAS.VEHICLE_PARCEL_GLYPH
          : corr.kind === 'rail' ? ATLAS.VEHICLE_RAIL_GLYPH : null
      if (glyph) {
        const fontSize = Math.max(ATLAS.VEHICLE_GLYPH_FONT_MIN, Math.round(ATLAS.VEHICLE_GLYPH_FONT_SCALE * sx))
        ctx.font = `${fontSize}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = col
        ctx.fillText(glyph, vx, vy)
        ctx.textBaseline = 'alphabetic'
      } else {
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(vx, vy, r, 0, Math.PI * 2)
        ctx.fill()
      }
      // SIM micro-label
      if (sx > ATLAS.VEHICLE_SIM_LABEL_ZOOM_THRESHOLD) {
        const simSize = Math.max(ATLAS.VEHICLE_SIM_LABEL_MIN, Math.round(ATLAS.VEHICLE_SIM_LABEL_SCALE * sx))
        ctx.font = `${simSize}px Inter,sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillStyle = col + '90'
        ctx.fillText(isAr ? ATLAS.VEHICLE_SIM_TEXT_AR : ATLAS.VEHICLE_SIM_TEXT_EN, vx, vy + r * ATLAS.VEHICLE_SIM_LABEL_Y_OFFSET)
        ctx.textBaseline = 'alphabetic'
      }
    }

    // Hover halo
    if (hoverRef.current !== null) {
      const hub = hubs[hoverRef.current]
      const meta = COUNTRY_META[hub.country]
      const col = meta ? meta.color : ATLAS.CYAN
      ctx.strokeStyle = col + ATLAS.HUB_HOVER_STROKE_ALPHA
      ctx.lineWidth = ATLAS.HUB_HOVER_STROKE_WIDTH * sx
      ctx.beginPath()
      ctx.arc(tx(hub.x), ty(hub.y), (hub.r + ATLAS.HUB_HOVER_RING_OFFSET) * sx, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Press feedback
    if (pressRef.current !== null) {
      const hub = hubs[pressRef.current]
      const meta = COUNTRY_META[hub.country]
      const col = meta ? meta.color : ATLAS.CYAN
      ctx.fillStyle = col + ATLAS.HUB_PRESS_FILL_ALPHA
      ctx.beginPath()
      ctx.arc(tx(hub.x), ty(hub.y), (hub.r + ATLAS.HUB_PRESS_RING_OFFSET) * sx, 0, Math.PI * 2)
      ctx.fill()
    }

    // Breathing pulses
    hubs.forEach((hub, hi) => {
      if (filterCountry !== 'all' && hub.country !== filterCountry) return
      const sel = selectedHub === hi
      if (!sel && (hubDegree[hi] ?? 0) < ATLAS.HUB_BUSY_DEGREE) return
      const meta = COUNTRY_META[hub.country]
      const col = meta ? meta.color : ATLAS.CYAN
      const phase = (tRef.current * ATLAS.HUB_BREATH_SPEED + (hi % 7) * ATLAS.HUB_BREATH_PHASE_OFFSET) % 1
      ctx.globalAlpha = (1 - phase) * (sel ? ATLAS.HUB_BREATH_SEL_ALPHA : ATLAS.HUB_BREATH_BUSY_ALPHA)
      ctx.strokeStyle = col
      ctx.lineWidth = 1.2 * sx
      ctx.beginPath()
      ctx.arc(tx(hub.x), ty(hub.y), (hub.r + (ATLAS.BREATH_RING_BASE + phase * ATLAS.BREATH_RING_VAR)) * sx, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
    })

    // Favourites
    if (favs.length > 0) {
      ctx.font = `${Math.round(11 * sx)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      favs.forEach((hi) => {
        const hub = hubs[hi]
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        ctx.fillStyle = ATLAS.STAR_COLOR
        ctx.fillText('★', tx(hub.x) + (hub.r + 6) * sx, ty(hub.y) - (hub.r + 4) * sx)
      })
      ctx.textBaseline = 'alphabetic'
    }

    // Surge visual
    if (scenario === 'surge') {
      const pulse = 0.5 + 0.5 * Math.sin(tRef.current * ATLAS.SURGE_PULSE_SPEED)
      hubs.forEach((hub) => {
        if (filterCountry !== 'all' && hub.country !== filterCountry) return
        ctx.strokeStyle = `rgba(255,210,117,${ATLAS.SURGE_PULSE_BASE + pulse * ATLAS.SURGE_PULSE_VAR})`
        ctx.lineWidth = 1.5 * sx
        ctx.beginPath()
        ctx.arc(tx(hub.x), ty(hub.y), (hub.r + ATLAS.SURGE_RING_OFFSET + pulse * 10) * sx, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.fillStyle = `rgba(255,167,51,${ATLAS.SURGE_FILL_BASE + pulse * ATLAS.SURGE_FILL_VAR})`
      ctx.fillRect(0, 0, W, H)
      const sorted = corridors.map((c, ci) => ({ c, ci }))
        .filter(({ c, ci }) => c.capacity > 0 && !closedSet.has(ci))
        .sort((a, b) => b.c.capacity - a.c.capacity)
        .slice(0, ATLAS.SURGE_TOP_CORRIDORS)
      sorted.forEach(({ c, ci }) => {
        const a = hubs[c.a], b = hubs[c.b]
        const [cwx, cwy] = corrCPRef.current[ci]
        ctx.beginPath()
        ctx.moveTo(tx(a.x), ty(a.y))
        ctx.quadraticCurveTo(tx(cwx), ty(cwy), tx(b.x), ty(b.y))
        ctx.strokeStyle = 'rgba(255,167,51,0.6)'
        ctx.lineWidth = ATLAS.SURGE_TOP_WIDTH * sx
        ctx.setLineDash([])
        ctx.stroke()
      })
    }
  }, [
    corridors, hubs, filterCountry, closedSet, showRoad, showAir, showSea, showRail, showHeat,
    isAr, selectedHub, favs, scenario, liveCorridors, drawStatic, hubDegree,
  ])

  // ── Animation loop ─────────────────────────────────────────────────────
  useEffect(() => {
    const motionQuery = window.matchMedia(ATLAS.REDUCED_MOTION_QUERY)
    let active = true
    let frameId = 0
    reducedMotionRef.current = motionQuery.matches

    const stop = () => {
      if (frameId) window.cancelAnimationFrame(frameId)
      frameId = 0
      rafRef.current = 0
    }
    const frame = () => {
      if (!active) return
      if (visibleRef.current && !motionQuery.matches) {
        tRef.current += ATLAS.FRAME_DT
        const speed = scenario === 'surge' ? ATLAS.SURGE_SPEED_MUL : 1
        const vehicles = vehRef.current ?? []
        for (const vehicle of vehicles) {
          let next = vehicle.t + vehicle.spd * speed * vehicle.dir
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
        if (followCam && trackedVehicle !== null) {
          const vehicle = vehicles.find((item) => item.id === trackedVehicle)
          const corridor = vehicle ? corridors[vehicle.corr] : undefined
          if (vehicle && corridor) {
            const a = hubs[corridor.a]
            const b = hubs[corridor.b]
            const [cx, cy] = corrCPRef.current[vehicle.corr]
            const t = vehicle.t
            const mt = 1 - t
            const wx = mt * mt * a.x + 2 * mt * t * cx + t * t * b.x
            const wy = mt * mt * a.y + 2 * mt * t * cy + t * t * b.y
            const vb = vbRef.current
            vbRef.current = {
              ...vb,
              x: Math.max(0, Math.min(ATLAS.WORLD_W - vb.w, vb.x + (wx - vb.w / 2 - vb.x) * ATLAS.FOLLOW_CAM_SMOOTH)),
              y: Math.max(0, Math.min(ATLAS.WORLD_H - vb.h, vb.y + (wy - vb.h / 2 - vb.y) * ATLAS.FOLLOW_CAM_SMOOTH)),
            }
          }
        }
        draw()
      }
      frameId = window.requestAnimationFrame(frame)
      rafRef.current = frameId
    }
    const start = () => {
      if (active && !frameId && !motionQuery.matches) {
        frameId = window.requestAnimationFrame(frame)
        rafRef.current = frameId
      }
    }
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
    motionQuery.addEventListener('change', onMotionChange)
    return () => {
      active = false
      stop()
      motionQuery.removeEventListener('change', onMotionChange)
    }
  }, [draw, followCam, trackedVehicle, scenario, corridors, hubs, reducedMotionRef, visibleRef])

  // Redraw changed layers/state while motion is reduced and the RAF loop is paused.
  useEffect(() => {
    if (reducedMotionRef.current) draw()
  }, [draw])

  return draw
}
