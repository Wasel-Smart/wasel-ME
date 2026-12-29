// useAtlasInteraction — all pointer, touch, keyboard and wheel handling for
// the atlas canvas. Pure logic; no React rendering. Returns event handler
// callbacks plus zoom/focus helpers.

import { useCallback, useRef } from 'react'
import { ATLAS } from '@/lib/atlas/constants'
import { hitHub, screenToWorld, zoomViewbox, resetViewbox } from '@/lib/atlas/geometry'
import type { AtlasHub } from '@/lib/atlas/constants'

export function useAtlasInteraction({
  canvasRef,
  vbRef,
  dragRef,
  touchRef,
  hoverRef,
  pressRef,
  suppressClickRef,
  hubs,
  onHubSelect,
  onReducedMotionDraw,
}: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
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
  suppressClickRef: React.RefObject<boolean>
  hubs: AtlasHub[]
  onHubSelect: (hi: number | null) => void
  onReducedMotionDraw: () => void
}) {
  const keyboardIndexRef = useRef<number | null>(null)

  const zoomTo = useCallback((factor: number, anchorX?: number, anchorY?: number) => {
    const vb = vbRef.current
    const nvb = zoomViewbox(vb, factor, anchorX, anchorY)
    vbRef.current = nvb
    // invalidate static cache handled by caller via key change
  }, [])

  const focusHub = useCallback((hi: number) => {
    const hub = hubs[hi]
    if (!hub) return
    const w = 420
    const h = 315
    vbRef.current = {
      x: Math.max(0, Math.min(ATLAS.WORLD_W - w, hub.x - w / 2)),
      y: Math.max(0, Math.min(ATLAS.WORLD_H - h, hub.y - h / 2)),
      w,
      h,
    }
    onHubSelect(hi)
  }, [hubs, onHubSelect])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return
    e.preventDefault()
    const rect = canvas.getBoundingClientRect()
    const vb = vbRef.current
    const wx = ((e.clientX - rect.left) / rect.width) * vb.w + vb.x
    const wy = ((e.clientY - rect.top) / rect.height) * vb.h + vb.y
    zoomTo(e.deltaY > 0 ? 1.12 : 0.9, wx, wy)
    onReducedMotionDraw()
    // invalidate static cache via vb change
  }, [zoomTo, onReducedMotionDraw])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const vb = vbRef.current
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: vb.x, oy: vb.y, moved: false }
    pressRef.current = hoverRef.current
    if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing'
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current
    const drag = dragRef.current
    if (!canvas) return
    if (drag) {
      const vb = vbRef.current
      const scaleX = vb.w / canvas.clientWidth
      const scaleY = vb.h / canvas.clientHeight
      const dx = (e.clientX - drag.sx) * scaleX
      const dy = (e.clientY - drag.sy) * scaleY
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true
      vbRef.current = {
        ...vb,
        x: Math.max(0, Math.min(ATLAS.WORLD_W - vb.w, drag.ox - dx)),
        y: Math.max(0, Math.min(ATLAS.WORLD_H - vb.h, drag.oy - dy)),
      }
      onReducedMotionDraw()
      return
    }
    const hit = hitHub(e.clientX, e.clientY, canvas.getBoundingClientRect(), vbRef.current, canvas.clientWidth, canvas.clientHeight, hubs)
    hoverRef.current = hit
    onReducedMotionDraw()
    canvas.style.cursor = hit !== null ? 'pointer' : 'crosshair'
  }, [hubs, onReducedMotionDraw])

  const handleMouseUp = useCallback(() => {
    if (dragRef.current?.moved) suppressClickRef.current = true
    dragRef.current = null
    pressRef.current = null
    if (canvasRef.current)
      canvasRef.current.style.cursor = hoverRef.current !== null ? 'pointer' : 'crosshair'
  }, [])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const vb = vbRef.current
    if (e.touches.length === 1) {
      const t = e.touches[0]
      touchRef.current = {
        mode: 'pan', sx: t.clientX, sy: t.clientY, ox: vb.x, oy: vb.y, dist: 0, moved: false,
      }
    } else if (e.touches.length >= 2) {
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      touchRef.current = {
        mode: 'pinch',
        sx: (t1.clientX + t2.clientX) / 2,
        sy: (t1.clientY + t2.clientY) / 2,
        ox: vb.x, oy: vb.y,
        dist: Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || 1,
        moved: true,
      }
    }
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const st = touchRef.current
    const canvas = canvasRef.current
    if (!st.mode || !canvas) return
    const vb = vbRef.current
    if (st.mode === 'pan' && e.touches.length === 1) {
      const t = e.touches[0]
      const dxPx = t.clientX - st.sx
      const dyPx = t.clientY - st.sy
      if (Math.abs(dxPx) + Math.abs(dyPx) > 6) st.moved = true
      const scaleX = vb.w / canvas.clientWidth
      const scaleY = vb.h / canvas.clientHeight
      vbRef.current = {
        ...vb,
        x: Math.max(0, Math.min(ATLAS.WORLD_W - vb.w, st.ox - dxPx * scaleX)),
        y: Math.max(0, Math.min(ATLAS.WORLD_H - vb.h, st.oy - dyPx * scaleY)),
      }
      onReducedMotionDraw()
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
        onReducedMotionDraw()
      }
    }
  }, [zoomTo, onReducedMotionDraw])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const st = touchRef.current
    if (st.mode === 'pinch') suppressClickRef.current = true
    if (e.touches.length === 0) {
      if (st.mode === 'pan' && st.moved) suppressClickRef.current = true
      st.mode = null
    } else if (e.touches.length === 1 && st.mode === 'pinch') {
      const t = e.touches[0]
      st.mode = 'pan'
      st.sx = t.clientX
      st.sy = t.clientY
      st.ox = vbRef.current.x
      st.oy = vbRef.current.y
      st.moved = true
    }
  }, [])

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const hit = hitHub(e.clientX, e.clientY, canvas.getBoundingClientRect(), vbRef.current, canvas.clientWidth, canvas.clientHeight, hubs)
    onHubSelect(hit === null ? null : hit)
    onReducedMotionDraw()
  }, [hubs, onHubSelect, onReducedMotionDraw])

  const handleCanvasKeyDown = useCallback((e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (hubs.length === 0) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      const next = keyboardIndexRef.current === null ? 0 : (keyboardIndexRef.current + 1) % hubs.length
      keyboardIndexRef.current = next
      onHubSelect(next)
      onReducedMotionDraw()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = keyboardIndexRef.current === null ? hubs.length - 1 : (keyboardIndexRef.current - 1 + hubs.length) % hubs.length
      keyboardIndexRef.current = next
      onHubSelect(next)
      onReducedMotionDraw()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (keyboardIndexRef.current !== null) {
        focusHub(keyboardIndexRef.current)
        onReducedMotionDraw()
      }
    } else if (e.key === 'Escape') {
      keyboardIndexRef.current = null
      onHubSelect(null)
      onReducedMotionDraw()
    }
  }, [hubs.length, onHubSelect, onReducedMotionDraw, focusHub])

  return {
    zoomTo,
    focusHub,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleCanvasClick,
    handleCanvasKeyDown,
  }
}
