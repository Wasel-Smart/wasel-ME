import { describe, expect, it } from 'vitest'
import {
  bezierPointAndTangent,
  computeScaleBar,
  placeHubLabels,
  projectAtlasPoint,
  type LabelCandidate,
} from '@/lib/atlas/renderHelpers'

const FULL_VB = { x: 0, y: 0, w: 1200, h: 900 }

describe('projectAtlasPoint', () => {
  it('maps world corners linearly in 2D mode', () => {
    const p = projectAtlasPoint(600, 450, 0, FULL_VB, 1200, 900, false)
    expect(p.x).toBeCloseTo(600)
    expect(p.y).toBeCloseTo(450)
    expect(p.scale).toBe(1)
  })

  it('elevates points upward when z > 0 in 3D mode', () => {
    const ground = projectAtlasPoint(600, 450, 0, FULL_VB, 1200, 900, true)
    const elevated = projectAtlasPoint(600, 450, 40, FULL_VB, 1200, 900, true)
    expect(elevated.x).toBeCloseTo(ground.x)
    expect(elevated.y).toBeLessThan(ground.y)
  })

  it('applies perspective foreshortening between north and south in 3D mode', () => {
    const north = projectAtlasPoint(600, 100, 0, FULL_VB, 1200, 900, true)
    const south = projectAtlasPoint(600, 800, 0, FULL_VB, 1200, 900, true)
    expect(south.scale).toBeGreaterThan(north.scale)
  })
})

describe('bezierPointAndTangent', () => {
  it('returns start and end points at t=0 and t=1', () => {
    const start = bezierPointAndTangent(10, 20, 50, 0, 100, 20, 0)
    const end = bezierPointAndTangent(10, 20, 50, 0, 100, 20, 1)
    expect(start.x).toBeCloseTo(10)
    expect(start.y).toBeCloseTo(20)
    expect(end.x).toBeCloseTo(100)
    expect(end.y).toBeCloseTo(20)
  })

  it('produces positive horizontal tangent for left-to-right curves', () => {
    const mid = bezierPointAndTangent(0, 0, 50, -30, 100, 0, 0.5)
    expect(mid.dx).toBeGreaterThan(0)
  })
})

describe('placeHubLabels', () => {
  const mockCtx = {
    font: '',
    measureText: (text: string) => ({ width: text.length * 7 }),
  } as unknown as CanvasRenderingContext2D

  it('keeps the higher-priority label when two hubs are 1px apart', () => {
    const candidates: LabelCandidate[] = [
      {
        hi: 0,
        text: 'Muharraq',
        hx: 795,
        hy: 470,
        r: 4,
        color: '#F472B6',
        fontSize: 10,
        priority: 40,
      },
      {
        hi: 1,
        text: 'Manama',
        hx: 794,
        hy: 471,
        r: 6,
        color: '#F472B6',
        fontSize: 12,
        priority: 200,
      },
    ]
    const placed = placeHubLabels(mockCtx, candidates, 'sans-serif', 10, 6, 4)
    expect(placed.some((l) => l.text === 'Manama')).toBe(true)
    // Either Muharraq found a non-overlapping side quadrant or was culled; no boxes overlap
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i],
          b = placed[j]
        const overlaps = !(
          a.px + a.pw + 4 < b.px ||
          a.px - 4 > b.px + b.pw ||
          a.py + a.ph + 4 < b.py ||
          a.py - 4 > b.py + b.ph
        )
        expect(overlaps).toBe(false)
      }
    }
  })

  it('always keeps forceShow labels', () => {
    const candidates: LabelCandidate[] = [
      {
        hi: 0,
        text: 'Amman',
        hx: 362,
        hy: 315,
        r: 7,
        color: '#16C7F2',
        fontSize: 12,
        priority: 1000,
        forceShow: true,
      },
      {
        hi: 1,
        text: 'Zarqa',
        hx: 363,
        hy: 315,
        r: 4,
        color: '#16C7F2',
        fontSize: 10,
        priority: 900,
        forceShow: true,
      },
    ]
    const placed = placeHubLabels(mockCtx, candidates, 'sans-serif', 10, 6, 4)
    expect(placed).toHaveLength(2)
  })
})

describe('computeScaleBar', () => {
  it('returns smaller km values as the user zooms in', () => {
    const full = computeScaleBar(1200, 1200, 1)
    const zoomed = computeScaleBar(300, 1200, 1)
    expect(zoomed.km).toBeLessThan(full.km)
    expect(full.px).toBeGreaterThan(20)
    expect(zoomed.px).toBeGreaterThan(20)
  })
})
