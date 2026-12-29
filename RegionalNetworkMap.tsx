'use client'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from './components/wasel/NetworkHeader'
import { AIR_ROUTES, CORRIDOR_EDGES, MAP_VIEW, ROAD_CLOSURES, STATION_EDGES, type Edge } from './networkMapData'
import type { NetworkLive } from './NetworkPage'

const MINOR = new Set(['Jerash', 'Madaba', 'Karak'])

// All coordinates are pixels of the 1344x756 reference design.
type Tone = 'c' | 'g' | 'o' | 'p'
const COLOR: Record<Tone, string> = { c: '#22c8ff', g: '#55ee55', o: '#ffaa33', p: '#a45cff' }

// name, arabic, dot x, dot y, radius, label centre x, label centre y, tone, large label
type City = [string, string, number, number, number, number, number, Tone, boolean?]
const CITIES: City[] = [
  ['Istanbul','إسطنبول',377,265,8,379,284,'p',true], ['Izmir','إزمير',299,333,7,299,352,'g'],
  ['Ankara','أنقرة',502,289,8,505,308,'c'], ['Gaziantep','غازي عنتاب',625,351,7,630,333,'c'],
  ['Mersin','مرسين',546,354,7,544,371,'c'], ['Aleppo','حلب',625,367,7,627,385,'c'],
  ['Nicosia','نيقوسيا',514,393,9,503,412,'p'], ['Damascus','دمشق',578,428,8,592,412,'c'],
  ['Zarqa','الزرقاء',590,458,6,594,444,'g'], ['Tel Aviv','تل أبيب',558,461,7,514,464,'c'],
  ['Amman','عمّان',586,464,14,587,485,'g',true], ['Alexandria','الإسكندرية',400,475,9,401,496,'o'],
  ['Cairo','القاهرة',450,511,8,450,529,'p'], ['Suez','السويس',482,512,7,483,496,'c'],
  ['Aqaba','العقبة',560,518,8,560,536,'c'], ['Sharm','شرم الشيخ',539,555,7,539,572,'o'],
  ['Tabuk','تبوك',600,547,7,600,563,'g'], ['Luxor','الأقصر',486,598,8,487,617,'o'],
  ['Erbil','أربيل',801,365,6,802,347,'c'], ['Tabriz','تبريز',858,332,7,860,350,'c'],
  ['Mosul','الموصل',777,362,8,776,380,'c'], ['Tehran','طهران',973,381,15,974,405,'c',true],
  ['Mashhad','مشهد',1150,369,10,1151,388,'g'], ['Baghdad','بغداد',810,434,10,810,456,'c',true],
  ['Najaf','النجف',850,484,6,808,482,'c'], ['Isfahan','أصفهان',983,447,7,985,465,'g'],
  ['Basra','البصرة',894,498,9,926,491,'c'], ['Kuwait City','مدينة الكويت',908,525,7,866,536,'c'],
  ['Shiraz','شيراز',1009,511,7,1010,527,'c'], ['Hail','حائل',739,561,8,737,579,'p'],
  ['Yanbu','ينبع',642,645,7,643,629,'g'], ['Medina','المدينة المنورة',682,634,7,684,652,'g'],
  ['Mecca','مكة',684,669,7,687,686,'c'], ['Jeddah','جدة',676,704,13,671,725,'g',true],
  ['Riyadh','الرياض',870,627,13,869,650,'g',true], ['Dammam','الدمام',953,584,9,953,568,'g'],
  ['Manama','المنامة',966,588,8,936,604,'c'], ['Doha','الدوحة',990,612,9,991,631,'p'],
  ['Abu Dhabi','أبوظبي',1078,622,6,1056,599,'c'], ['Dubai','دبي',1088,618,8,1095,637,'g'],
  ['Bandar Abbas','بندر عباس',1122,565,7,1122,582,'c'], ['Muscat','مسقط',1169,649,9,1166,666,'o'],
  ['Irbid','إربد',570,444,6,535,436,'g'], ["Ma'an",'معان',578,504,6,615,505,'g'],
  ['Jerash','جرش',577,453,3,612,449,'g'], ['Madaba','مادبا',578,475,3,540,479,'g'],
  ['Karak','الكرك',579,490,3,615,490,'g'],
]

