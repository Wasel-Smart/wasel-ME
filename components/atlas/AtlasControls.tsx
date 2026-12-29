'use client'
import type { Country, MEScenario } from '@/lib/atlas/constants'

interface AtlasControlsProps {
  lang: string
  isAr: boolean
  scenario: MEScenario
  scenarios: MEScenario[]
  scenarioLabels: Record<MEScenario, { en: string; ar: string }>
  onScenarioChange: (value: MEScenario) => void
  closedCorridors: number[]
  corridors: { a: number; b: number }[]
  hubs: { en: string; ar: string; country: Country }[]
  filterCountry: Country | 'all'
  onFilterChange: (value: Country | 'all') => void
  countries: { code: Country; label: string }[]
  showRoad: boolean
  showAir: boolean
  showSea: boolean
  showRail: boolean
  showHeat: boolean
  onToggleLayer: (key: string) => void
  onResetView: () => void
  onZoom: (factor: number) => void
  onCopyLink: () => void
  onRandomHub: () => void
}

export function AtlasControls({
  lang,
  isAr,
  scenario,
  scenarios,
  scenarioLabels,
  onScenarioChange,
  closedCorridors,
  corridors,
  hubs,
  filterCountry,
  onFilterChange,
  countries,
  showRoad,
  showAir,
  showSea,
  showRail,
  showHeat,
  onToggleLayer,
  onResetView,
  onZoom,
  onCopyLink,
  onRandomHub,
}: AtlasControlsProps) {
  const btnCls = (active: boolean) =>
    [
      'inline-flex items-center gap-1 rounded-full border px-3 h-8 text-xs font-bold transition-all cursor-pointer active:scale-[0.97]',
      active
        ? 'border-[#16C7F2] bg-[#16C7F2]/10 text-[#16C7F2]'
        : 'border-[#1e3e5a] text-[#6a95b0] hover:border-[#16C7F2]/50 hover:bg-[#0a1a30]',
    ].join(' ')

  const layerItems = [
    ['road', isAr ? 'طرق' : 'Roads', showRoad],
    ['air', isAr ? 'جوي' : 'Air', showAir],
    ['sea', isAr ? 'بحري' : 'Sea', showSea],
    ['rail', isAr ? 'قطار' : 'Rail', showRail],
    ['heat', isAr ? 'حرارة' : 'Heat', showHeat],
  ] as const

  return (
    <>
      {/* Scenario + layer toggles */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1a3050] px-4 py-2.5">
        <select
          value={scenario}
          onChange={(e) => onScenarioChange(e.target.value as MEScenario)}
          className="rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-2.5 h-8 text-xs font-bold text-[#eaf6ff] cursor-pointer hover:border-[#16C7F2]/50 transition-colors"
        >
          {scenarios.map((k) => (
            <option key={k} value={k}>
              {scenarioLabels[k][isAr ? 'ar' : 'en']}
            </option>
          ))}
        </select>

        {scenario === 'border_closure' && closedCorridors.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {closedCorridors.map((ci) => {
              const c = corridors[ci]
              if (!c) return null
              const aName = isAr ? hubs[c.a]?.ar : hubs[c.a]?.en
              const bName = isAr ? hubs[c.b]?.ar : hubs[c.b]?.en
              if (!aName || !bName) return null
              return (
                <span
                  key={ci}
                  className="inline-flex items-center gap-0.5 rounded-full border border-red-800/50 bg-red-900/30 px-2 py-0.5 text-[0.65rem] font-bold text-red-400"
                >
                  {aName}-{bName} ✕
                </span>
              )
            })}
          </div>
        )}

        <select
          value={filterCountry}
          onChange={(e) => onFilterChange(e.target.value as Country | 'all')}
          className="rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-2.5 h-8 text-xs font-bold text-[#eaf6ff] cursor-pointer hover:border-[#16C7F2]/50 transition-colors"
        >
          <option value="all">{isAr ? 'كل الدول' : 'All countries'}</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>

        <div className="flex gap-1.5 flex-wrap">
          {layerItems.map(([k, label, active]) => (
            <button
              key={k}
              type="button"
              className={btnCls(active)}
              onClick={() => onToggleLayer(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex gap-1 ml-auto">
          {(
            [
              ['−', 0.7, isAr ? 'تصغير' : 'Zoom out'],
              ['⊡', 1, isAr ? 'إعادة ضبط الخريطة' : 'Reset map view'],
              ['+', 1 / 0.7, isAr ? 'تكبير' : 'Zoom in'],
            ] as [string, number, string][]
          ).map(([icon, factor, label]) => (
            <button
              key={icon}
              type="button"
              onClick={factor === 1 ? onResetView : () => onZoom(factor)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#1e3e5a] text-[#6a95b0] text-sm font-bold hover:text-[#16C7F2] hover:border-[#16C7F2]/50 active:scale-[0.95] transition-all cursor-pointer"
              aria-label={label}
              title={label}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
