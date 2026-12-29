'use client'

import type { JSX, ReactNode } from 'react'
import { NetworkIcon } from '@/NetworkPage'
import type { Page, T } from '@/lib/wasel-client'

export const NAV_ITEMS: { id: Page; labelKey: keyof (typeof T)['en']; icon: JSX.Element }[] = [
  {
    id: 'home',
    labelKey: 'home',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M9 21V12h6v9" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'bus',
    labelKey: 'bus',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="5" width="20" height="14" rx="3" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M2 11h20M7 5V3M17 5V3M7 17v2M17 17v2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'ride',
    labelKey: 'ride',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 17H3a2 2 0 01-2-2v-4a2 2 0 012-2h14l4 4-4 2H5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="7" cy="17" r="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="15" cy="17" r="2" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'find',
    labelKey: 'find',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
        <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'package',
    labelKey: 'package',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M12 22V12M2.27 6.96L12 12l9.73-5.04"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  { id: 'network', labelKey: 'network', icon: <NetworkIcon /> },
  {
    id: 'driver',
    labelKey: 'driver',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M12 3v2M12 19v2M3 12h2M19 12h2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'trips',
    labelKey: 'trips',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect x="9" y="3" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'wallet',
    labelKey: 'wallet',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="6" width="20" height="14" rx="3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2 10h20" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17" cy="15" r="2" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'notifications',
    labelKey: 'notifications',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'profile',
    labelKey: 'profile',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M4 20c0-4 3.6-7 8-7s8 3 8 7"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'safety',
    labelKey: 'safety',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2l7 3v5c0 5-3 9-7 11C8 19 5 15 5 10V5l7-3z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
]

export type NavGroup = { labelEn: string; labelAr: string; ids: Page[] }

export const NAV_GROUPS: NavGroup[] = [
  { labelEn: 'Home', labelAr: 'الرئيسية', ids: ['home'] },
  { labelEn: 'Transit', labelAr: 'التنقّل', ids: ['bus', 'ride', 'find'] },
  { labelEn: 'Delivery', labelAr: 'التوصيل', ids: ['package'] },
  { labelEn: 'Network', labelAr: 'الشبكة', ids: ['network'] },
  {
    labelEn: 'Account',
    labelAr: 'الحساب',
    ids: ['driver', 'trips', 'wallet', 'notifications', 'profile', 'safety'],
  },
]

export function PageHeader({
  title,
  subtitle,
  accent,
}: {
  title: string
  subtitle: string
  accent: string
}) {
  return (
    <div className="wasel-rise mb-6">
      <span
        aria-hidden="true"
        className="mb-3 block h-1 w-10 rounded-full"
        style={{ background: accent, boxShadow: `0 0 16px ${accent}` }}
      />
      <h1 className="font-grotesk text-4xl font-bold tracking-tighter sm:text-5xl">{title}</h1>
      <p className="mt-1.5 max-w-[60ch] text-base leading-7 text-[#ADC8DC]">{subtitle}</p>
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-2 mb-3 text-sm font-bold tracking-wider text-[#ADC8DC] uppercase">
      {children}
    </h2>
  )
}
