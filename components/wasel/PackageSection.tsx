'use client'

import { useState, type FormEvent } from 'react'
import { EmptyState, PkgSendForm, SkeletonList } from '@/AppLiveComponents'
import { C, PKG_STATUS, T, type Lang, type LivePackage, type PkgBoard } from '@/lib/wasel-client'
import { PageHeader, SectionLabel } from './ShellPrimitives'

export function PackageSection({
  lang,
  pkgBoard,
  filteredPackages,
  pkgError,
  pkgPending,
  pkgSignup,
  setPkgSignup,
  pkgFromVal,
  setPkgFromVal,
  pkgToVal,
  setPkgToVal,
  onAuth,
  act,
  apiMsg,
  onForgot,
  loadMorePackages,
}: {
  lang: Lang
  pkgBoard: PkgBoard | null
  filteredPackages: LivePackage[]
  pkgError: string
  pkgPending: boolean
  pkgSignup: boolean
  setPkgSignup: (v: boolean) => void
  pkgFromVal: string
  setPkgFromVal: (v: string) => void
  pkgToVal: string
  setPkgToVal: (v: string) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  act: (body: Record<string, unknown>) => Promise<void>
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
  loadMorePackages: () => Promise<void>
}) {
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState('')
  const t = T[lang]
  const displayError = pkgError || loadMoreError

  return (
    <div>
      <PageHeader
        title={t.package}
        subtitle={
          lang === 'ar'
            ? 'أرسل طرودك مع سائقين متجهين نحو وجهتك'
            : 'Send parcels with drivers already heading to the destination'
        }
        accent={C.lime}
      />
      <PkgSendForm
        lang={lang}
        account={pkgBoard?.account ?? null}
        pending={pkgPending}
        pkgFromVal={pkgFromVal}
        setPkgFromVal={setPkgFromVal}
        pkgToVal={pkgToVal}
        setPkgToVal={setPkgToVal}
        onSend={(data) => void act({ action: 'send', ...data })}
        signup={pkgSignup}
        setSignup={setPkgSignup}
        onAuth={onAuth}
        error={pkgError}
        apiMsg={apiMsg}
        onForgot={onForgot}
      />
      <SectionLabel>
        {filteredPackages.length}{' '}
        {lang === 'ar'
          ? 'طرد متاح للتوصيل'
          : `package${filteredPackages.length !== 1 ? 's' : ''} awaiting courier`}
      </SectionLabel>
      {!pkgBoard && !displayError && <SkeletonList count={3} />}
      {displayError && (
        <p role="alert" className="mb-4 text-sm text-[#FF646A]">
          {apiMsg(displayError)}
        </p>
      )}
      {filteredPackages.length === 0 && pkgBoard && (
        <EmptyState
          icon="📦"
          label={lang === 'ar' ? 'لا توجد طرود تنتظر التوصيل' : 'No packages waiting for a courier'}
          hint={
            lang === 'ar'
              ? 'أرسل طرداً وسيظهر هنا للسائقين المتاحين.'
              : 'Send a package above and drivers heading that way will see it.'
          }
        />
      )}
      {filteredPackages.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {filteredPackages.map((r) => {
            const st = PKG_STATUS[r.status] ?? PKG_STATUS.listed
            const stLabel = lang === 'ar' ? st.ar : st.en
            const myBooking = pkgBoard?.myBookings.find(
              (b) => b.package === r.id && b.status !== 'cancelled',
            )
            return (
              <div
                key={r.id}
                className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border bg-wasel-surface px-4.5 py-3.5 ${
                  myBooking ? 'border-wasel-green/30' : 'border-wasel-border'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl border border-wasel-lime/20 bg-wasel-lime/10 text-lg">
                    📦
                  </div>
                  <div>
                    <div className="text-sm font-bold text-wasel-text">
                      {r.fromCity} → {r.toCity}
                    </div>
                    <div className="mt-0.5 text-xs text-wasel-muted">
                      {r.weightKg} kg
                      {r.contents ? ` · ${r.contents}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                    style={{ color: st.color, background: `${st.color}1A` }}
                  >
                    {stLabel}
                  </span>
                  {r.mine && (r.status === 'listed' || r.status === 'accepted') && (
                    <button
                      type="button"
                      disabled={pkgPending}
                      onClick={() => void act({ action: 'cancel', packageId: r.id })}
                      className="cursor-pointer rounded-lg border border-wasel-red/30 bg-wasel-red/10 px-3.5 py-1.5 text-xs font-bold text-wasel-red disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {lang === 'ar' ? 'إلغاء الطرد' : 'Cancel package'}
                    </button>
                  )}
                  {r.mine && r.status === 'in_transit' && (
                    <button
                      type="button"
                      disabled={pkgPending}
                      onClick={() =>
                        void act({ action: 'status', packageId: r.id, status: 'delivered' })
                      }
                      className="cursor-pointer rounded-lg border border-wasel-green/25 bg-wasel-green/12 px-3.5 py-1.5 text-xs font-bold text-wasel-green disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {lang === 'ar' ? 'تأكيد الاستلام' : 'Confirm received'}
                    </button>
                  )}
                  {myBooking && r.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={pkgPending}
                      onClick={() =>
                        void act({ action: 'status', packageId: r.id, status: 'in_transit' })
                      }
                      className="cursor-pointer rounded-lg bg-linear-to-br from-wasel-cyan to-[#0A74C9] px-3.5 py-1.5 text-xs font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {lang === 'ar' ? 'ابدأ التوصيل' : 'Start delivery'}
                    </button>
                  )}
                  {myBooking && r.status === 'in_transit' && (
                    <button
                      type="button"
                      disabled={pkgPending}
                      onClick={() =>
                        void act({ action: 'status', packageId: r.id, status: 'delivered' })
                      }
                      className="cursor-pointer rounded-lg bg-linear-to-br from-wasel-green to-wasel-lime px-3.5 py-1.5 text-xs font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {lang === 'ar' ? 'تم التسليم' : 'Mark delivered'}
                    </button>
                  )}
                  {!r.mine && !myBooking && r.status === 'listed' && (
                    <button
                      type="button"
                      disabled={pkgPending || !pkgBoard?.account}
                      onClick={() => void act({ action: 'courier', packageId: r.id })}
                      className="cursor-pointer rounded-lg bg-linear-to-br from-wasel-lime to-[#59C83B] px-3.5 py-1.5 text-xs font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {pkgBoard?.account
                        ? lang === 'ar'
                          ? 'قبول كمرسل'
                          : 'Accept as Courier'
                        : lang === 'ar'
                          ? 'سجّل الدخول'
                          : 'Sign in first'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {pkgBoard?.nextCursor && (
        <button
          type="button"
          className="mt-4 min-h-11 cursor-pointer rounded-lg border border-wasel-border px-4 text-sm text-wasel-cyan hover:bg-white/5 disabled:opacity-50"
          disabled={loadingMore}
          onClick={() => {
            setLoadingMore(true)
            setLoadMoreError('')
            loadMorePackages()
              .catch(() => setLoadMoreError('unavailable'))
              .finally(() => setLoadingMore(false))
          }}
        >
          {lang === 'ar' ? 'تحميل المزيد' : loadingMore ? 'Loading…' : 'Load more packages'}
        </button>
      )}
    </div>
  )
}
