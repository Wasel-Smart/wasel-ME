// Atlas geometry — projection, bezier curves, cursor hit-testing.
// Pure functions with no React dependencies.

import { ATLAS, type AtlasCorridor, type AtlasHub } from './constants'

// ── Projection ────────────────────────────────────────────────────────────
// Approximate city lat/lng coordinates → schematic atlas world coordinates.
export function project(lng: number, lat: number): [number, number] {
  return [ATLAS.PROJECT_X(lng), ATLAS.PROJECT_Y(lat)]
}

// World → screen given current viewbox.
export function worldToScreen(
  wx: number,
  wy: number,
  vb: { x: number; y: number; w: number; h: number },
  canvasW: number,
  canvasH: number,
): [number, number] {
  const sx = canvasW / vb.w
  const sy = canvasH / vb.h
  return [(wx - vb.x) * sx, (wy - vb.y) * sy]
}

// Screen → world given current viewbox.
export function screenToWorld(
  cx: number,
  cy: number,
  vb: { x: number; y: number; w: number; h: number },
  canvasW: number,
  canvasH: number,
): [number, number] {
  const sx = canvasW / vb.w
  const sy = canvasH / vb.h
  return [cx / sx + vb.x, cy / sy + vb.y]
}

// ── Bezier ────────────────────────────────────────────────────────────────
// Quadratic bezier point at t ∈ [0,1].
export function bezierPoint(
  x1: number, y1: number,
  cx: number, cy: number,
  x2: number, y2: number,
  t: number,
): [number, number] {
  const m = 1 - t
  return [
    m * m * x1 + 2 * m * t * cx + t * t * x2,
    m * m * y1 + 2 * m * t * cy + t * t * y2,
  ]
}

// Control point for a bowed arc between two hubs.
export function controlPoint(
  x1: number, y1: number,
  x2: number, y2: number,
  bow: number,
): [number, number] {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = -(y2 - y1) / len
  const ny = (x2 - x1) / len
  return [mx + nx * len * bow, my + ny * len * bow]
}

// Control point for a corridor, choosing bow by kind.
export function corridorControlPoint(
  a: AtlasHub,
  b: AtlasHub,
  kind: string,
): [number, number] {
  return controlPoint(a.x, a.y, b.x, b.y, kind === 'air' ? ATLAS.BOW_AIR : ATLAS.BOW_DEFAULT)
}

// ── Hit testing ───────────────────────────────────────────────────────────
// Find the hub nearest to screen coords within hit radius.
export function hitHub(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  vb: { x: number; y: number; w: number; h: number },
  canvasW: number,
  canvasH: number,
  hubs: AtlasHub[],
): number | null {
  // Convert CSS-pixel pointer coordinates into backing-canvas pixels first;
  // screenToWorld then applies the viewbox transform exactly once.
  const [wx, wy] = screenToWorld(
    ((clientX - rect.left) / Math.max(1, rect.width)) * canvasW,
    ((clientY - rect.top) / Math.max(1, rect.height)) * canvasH,
    vb,
    canvasW,
    canvasH,
  )
  let best = -1
  let bestD = Infinity
  hubs.forEach((h, hi) => {
    const d = Math.hypot(h.x - wx, h.y - wy)
    const radius = Math.max(ATLAS.HUB_HIT_RADIUS_MIN, h.r + ATLAS.HUB_HIT_RADIUS_OFFSET)
    if (d < radius && d < bestD) {
      bestD = d
      best = hi
    }
  })
  return best >= 0 ? best : null
}

// ── Viewbox ───────────────────────────────────────────────────────────────
export function clampViewbox(
  vb: { x: number; y: number; w: number; h: number },
  nw: number,
  nh: number,
  ax: number,
  ay: number,
): { x: number; y: number; w: number; h: number } {
  const x = Math.max(0, Math.min(ATLAS.WORLD_W - nw, ax - ((ax - vb.x) / vb.w) * nw))
  const y = Math.max(0, Math.min(ATLAS.WORLD_H - nh, ay - ((ay - vb.y) / vb.h) * nh))
  return { x, y, w: nw, h: nh }
}

export function zoomViewbox(
  vb: { x: number; y: number; w: number; h: number },
  factor: number,
  anchorX?: number,
  anchorY?: number,
): { x: number; y: number; w: number; h: number } {
  const nw = Math.min(ATLAS.WORLD_W, Math.max(ATLAS.MIN_VIEW_W, vb.w * factor))
  const nh = Math.min(ATLAS.WORLD_H, Math.max(ATLAS.MIN_VIEW_H, vb.h * factor))
  const ax = anchorX !== undefined ? anchorX : vb.x + vb.w / 2
  const ay = anchorY !== undefined ? anchorY : vb.y + vb.h / 2
  return clampViewbox(vb, nw, nh, ax, ay)
}

export function resetViewbox(): { x: number; y: number; w: number; h: number } {
  return { ...ATLAS.DEFAULT_VIEW }
}

// ── Corridor color ────────────────────────────────────────────────────────
export function corridorColor(kind: string, closed: boolean): string {
  if (closed) return ATLAS.RED
  if (kind === 'air') return '#A78BFA'
  if (kind === 'sea') return '#60A5FA'
  if (kind === 'rail') return '#A3E635'
  return ATLAS.CYAN
}

// ── Live corridor color by load ───────────────────────────────────────────
export function liveCorridorColor(load: number): string {
  if (load >= 1) return '#FF6B6B'
  if (load >= 0.6) return '#FFD275'
  return '#4ADE80'
}

// ── Key helpers ───────────────────────────────────────────────────────────
export function liveKey(a: string, b: string): string {
  return [a.trim().toLowerCase(), b.trim().toLowerCase()].sort().join('|')
}
