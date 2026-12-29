'use client'

import { useState, type FormEvent } from 'react'
import { EmptyState, LiveRideCard, RidePostForm, SkeletonList } from '@/AppLiveComponents'
import { C, T, type Lang, type LiveTrip, type Page, type RideBoard } from '@/lib/wasel-client'
import { PageHeader, SectionLabel } from './ShellPrimitives'

function RideCardList({
  trips,
  rideBoard,
  pending,
  act,
  color,
  lang,
}: {
  trips: LiveTrip[]
  rideBoard: RideBoard | null
  pending: boolean
  act: (body: Record<string, unknown>) => void
  color: string
  lang: Lang
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {trips.map((tr) => (
        <LiveRideCard
          key={tr.id}
          trip={tr}
          booked={
            rideBoard?.myBookings.some((b) => b.trip === tr.id && b.status !== 'cancelled') ?? false
          }
          onBook={() => void act({ action: 'book', tripId: tr.id })}
          onCancel={() => {
            const b = rideBoard?.myBookings.find(
              (x) => x.trip === tr.id && x.status !== 'cancelled',
            )
            if (b) void act({ action: 'cancelBooking', bookingId: b.id })
          }}
          pending={pending}
          account={rideBoard?.account ?? null}
          color={color}
          lang={lang}
        />
      ))}
    </div>
  )
}

function SearchForm({
  fromVal,
  toVal,
  setFromVal,
  setToVal,
  label,
  accent,
  lang,
}: {
  fromVal: string
  toVal: string
  setFromVal: (v: string) => void
  setToVal: (v: string) => void
  label: string
  accent: string
  lang: Lang
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-wasel-cyan/15 bg-wasel-surface px-3.5 py-3">
      <input
        value={fromVal}
        onChange={(e) => setFromVal(e.target.value)}
        placeholder={lang === 'ar' ? 'من...' : 'From...'}
        aria-label={lang === 'ar' ? 'من مدينة' : 'Origin city'}
        className="min-h-10 min-w-28 flex-1 rounded-lg border border-wasel-cyan/15 bg-wasel-bg px-3 py-2 text-xs text-wasel-text outline-none focus:border-wasel-cyan"
      />
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        className="shrink-0 opacity-30 rtl:-scale-x-100"
      >
        <path d="M5 12h14M13 6l6 6-6 6" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        value={toVal}
        onChange={(e) => setToVal(e.target.value)}
        placeholder={lang === 'ar' ? 'إلى...' : 'To...'}
        aria-label={lang === 'ar' ? 'إلى مدينة' : 'Destination city'}
        className="min-h-10 min-w-28 flex-1 rounded-lg border border-wasel-cyan/15 bg-wasel-bg px-3 py-2 text-xs text-wasel-text outline-none focus:border-wasel-cyan"
      />
      <span
        className="inline-flex min-h-10 items-center rounded-lg px-4 text-xs font-bold whitespace-nowrap text-wasel-bg"
        style={{
          background: `linear-gradient(135deg,${accent},${accent === '#16C7F2' ? '#0A74C9' : '#59C83B'})`,
        }}
      >
        {label}
      </span>
    </div>
  )
}

