'use client'

const PATHS = {
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4',
  down: 'M6 9l6 6 6-6',
  user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-5 4-7 8-7s8 2 8 7',
  cube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  layers: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  target: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v5M12 17v5M2 12h5M17 12h5',
  chart: 'M4 21V11h3v10M10.5 21V4h3v17M17 21v-7h3v7',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  bus: 'M5 4h14v13H5zM5 11h14M8 17v3M16 17v3',
  box: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  car: 'M4 17v-5l2-6h12l2 6v5zM4 12h16M7 17v2M17 17v2',
  users: 'M9 5a3 3 0 100 6 3 3 0 000-6zM3 20c0-7 12-7 12 0M16 6a3 3 0 010 6M18 14c3 1 3 4 3 6',
} as const

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function NetworkHeader({
  lang,
  name,
  unread,
  onHome,
  onLang,
  onAlerts,
  onProfile,
}: {
  lang: 'en' | 'ar'
  name: string
  unread: number
  onHome: () => void
  onLang: () => void
  onAlerts: () => void
  onProfile: () => void
}) {
  const ar = lang === 'ar'
  const pin = 'M0 22C-6 14-13 8-13 0a13 13 0 0126 0c0 8-7 14-13 22z'
  return (
    <header className="sticky top-0 z-100 flex h-[4.8rem] items-center gap-4 border-b border-[#16324b] bg-[#05162a] pe-5">
      <button type="button" onClick={onHome} aria-label="Wasel" className="flex shrink-0 cursor-pointer items-center justify-center gap-2 px-3 md:w-[16.8rem] md:border-e md:border-[#1d6f9e]">
        <svg aria-hidden="true" viewBox="0 0 76 44" width="76" height="44">
          {[['#1e9bff', 15], ['#3fd34a', 61], ['#ff9a1f', 38]].map(([color, x]) => (
            <g key={x} transform={`translate(${x} 17)`}>
              <path d={pin} fill={String(color)} />
              <circle r="5" fill="#05162a" />
            </g>
          ))}
        </svg>
        <span className="font-grotesk text-3xl font-bold text-white">{ar ? 'واصل' : 'wasel'}</span>
      </button>
      <p className="me-auto hidden text-sm text-[#d5e6f3] lg:block">
        {ar ? 'تواصل • شارك • تحرّك' : 'Connect • Share • Move'}
      </p>
      <div className="ms-auto flex items-center gap-3 lg:ms-0">
        <button type="button" onClick={onLang} className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#23435f] bg-[#0a1d33] px-4 text-sm">
          <Icon name="globe" />
          {ar ? 'English' : 'العربية'}
          <Icon name="down" size={14} />
        </button>
        <button type="button" onClick={onAlerts} aria-label={ar ? 'التنبيهات' : 'Alerts'} className="relative grid size-11 cursor-pointer place-items-center rounded-full bg-[#0a1d33]">
          <Icon name="bell" size={22} />
          {unread > 0 && <span className="absolute end-2 top-2 size-2.5 rounded-full bg-[#FF646A]" />}
        </button>
        <button type="button" onClick={onProfile} className="flex h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
          <span className="relative grid size-9 place-items-center rounded-full bg-[#0b3a55] text-[#22c8ff]">
            <Icon name="user" />
            <span className="absolute end-0 bottom-0 size-2.5 rounded-full bg-[#44ec5a]" />
          </span>
          <span className="hidden sm:inline">{name}</span>
          <Icon name="down" size={14} />
        </button>
      </div>
    </header>
  )
}
