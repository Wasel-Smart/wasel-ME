/**
 * Pure canvas rendering and geometry helpers for MiddleEastAtlas:
 * - 2D/3D perspective projection
 * - Bezier tangents & multi-mode bow offsets
 * - Vector vehicle icons oriented along travel direction
 * - 3D extruded hub towers
 * - Collision-free hub label placement
 * - Dynamic cartographic scale bar
 */

export interface ViewBox {
  x: number
  y: number
  w: number
  h: number
}

export interface ProjectedPoint {
  x: number
  y: number
  scale: number
}

export interface Rect {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** Project world coordinates (with optional altitude z) to canvas pixels in 2D or tilted 3D. */
export function projectAtlasPoint(
  wx: number,
  wy: number,
  wz: number,
  vb: ViewBox,
  canvasW: number,
  canvasH: number,
  is3D: boolean,
): ProjectedPoint {
  const sx = canvasW / vb.w
  const sy = canvasH / vb.h
  const x2d = (wx - vb.x) * sx
  const y2d = (wy - vb.y) * sy
  if (!is3D) {
    return { x: x2d, y: y2d, scale: 1 }
  }
  const pivotY = canvasH * 0.54
  const nx = (x2d - canvasW / 2) / canvasW
  const ny = (y2d - pivotY) / canvasH
  const persp = Math.max(0.62, Math.min(1.55, 1 / (1 - ny * 0.42)))
  const tiltY = 0.64
  const unitScale = canvasW / 1200
  return {
    x: canvasW / 2 + nx * canvasW * persp,
    y: pivotY + ny * canvasH * tiltY * persp - wz * persp * unitScale,
    scale: persp,
  }
}

/** Evaluate quadratic Bezier position and tangent direction at parameter t in [0, 1]. */
export function bezierPointAndTangent(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  t: number,
): { x: number; y: number; dx: number; dy: number } {
  const m = 1 - t
  return {
    x: m * m * x1 + 2 * m * t * cx + t * t * x2,
    y: m * m * y1 + 2 * m * t * cy + t * t * y2,
    dx: 2 * m * (cx - x1) + 2 * t * (x2 - cx),
    dy: 2 * m * (cy - y1) + 2 * t * (y2 - cy),
  }
}

/** Draw a crisp vector vehicle glyph rotated to match its travel heading. */
export function drawVehicleIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'road' | 'air' | 'sea' | 'rail',
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = color

  if (kind === 'air') {
    const s = size * 1.35
    ctx.beginPath()
    ctx.moveTo(s * 1.15, 0)
    ctx.lineTo(s * 0.15, -s * 0.28)
    ctx.lineTo(-s * 0.25, -s * 1.05)
    ctx.lineTo(-s * 0.52, -s * 1.05)
    ctx.lineTo(-s * 0.28, -s * 0.25)
    ctx.lineTo(-s * 0.88, -s * 0.22)
    ctx.lineTo(-s * 1.05, -s * 0.52)
    ctx.lineTo(-s * 1.2, -s * 0.52)
    ctx.lineTo(-s * 1.02, 0)
    ctx.lineTo(-s * 1.2, s * 0.52)
    ctx.lineTo(-s * 1.05, s * 0.52)
    ctx.lineTo(-s * 0.88, s * 0.22)
    ctx.lineTo(-s * 0.28, s * 0.25)
    ctx.lineTo(-s * 0.52, s * 1.05)
    ctx.lineTo(-s * 0.25, s * 1.05)
    ctx.lineTo(s * 0.15, s * 0.28)
    ctx.closePath()
    ctx.fill()
  } else if (kind === 'sea') {
    const s = size * 1.2
    ctx.beginPath()
    ctx.moveTo(s * 1.1, 0)
    ctx.lineTo(s * 0.35, -s * 0.48)
    ctx.lineTo(-s * 0.95, -s * 0.42)
    ctx.lineTo(-s * 0.95, s * 0.42)
    ctx.lineTo(s * 0.35, s * 0.48)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#020D1C'
    ctx.fillRect(-s * 0.55, -s * 0.18, s * 0.55, s * 0.36)
  } else if (kind === 'rail') {
    const w = size * 2.1
    const h = size * 0.95
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.45)
    ctx.fill()
    ctx.fillStyle = '#020D1C'
    ctx.fillRect(-w * 0.18, -h * 0.25, w * 0.36, h * 0.5)
  } else {
    // Road: sleek directional capsule
    const w = size * 1.65
    const h = size * 0.95
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.5)
    ctx.fill()
  }

  ctx.restore()
}