export function RideSection({
  mode,
  lang,
  rideBoard,
  filteredTrips,
  rideError,
  ridePending,
  rideSignup,
  setRideSignup,
  onAuth,
  act,
  apiMsg,
  onForgot,
  fromVal,
  toVal,
  setFromVal,
  setToVal,
  loadMoreRides,
  onNavigate,
}: {
  mode: 'ride' | 'find'
  lang: Lang
  rideBoard: RideBoard | null
  filteredTrips: LiveTrip[]
  rideError: string
  ridePending: boolean
  rideSignup: boolean
  setRideSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  act: (body: Record<string, unknown>) => Promise<void>
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
  fromVal: string
  toVal: string
  setFromVal: (v: string) => void
  setToVal: (v: string) => void
  loadMoreRides: () => Promise<void>
  onNavigate: (page: Page) => void
}) {
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState('')
  const t = T[lang]
  const displayError = rideError || loadMoreError

  if (mode === 'ride') {
    return (
      <div>
        <PageHeader
          title={t.ride}
          subtitle={
            lang === 'ar'
              ? 'انشر رحلتك وشارك التكلفة مع ركاب آخرين'
              : 'Post your trip and share costs with passengers'
          }
          accent={C.lime}
        />
        <RidePostForm
          lang={lang}
          account={rideBoard?.account ?? null}
          pending={ridePending}
          onPost={(data) => void act({ action: 'post', ...data })}
          signup={rideSignup}
          setSignup={setRideSignup}
          onAuth={onAuth}
          error={rideError}
          apiMsg={apiMsg}
          onForgot={onForgot}
        />
        <SectionLabel>
          {lang === 'ar'
            ? `${filteredTrips.length} رحلة نشطة`
            : `${filteredTrips.length} active ride${filteredTrips.length !== 1 ? 's' : ''}`}
        </SectionLabel>
        {!rideBoard && !displayError && <SkeletonList count={3} />}
        {displayError && (
          <p role="alert" className="mb-4 text-sm text-[#FF646A]">
            {apiMsg(displayError)}
          </p>
        )}
        {filteredTrips.length === 0 && rideBoard && (
          <EmptyState
            icon="🚗"
            label={lang === 'ar' ? 'لا توجد رحلات متاحة' : 'No rides available yet'}
            hint={
              lang === 'ar'
                ? 'كن أول من ينشر رحلة على هذا المسار.'
                : 'Be the first to post a ride on this route.'
            }
          />
        )}
        {filteredTrips.length > 0 && (
          <RideCardList
            trips={filteredTrips}
            rideBoard={rideBoard}
            pending={ridePending}
            act={act}
            color={C.lime}
            lang={lang}
          />
        )}
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t.find}
        subtitle={
          lang === 'ar'
            ? 'تصفح الرحلات المتاحة والانضمام إلى السائقين'
            : 'Browse available rides and join drivers heading your way'
        }
        accent={C.cyan}
      />
      <button
        type="button"
        className="mb-4 min-h-11 cursor-pointer rounded-lg border border-wasel-border px-3 text-sm text-wasel-cyan hover:bg-white/5"
        onClick={() => onNavigate('bus')}
      >
        {t.bus}
      </button>
      <SearchForm
        fromVal={fromVal}
        toVal={toVal}
        setFromVal={setFromVal}
        setToVal={setToVal}
        label={t.search}
        accent={C.cyan}
        lang={lang}
      />
      <SectionLabel>
        {filteredTrips.length} {lang === 'ar' ? 'نتيجة' : 'results'}
      </SectionLabel>
      {!rideBoard && !displayError && <SkeletonList count={3} />}
      {displayError && (
        <p role="alert" className="mb-4 text-sm text-[#FF646A]">
          {apiMsg(displayError)}
        </p>
      )}
      {filteredTrips.length === 0 && rideBoard && (
        <EmptyState
          icon="🔍"
          label={lang === 'ar' ? 'لا توجد نتائج' : 'No matches found'}
          hint={
            lang === 'ar'
              ? 'جرّب مدناً مختلفة أو أزل فلتر البحث.'
              : 'Try different cities or clear the search filter.'
          }
        />
      )}
      {filteredTrips.length > 0 && (
        <RideCardList
          trips={filteredTrips}
          rideBoard={rideBoard}
          pending={ridePending}
          act={act}
          color={C.cyan}
          lang={lang}
        />
      )}
      {rideBoard?.nextCursor && (
        <button
          type="button"
          className="mt-4 min-h-11 cursor-pointer rounded-lg border border-wasel-border px-4 text-sm text-wasel-cyan hover:bg-white/5 disabled:opacity-50"
          disabled={loadingMore}
          onClick={() => {
            setLoadingMore(true)
            setLoadMoreError('')
            loadMoreRides()
              .catch(() => setLoadMoreError('unavailable'))
              .finally(() => setLoadingMore(false))
          }}
        >
          {lang === 'ar' ? 'تحميل المزيد' : loadingMore ? 'Loading…' : 'Load more rides'}
        </button>
      )}
    </div>
  )
}
