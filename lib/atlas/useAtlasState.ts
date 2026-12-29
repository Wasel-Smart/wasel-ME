// useAtlasState — all React state for the atlas: search, filters, selection,
// favourites, scenario, deep links and localStorage persistence. Pure hook,
// no canvas or DOM dependencies.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ATLAS,
  type AtlasHub,
  type AtlasCorridor,
  type AtlasLiveRow,
  type AtlasViewState,
  type MEScenario,
  type Country,
} from '@/lib/atlas/constants'
import { COUNTRY_META, ME_SCENARIOS } from '@/middleEastModel'
import { liveKey } from '@/lib/atlas/geometry'

// ── Parse saved view from localStorage / deep link ────────────────────────
function parseSavedView(): Partial<AtlasViewState> {
  if (typeof window === 'undefined') return {}
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const saved = JSON.parse(window.localStorage.getItem(ATLAS.LOCALSTORAGE_KEY) ?? '{}')
    const hubValue = hash.get(ATLAS.DEEP_LINK_HUB_PARAM) ?? saved.hub
    const hub = hubValue === null || hubValue === undefined || hubValue === '' ? NaN : Number(hubValue)
    const c = (hash.get(ATLAS.DEEP_LINK_COUNTRY_PARAM) ?? saved.country) as Country | 'all' | undefined
    return {
      hub: Number.isInteger(hub) ? hub : saved.hub,
      country: c === 'all' || (typeof c === 'string') ? c : saved.country,
      scenario: typeof saved.scenario === 'string' ? saved.scenario : undefined,
      kinds: saved.kinds,
      favs: Array.isArray(saved.favs) ? saved.favs : undefined,
    }
  } catch {
    return {}
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────
export function useAtlasState({
  hubs,
  corridors,
  scenarios,
  scenarioProp,
  scenariosProp,
  liveCorridors,
  lang = 'en',
  onScenarioChange,
}: {
  hubs: AtlasHub[]
  corridors: AtlasCorridor[]
  scenarios: MEScenario[]
  scenarioProp?: MEScenario
  scenariosProp?: MEScenario[]
  liveCorridors?: Map<string, AtlasLiveRow>
  lang?: string
  onScenarioChange?: (scenario: MEScenario) => void
}) {
  const isAr = lang === 'ar'
  void scenariosProp

  // ── Derived data (memoised) ─────────────────────────────────────────────
  const topHubs = useMemo(() => {
    return hubs
      .map((h, hi) => ({
        hi,
        hub: h,
        deg: corridors.filter((c) => c.a === hi || c.b === hi).length,
      }))
      .sort((a, b) => b.deg - a.deg)
      .slice(0, ATLAS.SEARCH_MAX_TOP_HUBS)
  }, [hubs, corridors])

  const hubDegree = useMemo(() => {
    const deg: number[] = []
    corridors.forEach((c) => {
      deg[c.a] = (deg[c.a] ?? 0) + 1
      deg[c.b] = (deg[c.b] ?? 0) + 1
    })
    return deg
  }, [corridors])

  const hubsByDegree = useMemo(
    () => hubs.map((_, hi) => hi).sort((a, b) => (hubDegree[b] ?? 0) - (hubDegree[a] ?? 0)),
    [hubs, hubDegree],
  )

  // ── State ───────────────────────────────────────────────────────────────
  const [cityQuery, setCityQuery] = useState('')
  const [searchActive, setSearchActive] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)
  const [hubListActive, setHubListActive] = useState(0)
  const [canvasKbIdx, setCanvasKbIdx] = useState<number | null>(null)
  const [filterCountry, setFilterCountry] = useState<Country | 'all'>('all')
  const [selectedHub, setSelectedHub] = useState<number | null>(null)
  const [showRoad, setShowRoad] = useState(true)
  const [showAir, setShowAir] = useState(true)
  const [showSea, setShowSea] = useState(true)
  const [showRail, setShowRail] = useState(true)
  const [showHeat, setShowHeat] = useState(true)
  const [showAllCorridors, setShowAllCorridors] = useState(false)
  const [favs, setFavs] = useState<number[]>([])
  const [toast, setToast] = useState('')
  const [hasRestoredView, setHasRestoredView] = useState(false)

  // Scenario — controlled by parent when a `scenario` prop is passed.
  const [innerScenario, setInnerScenario] = useState<MEScenario>('normal')
  const scenario = scenarioProp ?? innerScenario

  // ── Search index ────────────────────────────────────────────────────────
  const searchIndex = useMemo(
    () => hubs.map((h) => ({ en: h.en.toLowerCase(), ar: h.ar })),
    [hubs],
  )

  const searchResults = useMemo(() => {
    const raw = cityQuery.trim()
    const q = raw.toLowerCase()
    if (!q) return []
    const starts: { hi: number; hub: AtlasHub }[] = []
    const contains: { hi: number; hub: AtlasHub }[] = []
    hubs.forEach((hub, hi) => {
      const idx = searchIndex[hi]
      if (idx.en.startsWith(q) || idx.ar.startsWith(raw)) starts.push({ hub, hi })
      else if (idx.en.includes(q) || idx.ar.includes(raw)) contains.push({ hub, hi })
    })
    return [...starts, ...contains].slice(0, ATLAS.SEARCH_MAX_RESULTS)
  }, [cityQuery, hubs, searchIndex])

  // ── Live corridor lookup ────────────────────────────────────────────────
  const liveRow = useCallback(
    (ci: number): AtlasLiveRow | null => {
      if (!liveCorridors) return null
      const c = corridors[ci]
      return liveCorridors.get(liveKey(hubs[c.a].en, hubs[c.b].en)) ?? null
    },
    [corridors, hubs, liveCorridors],
  )

  // ── Closed corridors for current scenario ──────────────────────────────
  const scenarioMeta = useMemo(() => ME_SCENARIOS[scenario], [scenario])
  const closedSet = useMemo(() => new Set<number>(scenarioMeta.closedCorridors), [scenarioMeta])

  // ── Surge flag ──────────────────────────────────────────────────────────
  const surgeRef = useRef(1)
  surgeRef.current = scenario === 'surge' ? 2.2 : 1

  // ── Actions ─────────────────────────────────────────────────────────────
  const chooseScenario = useCallback(
    (value: MEScenario) => {
      if (scenarioProp !== undefined) {
        onScenarioChange?.(value)
      } else {
        setInnerScenario(value)
      }
    },
    [scenarioProp, onScenarioChange, setInnerScenario],
  )

  const toggleFav = useCallback((hi: number) => {
    setFavs((f) => (f.includes(hi) ? f.filter((x) => x !== hi) : [...f, hi]))
  }, [])

  const copyLink = useCallback(async () => {
    try {
      const p = new URLSearchParams()
      if (selectedHub !== null) p.set(ATLAS.DEEP_LINK_HUB_PARAM, String(selectedHub))
      if (filterCountry !== 'all') p.set(ATLAS.DEEP_LINK_COUNTRY_PARAM, filterCountry)
      const qs = p.toString()
      const url = `${window.location.origin}${window.location.pathname}${qs ? '#' + qs : ''}`
      await navigator.clipboard.writeText(url)
      setToast(isAr ? 'تم نسخ الرابط' : 'Link copied')
    } catch {
      setToast(isAr ? 'انسخ الرابط من شريط العنوان' : 'Copy the link from the address bar')
    }
  }, [selectedHub, filterCountry, isAr])

  const focusHub = useCallback(
    (hi: number) => {
      setSelectedHub(hi)
      setCityQuery('')
      const hub = hubs[hi]
      const w = 420
      const h = 315
      // Return target view for caller to apply
      return {
        x: Math.max(0, Math.min(ATLAS.WORLD_W - w, hub.x - w / 2)),
        y: Math.max(0, Math.min(ATLAS.WORLD_H - h, hub.y - h / 2)),
        w,
        h,
      }
    },
    [hubs],
  )

  const randomHub = useCallback(() => {
    const hi = Math.floor(Math.random() * hubs.length)
    return { hi, ...focusHub(hi) }
  }, [hubs, focusHub])

  // ── Search keyboard ─────────────────────────────────────────────────────
  const handleSearchKey = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const results = cityQuery.trim() ? searchResults : topHubs.map(({ hi, hub }) => ({ hi, hub }))
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (results.length === 0) return
        e.preventDefault()
        if (cityQuery.trim()) {
          setSearchActive((a) =>
            e.key === 'ArrowDown' ? (a + 1) % results.length : (a - 1 + results.length) % results.length,
          )
        } else {
          setHubListActive((a) =>
            e.key === 'ArrowDown' ? (a + 1) % results.length : (a - 1 + results.length) % results.length,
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
    },
    [cityQuery, searchResults, topHubs, searchActive, hubListActive, focusHub],
  )

  // ── Canvas keyboard ─────────────────────────────────────────────────────
  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLCanvasElement>) => {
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
        if (canvasKbIdx !== null) {
          const target = hubsByDegree[canvasKbIdx]
          setSelectedHub(target)
          focusHub(target)
        }
      } else if (e.key === 'Escape') {
        setSelectedHub(null)
        setCanvasKbIdx(null)
      } else if (e.key === 'r' || e.key === 'R') {
        const target = randomHub()
        setSelectedHub(hubs[target.hi] ? target.hi : null)
      }
    },
    [hubsByDegree, canvasKbIdx, setSelectedHub, setCanvasKbIdx, focusHub, randomHub, hubs],
  )

  // ── Persistence + deep links ────────────────────────────────────────────
  useEffect(() => {
    if (!hasRestoredView) return
    const state: AtlasViewState = {
      hub: selectedHub,
      country: filterCountry,
      scenario,
      kinds: { road: showRoad, air: showAir, sea: showSea, rail: showRail, heat: showHeat },
      favs,
    }
    try {
      window.localStorage.setItem(ATLAS.LOCALSTORAGE_KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
    const p = new URLSearchParams()
    if (selectedHub !== null) p.set(ATLAS.DEEP_LINK_HUB_PARAM, String(selectedHub))
    if (filterCountry !== 'all') p.set(ATLAS.DEEP_LINK_COUNTRY_PARAM, filterCountry)
    const qs = p.toString()
    window.history.replaceState(null, '', qs ? `#${qs}` : window.location.pathname)
  }, [hasRestoredView, selectedHub, filterCountry, scenario, showRoad, showAir, showSea, showRail, showHeat, favs])

  // ── Restore saved view on mount ─────────────────────────────────────────
  useEffect(() => {
    const saved = parseSavedView()
    if (typeof saved.hub === 'number' && Number.isInteger(saved.hub) && hubs[saved.hub])
      setSelectedHub(saved.hub)
    if (saved.country === 'all' || (typeof saved.country === 'string' && Object.hasOwn(COUNTRY_META, saved.country))) {
      setFilterCountry(saved.country as Country | 'all')
    }
    if (saved.kinds) {
      setShowRoad(saved.kinds.road !== false)
      setShowAir(saved.kinds.air !== false)
      setShowSea(saved.kinds.sea !== false)
      setShowRail(saved.kinds.rail !== false)
      setShowHeat(saved.kinds.heat !== false)
    }
    if (Array.isArray(saved.favs)) setFavs(saved.favs.filter((hi: unknown) => typeof hi === 'number' && Number.isInteger(hi) && hi >= 0 && hi < hubs.length))
    if (scenarioProp === undefined && typeof saved.scenario === 'string' && Object.hasOwn(ME_SCENARIOS, saved.scenario)) setInnerScenario(saved.scenario as MEScenario)
    setHasRestoredView(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Toast auto-clear ────────────────────────────────────────────────────
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), ATLAS.TOAST_MS)
    return () => clearTimeout(id)
  }, [toast])

  // ── Derived selections ──────────────────────────────────────────────────
  const selHub = selectedHub !== null ? hubs[selectedHub] : null
  const selCorridors = useMemo(() => {
    if (selectedHub === null) return []
    return corridors
      .map((c, i) => ({ ...c, i }))
      .filter((c) => c.a === selectedHub || c.b === selectedHub)
  }, [corridors, selectedHub])

  return {
    // state
    isAr,
    cityQuery,
    setCityQuery,
    searchActive,
    searchFocused,
    setSearchFocused,
    searchResults,
    topHubs,
    hubListActive,
    setHubListActive,
    canvasKbIdx,
    setCanvasKbIdx,
    filterCountry,
    setFilterCountry,
    selectedHub,
    setSelectedHub,
    showRoad,
    setShowRoad,
    showAir,
    setShowAir,
    showSea,
    setShowSea,
    showRail,
    setShowRail,
    showHeat,
    setShowHeat,
    showAllCorridors,
    setShowAllCorridors,
    favs,
    setFavs,
    toast,
    setToast,
    scenario,
    chooseScenario,
    surge: surgeRef.current,
    // derived
    selHub,
    selCorridors,
    liveRow,
    closedSet,
    hubDegree,
    hubsByDegree,
    // actions
    toggleFav,
    copyLink,
    focusHub,
    randomHub,
    handleSearchKey,
    handleCanvasKeyDown,
  }
}
