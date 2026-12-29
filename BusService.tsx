import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { SkeletonList } from './AppLiveComponents'

type Lang = 'en' | 'ar'
type Ticket = {
  origin: string
  destination: string
  originAr: string
  destinationAr: string
  departureAt: string
  fare: number
  demo?: boolean
}
type Departure = Ticket & { id: string; serviceCode: string; capacity: number; seats: number[] }
type Booking = { id: string; departure: string; seat: number; ticket: Ticket | null }
type Board = { departures: Departure[]; bookings: Booking[]; account: string | null }
const endpoint = '/api/wasel/bus'
const panel = 'glass rounded-3xl p-4 sm:p-5'
const muted = 'text-sm leading-6 text-[#ADC8DC]'
const input =
  'block min-h-12 w-full rounded-xl border border-white/15 bg-wasel-bg/70 px-3 text-base focus:border-wasel-cyan'
const button =
  'min-h-12 cursor-pointer rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-bold transition-colors hover:bg-white/10 disabled:cursor-not-allowed'
const primary = `${button} border-wasel-cyan bg-wasel-cyan text-wasel-bg shadow-[0_10px_26px_-10px_rgba(22,199,242,0.8)] hover:bg-[#6EE3FF] disabled:border-white/15 disabled:bg-wasel-surface-2 disabled:text-wasel-text disabled:shadow-none`

