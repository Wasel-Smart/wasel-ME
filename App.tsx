'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import BusService from './BusService'
import HomeScreen from './HomeScreen'
import NetworkPage, { NetworkIcon } from './NetworkPage'
import { DriverSection } from './components/wasel/DriverSection'
import { NotificationsSection } from './components/wasel/NotificationsSection'
import { PackageSection } from './components/wasel/PackageSection'
import { ProfileSection } from './components/wasel/ProfileSection'
import { RideSection } from './components/wasel/RideSection'
import { SafetySection } from './components/wasel/SafetySection'
import { NAV_GROUPS, NAV_ITEMS } from './components/wasel/ShellPrimitives'
import { WalletSection } from './components/wasel/WalletSection'
import { useServiceBoard } from './hooks/useServiceBoard'
import {
  API,
  apiMsg,
  forgotPassword,
  isValidPage,
  pageToPath,
  pathToPage,
  T,
  waselPost,
  type Lang,
  type NetworkLiveBoard,
  type NotifBoard,
  type Page,
  type PkgBoard,
  type ProfileBoard,
  type RideBoard,
  type WalletBoard,
} from './lib/wasel-client'

/* ══════════════════════════════════════════════════════════════════ */
export default function App({ initialPage = 'home' }: { initialPage?: Page }) {
  const [page, setPage] = useState<Page>(initialPage)
  const [lang, setLang] = useState<Lang>('en')
  const [showServices, setShowServices] = useState(false)
  const [fromVal, setFromVal] = useState('')
  const [toVal, setToVal] = useState('')
  const [pkgFromVal, setPkgFromVal] = useState('')
  const [pkgToVal, setPkgToVal] = useState('')
  const [topupAmt, setTopupAmt] = useState('10')
  const [notice, setNotice] = useState<'' | 'verified' | 'verifyFailed'>('')

  const navigate = useCallback((next: Page) => {
    setPage(next)
    setShowServices(false)
    if (typeof window !== 'undefined') {
      const targetPath = pageToPath(next)
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath)
      }
    }
  }, [])

  // Sync browser Back/Forward navigation with active view.
  useEffect(() => {
    const onPopState = () => {
      setPage(pathToPage(window.location.pathname))
      setShowServices(false)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Handle verification redirect (/?verified=1|0) and optional legacy ?view=... query param.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const v = params.get('verified')
    const viewParam = params.get('view')
    if (v === '1' || v === '0') {
      setNotice(v === '1' ? 'verified' : 'verifyFailed')
      if (v === '1') {
        setPage('profile')
        window.history.replaceState(null, '', pageToPath('profile'))
      } else {
        window.history.replaceState(null, '', window.location.pathname)
      }
      return
    }
    if (viewParam && isValidPage(viewParam)) {
      setPage(viewParam)
      window.history.replaceState(null, '', pageToPath(viewParam))
    }
  }, [])

  const t = T[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const msg = useCallback((err: string) => apiMsg(lang, err), [lang])

  // Keep <html> lang/dir synchronized so CSS selectors like [lang='ar'] body apply properly.
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  /* ── Shared profile / session anchor (fetched once on mount) ── */
  const profile = useServiceBoard<ProfileBoard>(API.profile, { enabled: true })
  const isSignedIn = Boolean(profile.board?.account)
  const authKey = profile.board ? (profile.board.account ?? '__anon__') : undefined

  /* ── Notifications (only fetched when signed in or viewing Alerts) ── */
  const notif = useServiceBoard<NotifBoard>(API.notif, {
    enabled: page === 'notifications' || isSignedIn,
    pollMs: isSignedIn ? 30_000 : 0,
    authKey,
    onAuthChange: () => {
      void profile.refresh().catch(() => {})
    },
  })

  const syncHeaderAfterAuth = useCallback(() => {
    void profile.refresh().catch(() => {})
    void notif.refresh().catch(() => {})
  }, [profile.refresh, notif.refresh])

  const syncHeaderAfterMutation = useCallback(() => {
    void profile.refresh().catch(() => {})
    if (isSignedIn) void notif.refresh().catch(() => {})
  }, [isSignedIn, profile.refresh, notif.refresh])

  /* ── Lazy service boards ── */
  const ride = useServiceBoard<RideBoard>(API.ride, {
    enabled: page === 'ride' || page === 'find' || page === 'driver',
    pollMs: 30_000,
    authKey,
    mergeRefresh: (current, firstPage) =>
      current && current.account === firstPage.account
        ? {
            ...firstPage,
            nextCursor:
              current.trips.length > firstPage.trips.length
                ? current.nextCursor
                : firstPage.nextCursor,
            trips: [
              ...firstPage.trips,
              ...current.trips.filter(
                (trip) => !firstPage.trips.some((item) => item.id === trip.id),
              ),
            ],
          }
        : firstPage,
    onAuthChange: syncHeaderAfterAuth,
    onMutate: syncHeaderAfterMutation,
  })

  const pkg = useServiceBoard<PkgBoard>(API.pkg, {
    enabled: page === 'package',
    authKey,
    mergeRefresh: (current, firstPage) =>
      current && current.account === firstPage.account
        ? {
            ...firstPage,
            nextCursor:
              current.packages.length > firstPage.packages.length
                ? current.nextCursor
                : firstPage.nextCursor,
            packages: [
              ...firstPage.packages,
              ...current.packages.filter(
                (item) => !firstPage.packages.some((p) => p.id === item.id),
              ),
            ],
          }
        : firstPage,
    onAuthChange: syncHeaderAfterAuth,
    onMutate: syncHeaderAfterMutation,
  })

  const wallet = useServiceBoard<WalletBoard>(API.wallet, {
    enabled: page === 'wallet',
    authKey,
    onAuthChange: syncHeaderAfterAuth,
    onMutate: syncHeaderAfterMutation,
  })

  /* ── Profile form state ── */
  const [pfName, setPfName] = useState('')
  const [pfPhone, setPfPhone] = useState('')
  const [pfCity, setPfCity] = useState('')
  const [pfEmoji, setPfEmoji] = useState('🙂')

  useEffect(() => {
    const b = profile.board
    setPfName(b?.fullName ?? '')
    setPfPhone(b?.phone ?? '')
    setPfCity(b?.homeCity ?? '')
    setPfEmoji(b?.avatarEmoji ?? '🙂')
  }, [
    profile.board?.account,
    profile.board?.fullName,
    profile.board?.phone,
    profile.board?.homeCity,
    profile.board?.avatarEmoji,
  ])

  const saveProfile = () => {
    void profile.act({
      action: 'update',
      fullName: pfName,
      phone: pfPhone,
      homeCity: pfCity,
      avatarEmoji: pfEmoji,
    })
  }

  const logoutAll = async () => {
    profile.setPending(true)
    try {
      await waselPost(API.profile, { action: 'logout' })
      wallet.setBoard(null)
      ride.setBoard(null)
      pkg.setBoard(null)
      notif.setBoard(null)
      await profile.refresh()
    } catch {
      profile.setError('unavailable')
    } finally {
      profile.setPending(false)
    }
  }

  /* ── Wallet top-up ── */
  const handleTopUp = async () => {
    const amt = parseFloat(topupAmt)
    if (isNaN(amt) || amt <= 0) return
    if (!wallet.board?.account) {
      wallet.setError('signInRequired')
      return
    }
    await wallet.act({ action: 'topup', amount: amt, method: 'CliQ' })
  }

  /* ── Pagination loaders ── */
  const loadMoreRides = async () => {
    const cursor = ride.board?.nextCursor
    if (!cursor) return
    const params = new URLSearchParams({ cursor })
    const response = await fetch(`${API.ride}?${params}`, { cache: 'no-store' })
    if (!response.ok) throw new Error('unavailable')
    const next = (await response.json()) as RideBoard
    ride.setBoard((current) =>
      current
        ? {
            ...current,
            nextCursor: next.nextCursor,
            trips: [
              ...current.trips,
              ...next.trips.filter((trip) => !current.trips.some((item) => item.id === trip.id)),
            ],
          }
        : next,
    )
  }

  const loadMorePackages = async () => {
    const cursor = pkg.board?.nextCursor
    if (!cursor) return
    const params = new URLSearchParams({ cursor })
    const response = await fetch(`${API.pkg}?${params}`, { cache: 'no-store' })
    if (!response.ok) throw new Error('unavailable')
    const next = (await response.json()) as PkgBoard
    pkg.setBoard((current) =>
      current
        ? {
            ...current,
            nextCursor: next.nextCursor,
            packages: [
              ...current.packages,
              ...next.packages.filter((item) => !current.packages.some((p) => p.id === item.id)),
            ],
          }
        : next,
    )
  }

  /* ── Live network snapshot (fetched & polled while viewing Home or Network) ── */
  const [networkBoard, setNetworkBoard] = useState<NetworkLiveBoard | null>(null)
  const [networkError, setNetworkError] = useState(false)
  const refreshNetwork = useCallback(async (signal?: AbortSignal) => {
    try {
      const r = await fetch(API.network, { signal, cache: 'no-store' })
      if (!r.ok) throw new Error('unavailable')
      setNetworkBoard((await r.json()) as NetworkLiveBoard)
      setNetworkError(false)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setNetworkError(true)
    }
  }, [])

  useEffect(() => {
    if (page !== 'network' && page !== 'home') return
    const c = new AbortController()
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void refreshNetwork(c.signal)
    }
    void refreshNetwork(c.signal)
    const timer = window.setInterval(tick, 30_000)
    return () => {
      c.abort()
      window.clearInterval(timer)
    }
  }, [page, refreshNetwork])

  /* ── Driver Mode helpers & conditional pulse animation ── */
  const driverBoard = ride.board?.driver ?? null
  const driverOnline = driverBoard?.online ?? false
  const [pulse, setPulse] = useState(false)
  useEffect(() => {
    if (page !== 'driver' || !driverOnline) return
    const id = window.setInterval(() => setPulse((p) => !p), 1400)
    return () => window.clearInterval(id)
  }, [page, driverOnline])

  const toggleDriverOnline = () => {
    if (!ride.board?.account) {
      ride.setError('signInRequired')
      return
    }
    void ride.act({ action: 'driverOnline', online: !driverOnline })
  }

  const filteredRideTrips = useMemo(
    () =>
      (ride.board?.trips ?? []).filter(
        (tr) =>
          (!fromVal || tr.origin.toLowerCase().includes(fromVal.toLowerCase())) &&
          (!toVal || tr.destination.toLowerCase().includes(toVal.toLowerCase())),
      ),
    [ride.board, fromVal, toVal],
  )

  const filteredPackages = useMemo(
    () =>
      (pkg.board?.packages ?? []).filter(
        (p) =>
          (!pkgFromVal || p.fromCity.toLowerCase().includes(pkgFromVal.toLowerCase())) &&
          (!pkgToVal || p.toCity.toLowerCase().includes(pkgToVal.toLowerCase())),
      ),
    [pkg.board, pkgFromVal, pkgToVal],
  )

  const notifications = notif.board?.notifications ?? []
  const unreadCount = notif.board?.unread ?? notifications.filter((n) => !n.read).length
  const walletBalance = wallet.board?.account ? wallet.board.balance : (profile.board?.balance ?? 0)

  return (
    <div lang={lang} dir={dir} className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-wasel-cyan focus:px-3 focus:py-2 focus:text-wasel-bg"
      >
        {lang === 'ar' ? 'تخطي إلى المحتوى' : 'Skip to content'}
      </a>

      <header className="glass sticky top-0 z-100 border-x-0 border-t-0 !shadow-none">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Wasel"
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl pe-2"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-wasel-cyan to-[#0A74C9] shadow-[0_8px_22px_-6px_rgba(22,199,242,0.7)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
                <path
                  d="M4 7l4 10 4-7 4 7 4-10"
                  stroke="#061726"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="font-grotesk text-xl font-bold tracking-tight">
              {lang === 'ar' ? 'واصل' : 'Wasel'}
            </span>
            <span className="hidden rounded-md border border-wasel-cyan/30 bg-wasel-cyan/10 px-1.5 py-0.5 text-[11px] font-bold tracking-widest text-wasel-cyan min-[400px]:inline">
              OS
            </span>
          </button>
          {page === 'home' && (
            <nav
              aria-label={lang === 'ar' ? 'روابط سريعة' : 'Primary'}
              className="hidden items-center gap-1 lg:flex"
            >
              {(['bus', 'ride', 'package', 'network', 'trips'] as const).map((id) => {
                const item = NAV_ITEMS.find((n) => n.id === id)!
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-[#C3D7E6] transition-colors hover:bg-white/8 hover:text-wasel-cyan"
                  >
                    <span>{t[item.labelKey] ?? item.labelKey}</span>
                    {id === 'network' && (
                      <span className="rounded-full bg-wasel-lime/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-wasel-lime">
                        LIVE
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          )}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
              className="min-h-11 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 text-sm font-semibold text-wasel-cyan hover:bg-white/10"
            >
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label={t.notifications}
              className={`relative grid size-11 cursor-pointer place-items-center rounded-xl hover:bg-white/10 ${page === 'notifications' ? 'text-wasel-cyan' : 'text-[#C3D7E6]'}`}
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute end-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-[#FF646A] text-[10px] font-bold text-white"
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('wallet')}
              className={`hidden min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-wasel-cyan/25 px-3 text-sm font-bold sm:flex ${page === 'wallet' ? 'bg-wasel-cyan/20' : 'bg-wasel-cyan/8'}`}
            >
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none">
                <rect
                  x="2"
                  y="6"
                  width="20"
                  height="14"
                  rx="3"
                  stroke="#16C7F2"
                  strokeWidth="1.8"
                />
                <circle cx="17" cy="13" r="2" fill="#16C7F2" />
              </svg>
              <bdi>JOD {walletBalance.toFixed(2)}</bdi>
            </button>
            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label={t.profile}
              className="grid size-11 cursor-pointer place-items-center rounded-xl border border-wasel-lime/30 bg-wasel-lime/10 text-sm font-bold text-wasel-lime"
            >
              {profile.board?.avatarEmoji || profile.board?.account?.[0]?.toUpperCase() || '•'}
            </button>
          </div>
        </div>
      </header>

      <div
        className={
          page === 'home' ? 'flex w-full flex-1 flex-col' : 'mx-auto flex w-full max-w-7xl flex-1'
        }
      >
        {page !== 'home' && (
          <aside
            aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary'}
            className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col gap-1 overflow-y-auto p-4 md:flex"
          >
            {NAV_GROUPS.map((group, gi) => {
              const items = group.ids.map((id) => NAV_ITEMS.find((n) => n.id === id)!)
              return (
                <div key={group.labelEn} className={gi > 0 ? 'mt-3' : ''}>
                  {gi > 0 && (
                    <p className="mb-1 px-3 text-[10px] font-bold tracking-widest text-wasel-cyan/40 uppercase select-none">
                      {lang === 'ar' ? group.labelAr : group.labelEn}
                    </p>
                  )}
                  {items.map((n) => {
                    const active = page === n.id
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => navigate(n.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`group relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-start text-sm transition-colors ${active ? 'bg-linear-to-r from-wasel-cyan/20 to-transparent font-bold text-wasel-cyan rtl:bg-linear-to-l' : 'text-[#C3D7E6] hover:bg-white/6'}`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 start-0 w-1 rounded-full bg-wasel-cyan shadow-[0_0_14px_#16C7F2]"
                          />
                        )}
                        <span
                          className={`grid size-8 place-items-center rounded-lg ${active ? 'bg-wasel-cyan/15' : 'bg-white/5'}`}
                        >
                          {n.icon}
                        </span>
                        <span>{t[n.labelKey] ?? n.labelKey}</span>
                        {n.id === 'notifications' && unreadCount > 0 && (
                          <span className="ms-auto rounded-full bg-[#FF646A] px-1.5 text-[11px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                        {n.id === 'network' && (
                          <span className="ms-auto rounded-full bg-wasel-lime/15 px-1.5 text-[10px] font-bold tracking-wider text-wasel-lime">
                            LIVE
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </aside>
        )}

        <main
          id="main"
          tabIndex={-1}
          className={
            page === 'home'
              ? 'min-w-0 flex-1 pb-24 md:pb-0'
              : 'min-w-0 flex-1 px-4 pt-5 pb-32 sm:px-6 md:pb-12'
          }
        >
          {notice && (
            <div
              role="status"
              className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${page === 'home' ? 'mx-auto my-4 max-w-7xl px-4 sm:px-6' : 'mb-4'} ${notice === 'verified' ? 'border-wasel-lime/40 bg-wasel-lime/10 text-wasel-lime' : 'border-[#FF9BA0]/40 bg-[#FF646A]/10 text-[#FF9BA0]'}`}
            >
              <span>
                {notice === 'verified'
                  ? lang === 'ar'
                    ? 'تم تأكيد بريدك الإلكتروني. يمكنك الآن تسجيل الدخول.'
                    : 'Email confirmed. You can now sign in.'
                  : lang === 'ar'
                    ? 'رابط التأكيد غير صالح أو سبق استخدامه. جرّب تسجيل الدخول.'
                    : 'That verification link is invalid or was already used. Try signing in.'}
              </span>
              <button
                type="button"
                onClick={() => setNotice('')}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Dismiss'}
                className="min-h-8 shrink-0 cursor-pointer px-2 font-bold"
              >
                ×
              </button>
            </div>
          )}

          {page === 'home' && <HomeScreen lang={lang} go={navigate} />}

          {(page === 'bus' || page === 'trips') && (
            <BusService
              lang={lang}
              view={page}
              openTrips={() => navigate('trips')}
              openBus={() => navigate('bus')}
            />
          )}

          {(page === 'ride' || page === 'find') && (
            <RideSection
              mode={page}
              lang={lang}
              rideBoard={ride.board}
              filteredTrips={filteredRideTrips}
              rideError={ride.error}
              ridePending={ride.pending}
              rideSignup={ride.signup}
              setRideSignup={ride.setSignup}
              onAuth={ride.onCredentials}
              act={ride.act}
              apiMsg={msg}
              onForgot={forgotPassword}
              fromVal={fromVal}
              toVal={toVal}
              setFromVal={setFromVal}
              setToVal={setToVal}
              loadMoreRides={loadMoreRides}
              onNavigate={navigate}
            />
          )}

          {page === 'network' && (
            <NetworkPage
              lang={lang}
              live={networkBoard}
              liveError={networkError}
              onCorridorAction={(kind, from, to) => {
                if (kind === 'ride') {
                  setFromVal(from)
                  setToVal(to)
                  navigate('find')
                } else {
                  setPkgFromVal(from)
                  setPkgToVal(to)
                  navigate('package')
                }
              }}
            />
          )}

          {page === 'package' && (
            <PackageSection
              lang={lang}
              pkgBoard={pkg.board}
              filteredPackages={filteredPackages}
              pkgError={pkg.error}
              pkgPending={pkg.pending}
              pkgSignup={pkg.signup}
              setPkgSignup={pkg.setSignup}
              pkgFromVal={pkgFromVal}
              setPkgFromVal={setPkgFromVal}
              pkgToVal={pkgToVal}
              setPkgToVal={setPkgToVal}
              onAuth={pkg.onCredentials}
              act={pkg.act}
              apiMsg={msg}
              onForgot={forgotPassword}
              loadMorePackages={loadMorePackages}
            />
          )}

          {page === 'wallet' && (
            <WalletSection
              lang={lang}
              walletBoard={wallet.board}
              walletBalance={walletBalance}
              walletError={wallet.error}
              walletPending={wallet.pending}
              walletSignup={wallet.signup}
              setWalletSignup={wallet.setSignup}
              topupAmt={topupAmt}
              setTopupAmt={setTopupAmt}
              onAuth={wallet.onCredentials}
              onTopUp={() => void handleTopUp()}
              apiMsg={msg}
              onForgot={forgotPassword}
            />
          )}

          {page === 'driver' && (
            <DriverSection
              lang={lang}
              rideBoard={ride.board}
              driverBoard={driverBoard}
              driverOnline={driverOnline}
              pulse={pulse}
              rideError={ride.error}
              ridePending={ride.pending}
              rideSignup={ride.signup}
              setRideSignup={ride.setSignup}
              onAuth={ride.onCredentials}
              act={ride.act}
              toggleDriverOnline={toggleDriverOnline}
              apiMsg={msg}
              onForgot={forgotPassword}
            />
          )}

          {page === 'profile' && (
            <ProfileSection
              lang={lang}
              profileBoard={profile.board}
              profileError={profile.error}
              profilePending={profile.pending}
              profileSignup={profile.signup}
              setProfileSignup={profile.setSignup}
              pfName={pfName}
              setPfName={setPfName}
              pfPhone={pfPhone}
              setPfPhone={setPfPhone}
              pfCity={pfCity}
              setPfCity={setPfCity}
              pfEmoji={pfEmoji}
              setPfEmoji={setPfEmoji}
              onAuth={profile.onCredentials}
              onSaveProfile={saveProfile}
              onLogoutAll={() => void logoutAll()}
              apiMsg={msg}
              onForgot={forgotPassword}
            />
          )}

          {page === 'safety' && <SafetySection lang={lang} />}

          {page === 'notifications' && (
            <NotificationsSection
              lang={lang}
              notifBoard={notif.board}
              notifications={notifications}
              unreadCount={unreadCount}
              notifError={notif.error}
              notifPending={notif.pending}
              notifSignup={notif.signup}
              setNotifSignup={notif.setSignup}
              onAuth={notif.onCredentials}
              act={notif.act}
              markAllRead={() => void notif.act({ action: 'readAll' })}
              apiMsg={msg}
              onForgot={forgotPassword}
            />
          )}
        </main>
      </div>

      {/* Mobile dock */}
      <nav
        aria-label={lang === 'ar' ? 'خدمات واصل' : 'Wasel services'}
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-100 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden ${page === 'home' ? 'hidden' : ''}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setShowServices(false)
            event.currentTarget
              .querySelector<HTMLButtonElement>('[aria-controls=mobile-services]')
              ?.focus()
          }
        }}
      >
        {showServices && (
          <div
            id="mobile-services"
            className="glass wasel-rise pointer-events-auto mb-2 grid max-h-[55vh] grid-cols-2 gap-2 overflow-y-auto rounded-3xl p-3"
          >
            {NAV_ITEMS.filter((n) => !['home', 'bus', 'network', 'trips'].includes(n.id))
              .sort((a, b) => {
                const priority: Partial<Record<Page, number>> = {
                  ride: 0,
                  package: 1,
                  wallet: 2,
                  driver: 3,
                  notifications: 4,
                  profile: 5,
                  find: 6,
                  safety: 7,
                }
                return (priority[a.id] ?? 99) - (priority[b.id] ?? 99)
              })
              .map((n) => (
                <button
                  key={n.id}
                  type="button"
                  aria-current={page === n.id ? 'page' : undefined}
                  className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-3 text-start text-sm aria-[current=page]:border-wasel-cyan/50 aria-[current=page]:text-wasel-cyan"
                  onClick={() => navigate(n.id)}
                >
                  {n.icon}
                  {t[n.labelKey]}
                </button>
              ))}
          </div>
        )}
        <div className="glass pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 items-end rounded-[1.75rem] px-1.5 pt-2 pb-1.5 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]">
          {(['home', 'bus', 'network', 'trips'] as Page[]).map((id) => {
            const n = NAV_ITEMS.find((item) => item.id === id)!
            const active = page === id
            const center = id === 'network'
            const label = id === 'trips' ? (lang === 'ar' ? 'رحلاتي' : 'Trips') : t[n.labelKey]
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold ${center ? 'order-3 -mt-7' : ''} ${active ? 'text-wasel-cyan' : 'text-[#C3D7E6]'}`}
                style={{
                  order: ({ home: 1, bus: 2, network: 3, trips: 4 } as Record<string, number>)[id],
                }}
              >
                {center ? (
                  <span
                    className={`grid size-14 place-items-center rounded-full border-4 border-wasel-bg bg-linear-to-br from-wasel-cyan to-wasel-lime text-wasel-bg shadow-[0_10px_30px_-4px_rgba(22,199,242,0.8)] ${active ? 'ring-2 ring-white/60' : ''}`}
                  >
                    <NetworkIcon size={26} />
                  </span>
                ) : (
                  n.icon
                )}
                <span>{label}</span>
                {active && !center && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 h-1 w-5 rounded-full bg-wasel-cyan shadow-[0_0_10px_#16C7F2]"
                  />
                )}
              </button>
            )
          })}
          <button
            type="button"
            aria-expanded={showServices}
            aria-controls="mobile-services"
            style={{ order: 5 }}
            className="relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold text-[#C3D7E6]"
            onClick={() => setShowServices((v) => !v)}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
            {lang === 'ar' ? 'المزيد' : 'More'}
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute end-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-[#FF646A] text-[10px] font-bold text-white"
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </div>
  )
}
