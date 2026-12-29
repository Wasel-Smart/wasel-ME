'use client'
import type { AtlasHub } from '@/lib/atlas/constants'

interface AtlasSearchProps {
  lang: string
  isAr: boolean
  cityQuery: string
  setCityQuery: (v: string) => void
  searchFocused: boolean
  setSearchFocused: (v: boolean) => void
  searchActive: number
  setSearchActive: (v: number) => void
  searchResults: { hi: number; hub: AtlasHub }[]
  topHubs: { hi: number; hub: AtlasHub }[]
  hubListActive: number
  setHubListActive: (v: number) => void
  countries: Record<string, { en: string; ar: string }>
  onFocusHub: (hi: number) => void
  onSearchKey: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

export function AtlasSearch({
  lang,
  isAr,
  cityQuery,
  setCityQuery,
  searchFocused,
  setSearchFocused,
  searchActive,
  setSearchActive,
  searchResults,
  topHubs,
  hubListActive,
  setHubListActive,
  countries,
  onFocusHub,
  onSearchKey,
}: AtlasSearchProps) {
  const results = cityQuery.trim() ? searchResults : topHubs.map(({ hi, hub }) => ({ hi, hub }))

  return (
    <div className="relative border-b border-[#1a3050] px-4 py-2.5">
      <input
        type="text"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={searchFocused && (cityQuery.trim() ? searchResults.length > 0 : true)}
        aria-controls="atlas-search-list"
        aria-autocomplete="list"
        aria-activedescendant={
          searchFocused
            ? cityQuery.trim()
              ? searchResults[searchActive]
                ? `atlas-opt-${searchResults[searchActive].hi}`
                : undefined
              : topHubs[hubListActive]
                ? `atlas-opt-${topHubs[hubListActive].hi}`
                : undefined
            : undefined
        }
        value={cityQuery}
        onChange={(e) => setCityQuery(e.target.value)}
        onKeyDown={onSearchKey}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
        placeholder={isAr ? 'ابحث عن مدينة…' : 'Search city… (↕ · Enter)'}
        aria-label={isAr ? 'بحث عن مدينة' : 'City search'}
        className="w-full rounded-lg border border-[#1e3e5a] bg-[#030e1c] px-3 h-8 text-xs font-semibold text-[#eaf6ff] placeholder:text-[#4a7090] outline-none focus:border-[#16C7F2]/60 transition-colors"
      />
      {searchFocused && (cityQuery.trim() ? searchResults.length > 0 : true) && (
        <ul
          id="atlas-search-list"
          role="listbox"
          aria-label={isAr ? 'نتائج البحث' : 'City results'}
          className="absolute z-10 left-4 right-4 mt-1 rounded-xl border border-[#1a3050] bg-[#030e1c] overflow-hidden shadow-lg"
        >
          {results.map(({ hub, hi }, i) => {
            const activeIdx = cityQuery.trim() ? searchActive : hubListActive
            return (
              <li key={hi} role="option" aria-selected={i === activeIdx} id={`atlas-opt-${hi}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onFocusHub(hi)
                  }}
                  onMouseEnter={() =>
                    cityQuery.trim() ? setSearchActive(i) : setHubListActive(i)
                  }
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer ${
                    i === activeIdx ? 'bg-[#0a1a30]' : 'hover:bg-[#0a1a30]'
                  }`}
                >
                  <span className="font-semibold text-[#eaf6ff]">{isAr ? hub.ar : hub.en}</span>
                  <span className="text-[#6a95b0]">
                    {countries[hub.country]?.[isAr ? 'ar' : 'en']}
                  </span>
                </button>
              </li>
            )
          })}
          {!cityQuery.trim() && (
            <li className="px-3 py-1.5 text-[0.65rem] text-[#4a7090] border-t border-[#1a3050]">
              {isAr
                ? 'أكثر المدن ارتباطاً — اضغط ↕ للتنقل، Enter للاختيار'
                : 'Most-connected cities — ↕ navigate, Enter to select'}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