const POINT = new Map<string, readonly [number, number]>(CITIES.map((c) => [c[0], [c[2], c[3]]]))
// Quadratic curve between two hubs, with its midpoint for plane and stop markers.
const curve = ([from, to, bend]: Edge) => {
  const [ax, ay] = POINT.get(from)!
  const [bx, by] = POINT.get(to)!
  const length = Math.hypot(bx - ax, by - ay) || 1
  const qx = (ax + bx) / 2 - ((by - ay) / length) * bend
  const qy = (ay + by) / 2 + ((bx - ax) / length) * bend
  return {
    d: `M${ax} ${ay}Q${qx} ${qy} ${bx} ${by}`,
    x: ax / 4 + qx / 2 + bx / 4,
    y: ay / 4 + qy / 2 + by / 4,
    from,
    to,
  }
}
const ROADS = CORRIDOR_EDGES.map(curve)
const NETWORK = [...CORRIDOR_EDGES, ...STATION_EDGES].filter(([a, b]) => a !== 'Nicosia' && b !== 'Nicosia')

// Shortest path over the schematic links.
export function findRoute(origin: string, destination: string): Edge[] {
  const distances = new Map([[origin, 0]])
  const previous = new Map<string, { hub: string; edge: Edge }>()
  const pending = new Set([origin])
  while (pending.size) {
    let current = ''
    let best = Infinity
    for (const hub of pending) {
      const distance = distances.get(hub) ?? Infinity
      if (distance < best) { current = hub; best = distance }
    }
    if (!current || current === destination) break
    pending.delete(current)
    for (const edge of NETWORK) {
      const next = edge[0] === current ? edge[1] : edge[1] === current ? edge[0] : null
      if (!next) continue
      const [ax, ay] = POINT.get(current)!
      const [bx, by] = POINT.get(next)!
      const candidate = best + Math.hypot(bx - ax, by - ay)
      if (candidate < (distances.get(next) ?? Infinity)) {
        distances.set(next, candidate)
        previous.set(next, { hub: current, edge })
        pending.add(next)
      }
    }
  }
  const route: Edge[] = []
  for (let at = destination; at !== origin; ) {
    const step = previous.get(at)
    if (!step) return []
    route.unshift(step.edge)
    at = step.hub
  }
  return route
}
const cityName = (value: string) => {
  const q = value.trim().toLowerCase()
  return CITIES.find((c) => c[0].toLowerCase() === q || c[1] === q)?.[0]
}
const AIR = AIR_ROUTES.map(curve)
const CLOSURES = ROAD_CLOSURES.map(curve)
const GREEN = STATION_EDGES.map(curve)
const STOPS = ROADS.filter((_, i) => i % 5 === 0)
const AMMAN = CITIES.find((c) => c[0] === MAP_VIEW.focusHub)!
// Decorative night-light speckles scattered around each city.
const LIGHTS = CITIES.flatMap((c, i) =>
  Array.from({ length: 14 }, (_, j) => {
    const angle = i * 2.3 + j * 2.4
    const reach = 9 + ((i * 7 + j * 13) % 37)
    return [c[2] + Math.cos(angle) * reach, c[3] + Math.sin(angle) * reach * 0.6] as const
  }),
)

const card = 'absolute rounded-2xl border border-[#1d6f9e] bg-[#04162a]/90 text-white'

