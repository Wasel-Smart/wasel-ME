import { useEffect, useRef, useState } from 'react'
import RegionalNetworkMap from './RegionalNetworkMap'

export interface NetworkLive {
  trips: {
    origin: string
    destination: string
    departureAt: string
    seats: number
    bookedSeats: number
    fare: number
  }[]
  driversOnline: number
  driverCities: string[]
  packages: { fromCity: string; toCity: string; weightKg: number }[]
  openPackages: number
  activeTrips: number
  seatsOpen: number
}

export type CorridorActionKind = 'ride' | 'parcel'
export type CorridorAction = (kind: CorridorActionKind, from: string, to: string) => void

export function NetworkIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M6.4 7.5 11 11m2.2-.4 4-5m-3.7 8.2 4 3.7M10.4 14l-5 4" />
      <circle cx="12" cy="12" r="2.6" />
      <circle cx="5" cy="6" r="2" />
      <circle cx="18.5" cy="4" r="2" />
      <circle cx="19" cy="19" r="2" />
      <circle cx="4" cy="19" r="2" />
    </svg>
  )
}

export default function NetworkPage({
  lang,
  live,
  liveError,
  onCorridorAction,
}: {
  lang: 'en' | 'ar'
  live?: NetworkLive | null
  liveError?: boolean
  onCorridorAction?: CorridorAction
}) {
  // Fill the space below the app header, so the page does not scroll.
  const frame = useRef<HTMLElement>(null)
  const [height, setHeight] = useState<number>()
  useEffect(() => {
    const fit = () => {
      if (!frame.current) return
      const top = frame.current.getBoundingClientRect().top + window.scrollY
      setHeight(window.innerHeight - top - 16)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return (
    <div lang={lang} className="network-dashboard">
      <h1 className="sr-only">{lang === 'ar' ? 'شبكة التنقّل' : 'Mobility Network'}</h1>
      <section
        ref={frame}
        className="network-map-frame"
        aria-label={lang === 'ar' ? 'أطلس الشرق الأوسط' : 'Middle East regional atlas'}
        style={{ height: height ?? '80dvh', minHeight: 420, flexShrink: 0, margin: 0 }}
      >
        <RegionalNetworkMap lang={lang} live={live} liveError={liveError} onCorridorAction={onCorridorAction} />
      </section>
    </div>
  )
}