/** Draw an extruded 3D hexagonal/octagonal prism tower for a hub in 3D mode. */
export function drawHub3DTower(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  tx: number,
  ty: number,
  radius: number,
  color: string,
  selected: boolean,
): void {
  // Base shadow
  ctx.fillStyle = color + '22'
  ctx.beginPath()
  ctx.ellipse(bx, by, radius * 1.45, radius * 0.85, 0, 0, Math.PI * 2)
  ctx.fill()

  // Shaded side walls (left dark, right mid-tone)
  ctx.fillStyle = color + '38'
  ctx.beginPath()
  ctx.moveTo(bx - radius, by)
  ctx.lineTo(tx - radius * 0.9, ty)
  ctx.lineTo(tx, ty + radius * 0.5)
  ctx.lineTo(bx, by + radius * 0.5)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = color + '60'
  ctx.beginPath()
  ctx.moveTo(bx, by + radius * 0.5)
  ctx.lineTo(tx, ty + radius * 0.5)
  ctx.lineTo(tx + radius * 0.9, ty)
  ctx.lineTo(bx + radius, by)
  ctx.closePath()
  ctx.fill()

  // Glowing front spine
  ctx.strokeStyle = selected ? '#FFFFFFCC' : color + 'B0'
  ctx.lineWidth = selected ? 1.8 : 1.1
  ctx.beginPath()
  ctx.moveTo(bx, by + radius * 0.5)
  ctx.lineTo(tx, ty + radius * 0.5)
  ctx.stroke()

  // Top cap
  ctx.fillStyle = color + 'B5'
  ctx.strokeStyle = selected ? '#FFFFFF' : color
  ctx.lineWidth = selected ? 1.8 : 1.2
  ctx.beginPath()
  ctx.ellipse(tx, ty, radius * 0.92, radius * 0.54, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Bright beacon center on top cap
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(tx, ty, Math.max(1.5, radius * 0.28), 0, Math.PI * 2)
  ctx.fill()
}

export interface LabelCandidate {
  hi: number
  text: string
  hx: number
  hy: number
  r: number
  color: string
  fontSize: number
  priority: number
  forceShow?: boolean
}

export interface PlacedLabel extends LabelCandidate {
  px: number
  py: number
  pw: number
  ph: number
  tx: number
  ty: number
  align: CanvasTextAlign
}

function rectsOverlap(a: Rect, b: Rect, pad: number): boolean {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  )
}

/**
 * Place hub labels greedily by priority, trying 4 positions (below, above, right, left)
 * to avoid collisions and culling lower-priority overlapping labels at low zoom.
 */
export function placeHubLabels(
  ctx: CanvasRenderingContext2D,
  candidates: LabelCandidate[],
  fontFamily: string,
  padX: number,
  padY: number,
  collisionPad: number,
): PlacedLabel[] {
  const sorted = [...candidates].sort((a, b) => b.priority - a.priority)
  const occupied: Rect[] = []
  const placed: PlacedLabel[] = []

  for (const c of sorted) {
    ctx.font = `600 ${c.fontSize}px ${fontFamily}`
    const tw = ctx.measureText(c.text).width
    const pw = tw + padX
    const ph = c.fontSize + padY

    const offsets: { px: number; py: number; tx: number; ty: number; align: CanvasTextAlign }[] = [
      // Below
      {
        px: c.hx - pw / 2,
        py: c.hy + c.r + 5,
        tx: c.hx,
        ty: c.hy + c.r + 5 + ph * 0.72,
        align: 'center',
      },
      // Above
      {
        px: c.hx - pw / 2,
        py: c.hy - c.r - 5 - ph,
        tx: c.hx,
        ty: c.hy - c.r - 5 - ph * 0.28,
        align: 'center',
      },
      // Right
      {
        px: c.hx + c.r + 6,
        py: c.hy - ph / 2,
        tx: c.hx + c.r + 6 + padX / 2,
        ty: c.hy + c.fontSize * 0.34,
        align: 'left',
      },
      // Left
      {
        px: c.hx - c.r - 6 - pw,
        py: c.hy - ph / 2,
        tx: c.hx - c.r - 6 - padX / 2,
        ty: c.hy + c.fontSize * 0.34,
        align: 'right',
      },
    ]

    let chosen: (typeof offsets)[number] | null = null
    for (const opt of offsets) {
      const box: Rect = { x1: opt.px, y1: opt.py, x2: opt.px + pw, y2: opt.py + ph }
      if (!occupied.some((r) => rectsOverlap(r, box, collisionPad))) {
        chosen = opt
        occupied.push(box)
        break
      }
    }

    if (!chosen && c.forceShow) {
      chosen = offsets[0]
      occupied.push({
        x1: chosen.px,
        y1: chosen.py,
        x2: chosen.px + pw,
        y2: chosen.py + ph,
      })
    }

    if (chosen) {
      placed.push({ ...c, ...chosen, pw, ph })
    }
  }

  return placed
}

/**
 * Compute an approximate round km scale bar for the current viewBox.
 * Uses a mid-region longitude conversion; the schematic linear projection is not geodesically exact.
 */
export function computeScaleBar(
  vbWidth: number,
  canvasW: number,
  uiScale: number,
): { km: number; px: number } {
  const kmPerWorldPx = (38 * 98.2) / 1120
  const worldPxPerScreenPx = vbWidth / Math.max(1, canvasW)
  const kmPerScreenPx = kmPerWorldPx * worldPxPerScreenPx
  const targetPx = 88 * uiScale
  const steps = [25, 50, 100, 200, 250, 500, 1000]
  let bestKm = 250
  let bestDiff = Infinity
  for (const km of steps) {
    const px = km / kmPerScreenPx
    const diff = Math.abs(px - targetPx)
    if (diff < bestDiff) {
      bestDiff = diff
      bestKm = km
    }
  }
  return { km: bestKm, px: bestKm / kmPerScreenPx }
}