export default function RegionalNetworkMap({
  lang = 'en',
  live,
  liveError,
  onCorridorAction,
}: {
  lang?: string
  live?: NetworkLive | null
  liveError?: boolean
  onCorridorAction?: (kind: 'ride' | 'parcel', from: string, to: string) => void
}) {
  const ar = lang === 'ar'
  const tr = (en: string, a: string) => (ar ? a : en)
  const [query, setQuery] = useState('')
  const [zoom, setZoom] = useState(1)
  const [mode, setMode] = useState<'3d' | 'top' | 'follow'>(MAP_VIEW.camera === '3D' ? '3d' : 'top')
  const [selected, setSelected] = useState<City | null>(AMMAN)
  const [layers, setLayers] = useState({ ...MAP_VIEW.layers } as Record<keyof typeof MAP_VIEW.layers, boolean>)
  const [origin, setOrigin] = useState<string>(MAP_VIEW.focusHub)
  const [notFound, setNotFound] = useState(false)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const dragged = useRef(false)
  const [reduced, setReduced] = useState(false)
  useEffect(() => setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches), [])
  const zoomBy = (factor: number) => setZoom((z) => Math.min(4, Math.max(1, z * factor)))

  const focus = selected ?? AMMAN
  const scale = mode === 'follow' ? Math.max(zoom, 2) : zoom
  const cx = (scale > 1 ? focus[2] : 785.5) - pan.x
  const cy = (scale > 1 ? focus[3] : 482) - pan.y
  const view = `translate(785.5 482) scale(${scale}) translate(${-cx} ${-cy})`
  const selectedRoute = useMemo(
    () => (selected ? findRoute(origin, selected[0]) : []),
    [origin, selected],
  )
  const routeCurves = useMemo(() => selectedRoute.map(curve), [selectedRoute])

  const data = liveError ? null : (live ?? null)
  const { lanes, unmatched } = useMemo(() => {
    const found = new Map<string, { d: string; parcel: boolean; count: number }>()
    let unmatched = 0
    const add = (from: string, to: string, parcel: boolean) => {
      const a = cityName(from)
      const b = cityName(to)
      const route = a && b ? findRoute(a, b) : []
      if (!route.length) unmatched += 1
      for (const edge of route) {
        const key = `${edge[0]}${edge[1]}${parcel}`
        found.set(key, { d: curve(edge).d, parcel, count: (found.get(key)?.count ?? 0) + 1 })
      }
    }
    data?.trips.forEach((t) => add(t.origin, t.destination, false))
    data?.packages.forEach((p) => add(p.fromCity, p.toCity, true))
    return { lanes: [...found.values()], unmatched }
  }, [data])

  const choose = (city: City) => {
    setSelected(city)
    setPan({ x: 0, y: 0 })
  }
  const search = () => {
    const q = query.trim().toLowerCase()
    const hit = q && CITIES.find((c) => c[0].toLowerCase().includes(q) || c[1].includes(q))
    setNotFound(!hit)
    if (hit) {
      choose(hit)
      setZoom(MINOR.has(hit[0]) ? 3 : 2)
    }
  }
  const button = (label: ReactNode, onClick: () => void, active = false, name?: string) => (
    <button
      type="button"
      aria-label={name}
      aria-pressed={name ? undefined : active}
      onClick={onClick}
      className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${active ? 'border-[#22c8ff] bg-[#0b3a55] text-[#7fe0ff]' : 'border-[#23435f] bg-[#0a1d33] text-[#eaf6ff]'}`}
    >
      {label}
    </button>
  )
  const lines = (paths: { d: string }[], color: string, dashed = false) =>
    paths.map(({ d }, index) => (
      <g key={`${d}-${index}`} fill="none" stroke={color}>
        {!dashed && <path d={d} strokeWidth="7" opacity="0.18" />}
        <path
          d={d}
          strokeWidth="2"
          strokeDasharray={dashed ? '7 5' : undefined}
          className={dashed ? 'regional-route-dash' : undefined}
        />
        {!dashed && <path d={d} strokeWidth="2" strokeDasharray="2 22" className="regional-route-flow" />}
      </g>
    ))

  return (
    <div className="flex h-full w-full flex-col bg-[#061426]" dir="ltr">
      <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto border-b border-[#17324c] px-5 py-4 md:flex-wrap">
        <div className="relative me-auto min-w-48 flex-1 md:max-w-[42.8rem]">
        <span className="absolute top-3 left-4 text-[#cfe6f5]"><Icon name="search" /></span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
          aria-label={tr('Search city', 'ابحث عن مدينة')}
          placeholder={tr('Search city... (Enter)', 'ابحث عن مدينة… (Enter)')}
          className="h-11 w-full rounded-xl border border-[#23435f] bg-[#0a1d33] pr-4 pl-12 text-sm text-white"
        />
        </div>
        {notFound && <span role="status" className="text-xs text-[#ffd28a]">{tr('No matching city', 'لا توجد مدينة مطابقة')}</span>}
        <select aria-label={tr('Route origin', 'مدينة الانطلاق')} value={origin} onChange={(e) => setOrigin(e.target.value)} className="h-11 rounded-xl border border-[#23435f] bg-[#0a1d33] px-3 text-sm text-white">
          {CITIES.map((c) => <option key={c[0]} value={c[0]}>{tr('From: ', 'من: ')}{ar ? c[1] : c[0]}</option>)}
        </select>
        {button(<><Icon name="cube" />{tr('3D View', 'ثلاثي الأبعاد')}</>, () => { setMode('3d'); setZoom(1); setPan({ x: 0, y: 0 }) }, mode === '3d')}
        {button(<><Icon name="layers" />{tr('Top View', 'منظر علوي')}</>, () => { setMode('top'); setZoom(1); setPan({ x: 0, y: 0 }) }, mode === 'top')}
        {button(<><Icon name="target" />{tr('Follow Cam', 'تتبّع')}</>, () => setMode('follow'), mode === 'follow')}
        {button('−', () => { setMode('3d'); setZoom((z) => Math.max(1, z - 0.5)) }, false, tr('Zoom out', 'تصغير'))}
        {button('+', () => setZoom((z) => Math.min(4, z + 0.5)), false, tr('Zoom in', 'تكبير'))}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <svg
          viewBox="227 208 1117 548"
          className="absolute inset-0 h-full w-full cursor-grab"
          style={{ touchAction: 'none' }}
          role="group"
          aria-label={tr('Regional network map', 'خريطة الشبكة الإقليمية')}
          onWheel={(e) => zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15)}
          onPointerDown={(e) => {
            if (!pointers.current.size) dragged.current = false
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          }}
          onPointerMove={(e) => {
            const prev = pointers.current.get(e.pointerId)
            if (!prev) return
            const next = { x: e.clientX, y: e.clientY }
            const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
            const dx = next.x - prev.x
            const dy = next.y - prev.y
            if (other) {
              zoomBy(Math.hypot(next.x - other.x, next.y - other.y) / (Math.hypot(prev.x - other.x, prev.y - other.y) || 1))
              dragged.current = true
            } else {
              if (!dragged.current && Math.hypot(dx, dy) < 3) return
              dragged.current = true
              const unit = 1117 / (e.currentTarget.clientWidth * scale)
              setPan((p) => ({ x: p.x + dx * unit, y: p.y + dy * unit }))
            }
            pointers.current.set(e.pointerId, next)
          }}
          onPointerUp={(e) => pointers.current.delete(e.pointerId)}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
          onPointerLeave={(e) => pointers.current.delete(e.pointerId)}
          onClickCapture={(e) => dragged.current && e.stopPropagation()}
        >
          <g transform={view}>
            {/* Vector fallback shown if the terrain image is missing */}
            <rect x="227" y="208" width="1117" height="548" fill="#10233a" />
            <path fill="#04101f" d="M227 230L720 208L700 245Q560 250 420 262L330 290L290 320L320 370L400 350L520 365L590 385L570 440L540 470L470 465L390 470L300 455L227 470ZM920 208Q1000 260 960 340Q930 300 900 260ZM500 505L545 560L610 650L665 756L615 756L560 650L495 535ZM890 510L940 525L1000 560L1040 580L1110 590L1100 615L1040 640L990 590L930 560ZM1110 600L1344 660L1344 756L1100 756L1170 690Z" />
            <image href="/network-terrain.svg" x="227" y="208" width="1117" height="548" preserveAspectRatio="none" />
            {LIGHTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.4} fill="#ffc36b" opacity="0.45" />)}
            {layers.corridors && lines(ROADS, COLOR.c)}
            {layers.stations && lines(GREEN, COLOR.g, true)}
            {layers.airRoutes && lines(AIR, COLOR.p, true)}
            {layers.roadClosures && lines(CLOSURES, '#ff5fa8', true)}
            {lanes.map(({ d, parcel, count }) => (
              <path key={`${d}${parcel}`} d={d} fill="none" stroke={parcel ? '#ffaa33' : '#ffffff'} strokeWidth={Math.min(8, 2 + count)} strokeDasharray={parcel ? '2 8' : '10 6'} />
            ))}
            {routeCurves.map(({ d }, index) => (
              <path key={`focus-route-${index}`} d={d} fill="none" stroke="#c7ff1a" strokeWidth="5" strokeDasharray="1 13" strokeLinecap="round" className="regional-selected-route" />
            ))}
            {layers.corridors && STOPS.map(({ d, x, y }) => <circle key={d} cx={x} cy={y} r="4" fill="#22c8ff" stroke="#bff0ff" />)}
            {layers.airRoutes && AIR.map(({ d, x, y }, index) => (
              <g key={`${x}-${y}`}>
                <g transform={`translate(${x} ${y})`}>
                  <circle r="9" fill={COLOR.p} />
                  <text textAnchor="middle" y="4.5" fontSize="13" fill="#fff">✈</text>
                </g>
                {!reduced && <g className="regional-aircraft">
                  <animateMotion path={d} dur="16s" begin={`${index * -1.4}s`} repeatCount="indefinite" />
                  <circle r="5" fill="#f2c7ff" stroke="#fff" strokeWidth="1.5" />
                </g>}
              </g>
            ))}
            {CITIES.map((c) => {
              const [en, arabic, x, y, r, lx, ly, tone, big] = c
              const label = ar ? arabic : en
              const size = big ? 14 : 12
              const width = label.length * size * 0.6 + 14
              if (MINOR.has(en) && scale < 2.5 && selected?.[0] !== en) return null
              return (
                <g key={en} transform={`translate(${x} ${y}) scale(${1 / Math.sqrt(scale)}) translate(${-x} ${-y})`} role="button" tabIndex={0} aria-label={label} className="cursor-pointer" onClick={() => choose(c)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(c) } }}>
                  <circle cx={x} cy={y} r={r + 5} fill={COLOR[tone]} opacity="0.22" />
                  <circle cx={x} cy={y} r={r} fill="#06223a" stroke={COLOR[tone]} strokeWidth="2.5" />
                  <circle cx={x} cy={y} r={r / 2.5} fill="#e8fbff" />
                  <rect x={lx - width / 2} y={ly - size / 2 - 5} width={width} height={size + 10} rx="5" fill="#06172b" fillOpacity="0.92" stroke={selected?.[0] === en ? '#c7ff1a' : '#1e4466'} />
                  <text x={lx} y={ly + size * 0.36} textAnchor="middle" fontSize={size} fontWeight="700" fill="#fff">{label}</text>
                </g>
              )
            })}
          </g>
        </svg>

        <div className={`${card} top-1 left-4 flex items-center gap-3 px-3 py-2`} dir={ar ? 'rtl' : 'ltr'}>
          <strong className="flex items-center gap-2 text-sm text-[#5fd8ff]"><Icon name="chart" />{tr('REGIONAL NETWORK', 'الشبكة الإقليمية')}</strong>
          <span className="text-xs">{tr('Schematic · Not for navigation', 'مخطط توضيحي · ليس للملاحة')}</span>
        </div>
        <div className="absolute top-2 right-5 grid size-12 place-items-center rounded-full border border-[#2a5a7c] bg-[#04162a] text-center text-xs leading-3 font-bold text-white">N<br /><span className="text-[#22c8ff]">▲</span></div>

        <div className={`${card} bottom-4 left-4 flex flex-wrap gap-4 px-3 py-2 text-[12px]`}>
          {([['stations', '●', '#55ee55', tr('Stations', 'المحطات')], ['corridors', '━', '#22c8ff', tr('Corridors', 'الممرات')], ['airRoutes', '✈', '#a45cff', tr('Air Routes', 'خطوط جوية')]] as const).map(([key, glyph, color, label]) => (
            <button key={key} type="button" aria-pressed={layers[key]} onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))} className={`cursor-pointer ${layers[key] ? '' : 'opacity-40'}`}>
              <b style={{ color }}>{glyph}</b> {label}
            </button>
          ))}
        </div>

        <div className={`${card} right-4 bottom-20 px-4 py-2 text-xs md:bottom-4`} dir={ar ? 'rtl' : 'ltr'} role="status">
          <strong className="block" style={{ color: data ? '#44ec5a' : '#ffaa33' }}>
            {data ? tr('Live data connected', 'البيانات المباشرة متصلة') : liveError ? tr('Live data unavailable', 'البيانات المباشرة غير متاحة') : tr('Connecting…', 'جارٍ الاتصال…')}
          </strong>
          {data && <span>{tr('Trips', 'رحلات')} {data.activeTrips} · {tr('Seats', 'مقاعد')} {data.seatsOpen} · {tr('Parcels', 'طرود')} {data.openPackages} · {tr('Drivers', 'سائقون')} {data.driversOnline}</span>}
          {data && <span className="block text-[#9ab8cc]">{tr('White: trips · Orange: parcels', 'الأبيض: الرحلات · البرتقالي: الطرود')}</span>}
          {unmatched > 0 && <span className="block text-[#ffd28a]">{tr('Not drawn on map', 'غير مرسومة على الخريطة')}: {unmatched}</span>}
        </div>

        {selected && selected[0] !== origin && (
          <div className={`${card} top-14 left-1/2 flex w-max max-w-[95%] -translate-x-1/2 flex-wrap items-center gap-3 p-2.5 text-xs font-bold md:top-auto md:bottom-20`}>
            <span className="px-1 text-[#a9c3d7]">
              <strong className="block text-white" dir={ar ? 'rtl' : 'ltr'}>{[origin, selected[0]].map((n) => CITIES.find((c) => c[0] === n)![ar ? 1 : 0]).join(ar ? ' ← ' : ' → ')}</strong>
              <small>{selectedRoute.length ? `${selectedRoute.length} ${tr('schematic legs', 'مقاطع تخطيطية')}` : tr('No modeled route', 'لا يوجد مسار')}</small>
            </span>
            {onCorridorAction && selectedRoute.length > 0 && <>
              <button type="button" className="cursor-pointer rounded-lg bg-[#0b3a55] px-3 py-2 text-[#5fd8ff]" onClick={() => onCorridorAction('ride', origin, selected[0])}>{tr('Book ride', 'احجز رحلة')} →</button>
              <button type="button" className="cursor-pointer rounded-lg bg-[#253311] px-3 py-2 text-[#c7ff1a]" onClick={() => onCorridorAction('parcel', origin, selected[0])}>{tr('Send parcel', 'أرسل طردًا')}</button>
            </>}
            <button type="button" className="cursor-pointer px-1" aria-label={tr('Close', 'إغلاق')} onClick={() => setSelected(null)}>✕</button>
          </div>
        )}
      </div>
    </div>
  )
}
