'use client'
import { useEffect, useRef } from 'react'
import { ATLAS } from '@/lib/atlas/constants'
import { useCanvasRender } from '@/lib/atlas/useCanvasRender'
import { useAtlasInteraction } from '@/lib/atlas/useAtlasInteraction'
import type { AtlasHub, AtlasCorridor, AtlasLiveRow, MEScenario, Country } from '@/lib/atlas/constants'

interface AtlasCanvasProps {
  hubs: AtlasHub[]
  corridors: AtlasCorridor[]
  liveCorridors: Map<string, AtlasLiveRow> | null
  selectedHub: number | null
  closedSet: Set<number>
  filterCountry: Country | 'all'
  showRoad: boolean
  showAir: boolean
  showSea: boolean
  showRail: boolean
  showHeat: boolean
  scenario: MEScenario
  isAr: boolean
  favs: number[]
  hubDegree: number[]
  followCam?: boolean
  trackedVehicle?: number | null
  onHubSelect?: (hi: number | null) => void
  onFocusHub?: (hi: number) => void
}

export function AtlasCanvas({
  hubs,
  corridors,
  liveCorridors,
  selectedHub,
  closedSet,
  filterCountry,
  showRoad,
  showAir,
  showSea,
  showRail,
  showHeat,
  scenario,
  isAr,
  favs,
  hubDegree,
  followCam,
  trackedVehicle,
  onHubSelect,
  onFocusHub,
}: AtlasCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const staticKeyRef = useRef('')
  const vbRef = useRef({ x: 0, y: 0, w: ATLAS.WORLD_W, h: ATLAS.WORLD_H })
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  const touchRef = useRef<{ mode: 'pan' | 'pinch' | null; sx: number; sy: number; ox: number; oy: number; dist: number; moved: boolean }>({ mode: null, sx: 0, sy: 0, ox: 0, oy: 0, dist: 0, moved: false })
  const hoverRef = useRef<number | null>(null)
  const pressRef = useRef<number | null>(null)
  const suppressClickRef = useRef(false)
  const visibleRef = useRef(true)
  const rafRef = useRef(0)
  const tRef = useRef(0)
  const vehRef = useRef<{ id: number; corr: number; t: number; spd: number; dir: 1 | -1; type: 'passenger' | 'parcel'; sx: number; sy: number }[] | null>(null)
  const reducedMotionRef = useRef(false)
  const drawNowRef = useRef<() => void>(() => {})

  const config = {
    hubs,
    corridors,
    liveCorridors,
    selectedHub,
    favs,
    scenario,
    filterCountry,
    showRoad,
    showAir,
    showSea,
    showRail,
    showHeat,
    lang: isAr ? 'ar' : 'en',
    isAr,
    closedSet,
    hubDegree,
    followCam,
    trackedVehicle,
  }

  const drawNow = useCanvasRender({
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
  })
  drawNowRef.current = drawNow

  const { handleWheel, handleMouseDown, handleMouseMove, handleMouseUp, handleTouchStart, handleTouchMove, handleTouchEnd, handleCanvasClick, handleCanvasKeyDown } = useAtlasInteraction({
    canvasRef,
    vbRef,
    dragRef,
    touchRef,
    hoverRef,
    pressRef,
    suppressClickRef,
    hubs,
    onHubSelect: (hi) => {
      onHubSelect?.(hi)
      if (hi !== null) onFocusHub?.(hi)
    },
    onReducedMotionDraw: () => {
      if (reducedMotionRef.current) drawNowRef.current()
    },
  })

  // ResizeObserver — resize canvas when container changes size; caps at MAX; invalidates static cache.
  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const dpr = window.devicePixelRatio || 1
      const rawW = Math.round(entry.contentRect.width * dpr)
      const rawH = Math.round(entry.contentRect.height * dpr)
      const newW = Math.min(rawW, ATLAS.MAX_CANVAS_W)
      const newH = Math.min(rawH, ATLAS.MAX_CANVAS_H)
      const canvas = canvasRef.current
      if (canvas && (canvas.width !== newW || canvas.height !== newH)) {
        canvas.width = newW
        canvas.height = newH
        staticKeyRef.current = ''
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // IntersectionObserver — pause RAF when off-screen
  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = !!entry?.isIntersecting
      if (entry?.isIntersecting && reducedMotionRef.current) drawNowRef.current()
    }, { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Initial canvas size
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = ATLAS.WORLD_W
    canvas.height = ATLAS.WORLD_H
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={ATLAS.WORLD_W}
      height={ATLAS.WORLD_H}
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
      aria-label={
        isAr
          ? `خريطة شبكة الشرق الأوسط — ${selectedHub !== null ? hubs[selectedHub]?.ar : 'لا مدينة محددة'} — ◀▶ للتنقل بين المدن، Enter للتحديد`
          : `Middle East mobility network map — ${selectedHub !== null ? hubs[selectedHub]?.en : 'no city selected'} — ◀▶ to browse cities, Enter to select`
      }
    />
  )
}