export default function BusService({
  lang,
  view = 'bus',
  openTrips,
  openBus,
}: {
  lang: Lang
  view?: 'bus' | 'trips' | 'profile'
  openTrips: () => void
  openBus: () => void
}) {
  const ar = lang === 'ar'
  const tr = (en: string, arabic: string) => (ar ? arabic : en)
  const [board, setBoard] = useState<Board | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [signup, setSignup] = useState(false)
  const [notice, setNotice] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selection, setSelection] = useState<Record<string, string>>({})
  const [confirmation, setConfirmation] = useState<{ id: string; seat: number } | null>(null)
  const date = new Intl.DateTimeFormat(ar ? 'ar-JO' : 'en-JO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Amman',
  })
  const money = new Intl.NumberFormat(ar ? 'ar-JO' : 'en-JO', {
    style: 'currency',
    currency: 'JOD',
    maximumFractionDigits: 2,
  })
  const origin = (ticket: Ticket) => (ar ? ticket.originAr : ticket.origin)
  const destination = (ticket: Ticket) => (ar ? ticket.destinationAr : ticket.destination)
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(endpoint, { signal, cache: 'no-store' })
    if (!response.ok) throw new Error('unavailable')
    setBoard(await response.json())
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    refresh(controller.signal).catch(() => {
      if (!controller.signal.aborted) setError('unavailable')
    })
    return () => controller.abort()
  }, [refresh])
  const act = async (data: Record<string, unknown>) => {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Wasel-Request': '1' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (response.ok && data.action === 'book')
        setConfirmation({ id: result.id, seat: result.seat })
      if (response.ok && data.action === 'forgot') setNotice('sent')
      else if (response.ok && data.action !== 'logout') setNotice('')
      if (response.ok && data.action === 'logout') {
        setConfirmation(null)
        setBoard(null)
      }
      if (response.ok || result.error === 'seatUnavailable' || result.error === 'signInRequired')
        await refresh()
      if (!response.ok) setError(result.error)
    } catch {
      setError('unavailable')
    } finally {
      setPending(false)
    }
  }
  const credentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    void act({
      action: signup ? 'signup' : 'login',
      email: fields.get('email'),
      password: fields.get('password'),
    })
  }
  const messages: Record<string, string> = {
    unavailable: tr(
      'The booking service is unavailable. Please try again.',
      'خدمة الحجز غير متاحة. حاول مرة أخرى.',
    ),
    credentials: tr(
      'Enter a valid email and a password of 12–72 characters.',
      'أدخل بريدًا صالحًا وكلمة مرور من ١٢ إلى ٧٢ حرفًا.',
    ),
    authFailed: tr(
      'Could not sign in or create the account. Check your details or try again later.',
      'تعذر تسجيل الدخول أو إنشاء الحساب. تحقق من بياناتك أو حاول لاحقًا.',
    ),
    seatUnavailable: tr(
      'That seat or departure is no longer available. Choose another seat.',
      'لم يعد المقعد أو موعد الانطلاق متاحًا. اختر مقعدًا آخر.',
    ),
    signInRequired: tr('Sign in before reserving a seat.', 'سجّل الدخول قبل حجز مقعد.'),
    verifyEmail: tr(
      'Check your inbox and open the verification link we sent, then sign in.',
      'افتح بريدك واضغط رابط التأكيد الذي أرسلناه، ثم سجّل الدخول.',
    ),
    tooManyAttempts: tr(
      'Too many attempts. Please wait a few minutes and try again.',
      'محاولات كثيرة. انتظر بضع دقائق ثم حاول مجدداً.',
    ),
    insufficientFunds: tr(
      'Your wallet balance does not cover this fare.',
      'رصيد محفظتك لا يغطي هذه الأجرة.',
    ),
    tooLate: tr(
      'This departure has already left, so the reservation can no longer be cancelled.',
      'انطلقت هذه الرحلة بالفعل، لذا لا يمكن إلغاء الحجز.',
    ),
  }
  const query = (value: string, ...choices: string[]) =>
    choices.some((choice) => choice.toLowerCase().includes(value.trim().toLowerCase()))
  const departures =
    board?.departures.filter(
      (d) => query(from, d.origin, d.originAr) && query(to, d.destination, d.destinationAr),
    ) ?? []
  return (
    <div className="space-y-4">
      <header>
        <span
          aria-hidden="true"
          className="mb-3 block h-1 w-10 rounded-full bg-wasel-cyan shadow-[0_0_16px_#16C7F2]"
        />
        <h1 className="font-grotesk text-4xl font-bold tracking-tighter sm:text-5xl">
          {view === 'bus'
            ? tr('Bus booking', 'حجز الحافلات')
            : view === 'trips'
              ? tr('My Trips', 'رحلاتي')
              : tr('My account', 'حسابي')}
        </h1>
        <p className={`${muted} mt-1.5 max-w-[60ch]`}>
          {tr('Reservations are saved to your Wasel account.', 'تُحفظ الحجوزات في حساب واصل.')}
        </p>
      </header>
      {confirmation && (
        <div
          className={`${panel} wasel-rise border-wasel-lime/60 shadow-[0_0_0_1px_rgba(199,255,26,0.3),0_20px_50px_-20px_rgba(199,255,26,0.4)]`}
          role="status"
        >
          <p className="font-bold text-wasel-lime">
            {tr('Reservation confirmed', 'تم تأكيد الحجز')} · {tr('Seat', 'المقعد')}{' '}
            {confirmation.seat}
          </p>
          <p className={`${muted} break-all`}>
            {tr('Reference', 'الرقم المرجعي')}: <bdi>{confirmation.id}</bdi>
          </p>
          <button type="button" className={`${button} mt-2`} onClick={openTrips}>
            {tr('View My Trips', 'عرض رحلاتي')}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className={`${panel} text-sm text-[#FF9BA0]`}>
          {messages[error] ?? messages.unavailable}
        </p>
      )}
      {!board && error && (
        <div className={panel}>
          <button
            className={button}
            onClick={() => {
              setError('')
              refresh().catch(() => setError('unavailable'))
            }}
          >
            {tr('Retry', 'حاول مجددًا')}
          </button>
        </div>
      )}
      {!board && !error && <SkeletonList count={3} />}
      {board && !board.account && (
        <section className={panel}>
          <h2 className="text-lg font-bold">
            {signup
              ? tr('Create a rider account', 'إنشاء حساب راكب')
              : tr('Sign in to reserve a seat', 'سجّل الدخول لحجز مقعد')}
          </h2>
          <form onSubmit={credentials} className="mt-3 grid items-end gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              {tr('Email', 'البريد الإلكتروني')}
              <input
                name="email"
                dir="ltr"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                className={`mt-1 ${input}`}
              />
            </label>
            <label className="text-sm font-semibold">
              {tr('Password (12–72 characters)', 'كلمة المرور (١٢–٧٢ حرفًا)')}
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete={signup ? 'new-password' : 'current-password'}
                className={`mt-1 ${input}`}
              />
            </label>
            <button disabled={pending} className={primary}>
              {signup ? tr('Create account', 'إنشاء الحساب') : tr('Sign in', 'تسجيل الدخول')}
            </button>
            <button
              type="button"
              disabled={pending}
              className={button}
              onClick={() => {
                setSignup(!signup)
                setError('')
              }}
            >
              {signup
                ? tr('Use an existing account', 'استخدام حساب موجود')
                : tr('Create an account', 'إنشاء حساب')}
            </button>
            <button
              type="button"
              disabled={pending}
              className={button}
              onClick={(event) => {
                const fields = new FormData(event.currentTarget.form ?? undefined)
                const email = String(fields.get('email') ?? '').trim()
                if (email) void act({ action: 'forgot', email })
                else setNotice('needEmail')
              }}
            >
              {tr('Email me a reset link', 'أرسل لي رابط استعادة')}
            </button>
          </form>
          {notice && (
            <p
              role="status"
              className={`${notice === 'needEmail' ? 'text-[#FF9BA0]' : 'text-wasel-lime'} mt-3 text-sm font-semibold`}
            >
              {notice === 'needEmail'
                ? tr('Type your email first.', 'اكتب بريدك الإلكتروني أولاً.')
                : tr(
                    'If that account exists, a reset link is on its way.',
                    'إن كان الحساب موجوداً فقد أُرسل رابط الاستعادة.',
                  )}
            </p>
          )}
        </section>
      )}
      {board?.account && view === 'profile' && (
        <section className={panel}>
          <p className="break-all">
            <bdi>{board.account}</bdi>
          </p>
          <button
            className={`${button} mt-3`}
            disabled={pending}
            onClick={() => void act({ action: 'logout' })}
          >
            {tr('Sign out', 'تسجيل الخروج')}
          </button>
        </section>
      )}
      {board && view === 'bus' && (
        <>
          <section
            aria-label={tr('Find departures', 'البحث عن مواعيد الانطلاق')}
            className={`${panel} grid gap-3 sm:grid-cols-2`}
          >
            <label className="text-sm font-semibold">
              {tr('From', 'من')}
              <input
                className={`mt-1 ${input}`}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="text-sm font-semibold">
              {tr('To', 'إلى')}
              <input
                className={`mt-1 ${input}`}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </section>
          <h2 className="text-lg font-bold">
            {tr('Upcoming departures', 'مواعيد الانطلاق القادمة')} · {departures.length}
          </h2>
          {!departures.length && (
            <p className={muted}>
              {tr('No matching departures are available.', 'لا تتوفر رحلات مطابقة.')}
            </p>
          )}
          {departures.map((d) => {
            const own = board.bookings.find((b) => b.departure === d.id)
            const selected = d.seats.includes(Number(selection[d.id])) ? selection[d.id] : ''
            const dur = d.seats.length / d.capacity
            return (
              <article key={d.id} className="glass wasel-rise relative overflow-hidden rounded-3xl">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-wasel-cyan to-wasel-lime"
                />
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold tracking-widest text-wasel-cyan">
                      {d.serviceCode}
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <p className="font-grotesk text-xl leading-tight font-bold sm:text-2xl">
                      {origin(d)}
                    </p>
                    <span aria-hidden="true" className="flex items-center gap-1 text-wasel-lime">
                      <span className="size-2 rounded-full border-2 border-wasel-cyan" />
                      <span className="w-8 border-t-2 border-dashed border-wasel-cyan/60 sm:w-16" />
                      <svg
                        viewBox="0 0 24 24"
                        className="size-5 rtl:-scale-x-100"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          d="M4 16V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10M4 16h16M4 10h16"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="w-8 border-t-2 border-dashed border-wasel-cyan/60 sm:w-16" />
                      <span className="size-2 rounded-full bg-wasel-lime" />
                    </span>
                    <p className="text-end font-grotesk text-xl leading-tight font-bold sm:text-2xl">
                      {destination(d)}
                    </p>
                  </div>
                </div>
                <div className="relative border-t-2 border-dashed border-white/15 p-4 sm:p-5">
                  <span
                    aria-hidden="true"
                    className="absolute -start-3 -top-3 size-6 rounded-full bg-wasel-bg"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -end-3 -top-3 size-6 rounded-full bg-wasel-bg"
                  />
                  <dl className="grid grid-cols-3 gap-3 text-sm">
                    <div>
                      <dt className="text-[#ADC8DC]">{tr('Departs', 'الانطلاق')}</dt>
                      <dd className="font-bold">{date.format(new Date(d.departureAt))}</dd>
                    </div>
                    <div>
                      <dt className="text-[#ADC8DC]">{tr('Fare', 'الأجرة')}</dt>
                      <dd className="font-grotesk text-lg font-bold text-wasel-lime">
                        {money.format(d.fare)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#ADC8DC]">{tr('Seats left', 'المقاعد المتبقية')}</dt>
                      <dd className="font-bold">
                        {d.seats.length}
                        <span className="text-[#ADC8DC]"> / {d.capacity}</span>
                      </dd>
                    </div>
                  </dl>
                  <div
                    aria-hidden="true"
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"
                  >
                    <div
                      className={`h-full rounded-full ${dur < 0.25 ? 'bg-[#FF9BA0]' : 'bg-linear-to-r from-wasel-cyan to-wasel-lime'}`}
                      style={{ width: `${dur * 100}%` }}
                    />
                  </div>
                  {own ? (
                    <button
                      className={`${button} mt-4 w-full border-wasel-lime/50 text-wasel-lime sm:w-auto`}
                      onClick={openTrips}
                    >
                      {tr('Reserved · Seat', 'محجوز · المقعد')} {own.seat}
                    </button>
                  ) : d.seats.length > 0 ? (
                    <div className="mt-4 flex flex-wrap items-end gap-2">
                      <label className="min-w-32 flex-1 text-sm font-semibold">
                        {tr('Seat number', 'رقم المقعد')}
                        <select
                          className={`mt-1 ${input}`}
                          value={selected}
                          onChange={(e) => setSelection({ ...selection, [d.id]: e.target.value })}
                        >
                          <option value="">{tr('Choose a seat', 'اختر مقعدًا')}</option>
                          {d.seats.map((seat) => (
                            <option key={seat} value={seat}>
                              {seat}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className={primary}
                        disabled={pending || !selected || !board.account}
                        onClick={() =>
                          void act({ action: 'book', departure: d.id, seat: Number(selected) })
                        }
                      >
                        {tr('Reserve seat', 'احجز المقعد')}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm font-bold text-[#FF9BA0]">
                      {tr('Sold out', 'نفدت المقاعد')}
                    </p>
                  )}
                </div>
              </article>
            )
          })}
        </>
      )}
      {board?.account && view === 'trips' && (
        <section className={`${panel} space-y-3`}>
          <button className={primary} onClick={openBus}>
            {tr('Find a bus', 'ابحث عن حافلة')}
          </button>
          {!board.bookings.length && (
            <p className={muted}>{tr('No saved reservations yet.', 'لا توجد حجوزات محفوظة بعد.')}</p>
          )}
          {board.bookings.map((b) => (
            <article key={b.id} className="border-t border-wasel-border pt-3">
              {b.ticket && (
                <>
                  <h2 className="font-bold">
                    {origin(b.ticket)} {ar ? '←' : '→'} {destination(b.ticket)}
                  </h2>
                  <p className={muted}>
                    {date.format(new Date(b.ticket.departureAt))} · {money.format(b.ticket.fare)}
                  </p>
                </>
              )}
              <p className="text-sm font-bold text-wasel-lime">
                {tr('Reserved · Seat', 'محجوز · المقعد')} {b.seat}
              </p>
              <p className={`${muted} break-all`}>
                {tr('Reference', 'الرقم المرجعي')}: <bdi>{b.id}</bdi>
              </p>
              {b.ticket && Date.parse(b.ticket.departureAt) > Date.now() && (
                <button
                  className={`${button} mt-2`}
                  disabled={pending}
                  onClick={() => {
                    if (
                      window.confirm(
                        tr(
                          'Cancel this reservation? Any fare charged will be refunded.',
                          'إلغاء هذا الحجز؟ ستُعاد الأجرة إن تم خصمها.',
                        ),
                      )
                    )
                      void act({ action: 'cancel', bookingId: b.id })
                  }}
                >
                  {tr('Cancel reservation', 'إلغاء الحجز')}
                </button>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
