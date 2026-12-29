import { describe, expect, it } from 'vitest'
import { hitHub } from '@/lib/atlas/geometry'

describe('atlas hit testing', () => {
  it('maps CSS pointer coordinates through a zoomed and panned viewbox exactly once', () => {
    const rect = { left: 100, top: 50, width: 600, height: 450 } as DOMRect
    const hubs = [{ en: 'Amman', ar: 'عمّان', x: 362, y: 315, lat: 31.9539, lng: 35.9106, country: 'JO' as const, r: 7, kind: 'capital' }]
    const viewbox = { x: 200, y: 200, w: 400, h: 300 }
    const clientX = rect.left + ((362 - viewbox.x) / viewbox.w) * rect.width
    const clientY = rect.top + ((315 - viewbox.y) / viewbox.h) * rect.height

    expect(hitHub(clientX, clientY, rect, viewbox, 1200, 900, hubs)).toBe(0)
  })

  it('does not hit a hub for a pointer outside its hit radius', () => {
    const rect = { left: 0, top: 0, width: 600, height: 450 } as DOMRect
    const hubs = [{ en: 'Amman', ar: 'عمّان', x: 362, y: 315, lat: 31.9539, lng: 35.9106, country: 'JO' as const, r: 7, kind: 'capital' }]
    expect(hitHub(599, 1, rect, { x: 0, y: 0, w: 1200, h: 900 }, 1200, 900, hubs)).toBeNull()
  })
})
