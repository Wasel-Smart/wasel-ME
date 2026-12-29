'use client'

import type { FormEvent } from 'react'
import { EmptyState, RidePostForm, SkeletonList } from '@/AppLiveComponents'
import { C, relTime, T, type DriverBoard, type Lang, type RideBoard } from '@/lib/wasel-client'
import { PageHeader, SectionLabel } from './ShellPrimitives'

export function DriverSection({
  lang,
  rideBoard,
  driverBoard,
  driverOnline,
  pulse,
  rideError,
  ridePending,
  rideSignup,
  setRideSignup,
  onAuth,
  act,
  toggleDriverOnline,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  rideBoard: RideBoard | null
  driverBoard: DriverBoard | null
  driverOnline: boolean
  pulse: boolean
  rideError: string
  ridePending: boolean
  rideSignup: boolean
  setRideSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  act: (body: Record<string, unknown>) => Promise<void>
  toggleDriverOnline: () => void
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
}) {
  const t = T[lang]

  return (
    <div>
      <PageHeader
        title={t.driver}
        subtitle={
          lang === 'ar'
            ? 'أدر رحلاتك وتتبع أرباحك'
            : 'Manage your trips, track earnings, and go online'
        }
        accent={C.yellow}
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
      {!rideBoard && !rideError && <SkeletonList count={2} />}
      {rideError && (
        <p role="alert" className="mb-4 text-sm text-wasel-red">
          {apiMsg(rideError)}
        </p>
      )}
      {rideBoard?.account && driverBoard && (
        <>
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3.5 rounded-2xl border bg-wasel-surface p-5 ${
              driverOnline ? 'border-wasel-green/30' : 'border-wasel-border'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`size-2.5 shrink-0 rounded-full transition-shadow duration-400 ${
                  driverOnline ? 'bg-wasel-green' : 'bg-wasel-muted/45'
                }`}
                style={{
                  boxShadow: driverOnline && pulse ? '0 0 0 8px rgba(96,197,54,0.2)' : 'none',
                }}
              />
              <div>
                <div className="font-grotesk text-[15px] font-bold text-wasel-text">
                  {lang === 'ar' ? 'الحالة:' : 'Status:'}{' '}
                  <span className={driverOnline ? 'text-wasel-green' : 'text-wasel-muted'}>
                    {driverOnline
                      ? lang === 'ar'
                        ? 'متاح'
                        : 'Online'
                      : lang === 'ar'
                        ? 'غير متاح'
                        : 'Offline'}
                  </span>
                </div>
                <div className="text-xs text-wasel-muted">
                  {lang === 'ar'
                    ? 'فعّل للبدء في قبول طلبات الرحلات والطرود'
                    : 'Toggle to start accepting ride and package requests'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleDriverOnline}
              disabled={ridePending}
              className={`cursor-pointer rounded-xl px-6 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 ${
                driverOnline
                  ? 'bg-wasel-red/15 text-wasel-red'
                  : 'bg-linear-to-br from-wasel-green to-wasel-lime text-wasel-bg'
              }`}
            >
              {driverOnline ? t.offline : t.online}
            </button>
          </div>

          <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
            {[
              {
                label: lang === 'ar' ? 'إجمالي الأرباح' : 'Total Earnings',
                value: `JOD ${driverBoard.stats.earningsTotal.toFixed(2)}`,
                colorClass: 'text-wasel-amber',
              },
              {
                label: lang === 'ar' ? 'آخر 7 أيام' : 'Last 7 Days',
                value: `JOD ${driverBoard.stats.earningsWeek.toFixed(2)}`,
                colorClass: 'text-wasel-cyan',
              },
              {
                label: lang === 'ar' ? 'رحلات مكتملة' : 'Trips Completed',
                value: String(driverBoard.stats.tripsCompleted),
                colorClass: 'text-wasel-green',
              },
              {
                label: lang === 'ar' ? 'مقاعد مباعة' : 'Seats Sold',
                value: String(driverBoard.stats.seatsBooked),
                colorClass: 'text-wasel-amber',
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-wasel-border bg-wasel-surface p-4"
              >
                <div className={`font-grotesk text-xl font-bold ${s.colorClass}`}>{s.value}</div>
                <div className="mt-0.5 text-xs text-wasel-muted">{s.label}</div>
              </div>
            ))}
          </div>

          <SectionLabel>{lang === 'ar' ? 'قائمة الرحلات' : 'Trip Queue'}</SectionLabel>
          <div className="flex flex-col gap-2.5">
            {driverBoard.trips.length === 0 && (
              <EmptyState
                label={
                  lang === 'ar'
                    ? 'لم تنشر رحلات بعد — انشر أول رحلة أعلاه'
                    : 'No trips posted yet — publish your first ride above'
                }
              />
            )}
            {driverBoard.trips.map((dt) => {
              const upcoming = Date.parse(dt.departureAt) > Date.now()
              const drvTime = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-JO', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Asia/Amman',
              }).format(new Date(dt.departureAt))
              return (
                <div
                  key={dt.id}
                  className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border bg-wasel-surface px-4.5 py-3.5 ${
                    upcoming ? 'border-wasel-amber/20' : 'border-wasel-border'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-wasel-amber/20 bg-wasel-amber/10 text-base">
                      🚗
                    </div>
                    <div>
                      <div className="text-sm font-bold text-wasel-text">
                        {dt.origin} → {dt.destination}
                      </div>
                      <div className="text-xs text-wasel-muted">
                        {dt.vehicle} · {drvTime} · {dt.bookedSeats}/{dt.seats}{' '}
                        {lang === 'ar' ? 'محجوز' : 'booked'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-grotesk text-base font-bold text-wasel-amber">
                      JOD {(dt.fare * dt.bookedSeats).toFixed(2)}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        upcoming
                          ? 'bg-wasel-amber/12 text-wasel-amber'
                          : 'bg-wasel-green/12 text-wasel-green'
                      }`}
                    >
                      {upcoming
                        ? lang === 'ar'
                          ? 'قادمة'
                          : 'upcoming'
                        : lang === 'ar'
                          ? 'منتهية'
                          : 'completed'}
                    </span>
                    {dt.active && upcoming && (
                      <button
                        type="button"
                        disabled={ridePending}
                        onClick={() => void act({ action: 'cancelTrip', tripId: dt.id })}
                        className="cursor-pointer rounded-lg border border-wasel-red/30 bg-wasel-red/10 px-3 py-1.5 text-xs font-bold text-wasel-red disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {lang === 'ar' ? 'إلغاء الرحلة' : 'Cancel trip'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <SectionLabel>{lang === 'ar' ? 'طلبات المقاعد' : 'Seat Requests'}</SectionLabel>
          <div className="flex flex-col gap-2.5">
            {driverBoard.bookings.filter((b) => b.status === 'booked').length === 0 && (
              <EmptyState
                label={lang === 'ar' ? 'لا طلبات مقاعد حالياً' : 'No seat requests right now'}
              />
            )}
            {driverBoard.bookings
              .filter((b) => b.status === 'booked')
              .map((b) => {
                const snap = (b.snapshot ?? {}) as Record<string, unknown>
                const reqTime = relTime(b.createdAt, lang)
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-wasel-border bg-wasel-surface px-4 py-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-wasel-text">
                        {String(snap.origin ?? '—')} → {String(snap.destination ?? '—')}
                      </div>
                      <div className="mt-0.5 text-[11px] text-wasel-muted">
                        {lang === 'ar' ? 'مقعد محجوز' : 'seat booked'} · {reqTime} · JOD{' '}
                        {Number(snap.fare ?? 0).toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={ridePending}
                      onClick={() => void act({ action: 'cancelBooking', bookingId: b.id })}
                      className="cursor-pointer rounded-lg border border-wasel-red/30 bg-wasel-red/10 px-3 py-1.5 text-xs font-bold text-wasel-red disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {lang === 'ar' ? 'إلغاء الحجز' : 'Decline'}
                    </button>
                  </div>
                )
              })}
          </div>
        </>
      )}
    </div>
  )
}
