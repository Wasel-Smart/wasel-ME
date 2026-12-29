'use client'
// Live ride/package sub-components — imported by App.tsx and section views.

import { useState, type FormEvent } from 'react'

const PANEL = 'mb-5 rounded-2xl border border-wasel-border bg-wasel-surface p-5'
const FORM_PANEL = 'mb-6 rounded-2xl border border-wasel-lime/15 bg-wasel-surface p-5.5'
const INPUT_CLS =
  'box-border w-full rounded-lg border border-wasel-cyan/15 bg-wasel-bg px-3 py-2 text-xs text-wasel-text outline-none focus:border-wasel-cyan'
const LABEL_CLS = 'mb-1 block text-[10px] font-bold tracking-wider text-wasel-muted/85 uppercase'

/* ─── Skeleton shimmer (styles.css owns the .skeleton animation) ─── */
export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mb-2.5 rounded-xl border border-wasel-cyan/10 bg-wasel-surface px-4 py-3.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={`skeleton h-2.5 rounded-md ${i < rows - 1 ? 'mb-2.5' : ''} ${
            i === 0 ? 'w-[55%]' : i === rows - 1 ? 'w-[35%]' : 'w-[80%]'
          }`}
        />
      ))}
    </div>
  )
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} rows={i % 2 === 0 ? 3 : 2} />
      ))}
    </>
  )
}

/* ─── Rich empty states ─── */
export function EmptyState({
  label,
  icon = '📭',
  hint,
  actionLabel,
  onAction,
}: {
  label: string
  icon?: string
  hint?: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="px-6 pt-11 pb-12 text-center text-xs text-wasel-muted/85">
      <div className="mb-3 text-4xl drop-shadow-[0_4px_12px_rgba(22,199,242,0.3)]">{icon}</div>
      <div className="mb-1.5 text-sm font-bold text-[#C3D7E6]">{label}</div>
      {hint && <div className="mx-auto mb-4 max-w-65 text-xs text-wasel-muted/70">{hint}</div>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="cursor-pointer rounded-xl border border-wasel-cyan/25 bg-wasel-cyan/10 px-5 py-2 text-xs font-bold text-wasel-cyan hover:bg-wasel-cyan/15"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export type Lang = 'en' | 'ar'

export interface LiveTrip {
  id: string
  origin: string
  destination: string
  departureAt: string
  seats: number
  fare: number
  vehicle: string
  notes?: string
  bookedSeats: number
}

export function InputField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <label className={LABEL_CLS}>{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={INPUT_CLS}
      />
    </div>
  )
}

export function AuthForm({
  signup,
  setSignup,
  onAuth,
  error,
  apiMsg,
  pending,
  lang,
  onForgot,
}: {
  signup: boolean
  setSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  error: string
  apiMsg: (e: string) => string
  pending: boolean
  lang: Lang
  onForgot?: (email: string) => Promise<string | null>
}) {
  const ar = lang === 'ar'
  const [forgotMode, setForgotMode] = useState(false)
  const [forgotState, setForgotState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [forgotError, setForgotError] = useState('unavailable')

  const sendForgot = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    if (!email || !onForgot) return
    setForgotState('sending')
    const failure = await onForgot(email)
    setForgotError(failure ?? 'unavailable')
    setForgotState(failure ? 'error' : 'sent')
  }

  if (forgotMode) {
    return (
      <div className={PANEL}>
        <div className="mb-1 text-sm font-bold text-wasel-text">
          {ar ? 'استعادة كلمة المرور' : 'Reset your password'}
        </div>
        {forgotState === 'sent' ? (
          <div
            role="status"
            className="rounded-xl border border-wasel-lime/25 bg-wasel-lime/10 px-4 py-3 text-xs leading-relaxed text-wasel-lime"
          >
            {ar
              ? 'إذا كان هذا البريد مسجلاً لدينا، فقد أرسلنا إليه رابطاً لإعادة تعيين كلمة المرور. ينتهي الرابط خلال ساعة.'
              : "If that email is registered, we've sent it a link to reset your password. The link expires in one hour."}
          </div>
        ) : (
          <form onSubmit={sendForgot} className="mt-2.5 grid gap-2.5">
            <div className="text-xs leading-relaxed text-wasel-muted">
              {ar
                ? 'أدخل بريدك الإلكتروني وسنرسل إليك رابطاً لتعيين كلمة مرور جديدة.'
                : "Enter your email and we'll send you a link to choose a new password."}
            </div>
            {forgotState === 'error' && (
              <p role="alert" className="m-0 text-xs text-[#FF9BA0]">
                {apiMsg(forgotError)}
              </p>
            )}
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              dir="ltr"
              autoComplete="email"
              className={INPUT_CLS}
            />
            <button
              type="submit"
              disabled={forgotState === 'sending'}
              className="cursor-pointer rounded-lg bg-linear-to-br from-wasel-cyan to-[#0A74C9] py-2.5 text-xs font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {forgotState === 'sending'
                ? ar
                  ? 'جارٍ الإرسال...'
                  : 'Sending...'
                : ar
                  ? 'أرسل رابط إعادة التعيين'
                  : 'Send reset link'}
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={() => setForgotMode(false)}
          className="mt-3.5 cursor-pointer bg-transparent p-0 text-xs text-wasel-muted/85 hover:text-wasel-text"
        >
          ← {ar ? 'العودة لتسجيل الدخول' : 'Back to sign in'}
        </button>
      </div>
    )
  }

  return (
    <div className={PANEL}>
      <div className="mb-3.5 text-sm font-bold text-wasel-text">
        {signup
          ? ar
            ? 'إنشاء حساب راكب'
            : 'Create a rider account'
          : ar
            ? 'سجّل الدخول للمتابعة'
            : 'Sign in to continue'}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-xs text-[#FF9BA0]">
          {apiMsg(error)}
        </p>
      )}
      <form onSubmit={onAuth} className="grid gap-2.5">
        <div>
          <label className={LABEL_CLS}>{ar ? 'البريد الإلكتروني' : 'Email'}</label>
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            dir="ltr"
            className={INPUT_CLS}
          />
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label className="block text-[10px] font-bold tracking-wider text-wasel-muted/85 uppercase">
              {ar ? 'كلمة المرور (12–72 حرفاً)' : 'Password (12–72 characters)'}
            </label>
            {!signup && (
              <button
                type="button"
                onClick={() => setForgotMode(true)}
                className="cursor-pointer bg-transparent p-0 text-[11px] text-wasel-cyan hover:underline"
              >
                {ar ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
              </button>
            )}
          </div>
          <input
            name="password"
            type="password"
            required
            minLength={12}
            maxLength={72}
            autoComplete={signup ? 'new-password' : 'current-password'}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex-2 cursor-pointer rounded-lg bg-linear-to-br from-wasel-cyan to-[#0A74C9] py-2.5 text-xs font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signup ? (ar ? 'إنشاء الحساب' : 'Create account') : ar ? 'تسجيل الدخول' : 'Sign in'}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setSignup(!signup)}
            className="flex-1 cursor-pointer rounded-lg border border-wasel-cyan/15 bg-transparent py-2.5 text-xs text-wasel-muted hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signup ? (ar ? 'لدي حساب' : 'Have account') : ar ? 'إنشاء حساب' : 'Create account'}
          </button>
        </div>
      </form>
    </div>
  )
}

export function RidePostForm({
  lang,
  account,
  pending,
  onPost,
  signup,
  setSignup,
  onAuth,
  error,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  account: string | null
  pending: boolean
  onPost: (data: Record<string, unknown>) => void
  signup: boolean
  setSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  error: string
  apiMsg: (e: string) => string
  onForgot?: (email: string) => Promise<string | null>
}) {
  const ar = lang === 'ar'
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [departureAt, setDepartureAt] = useState('')
  const [seats, setSeats] = useState('2')
  const [fare, setFare] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [notes, setNotes] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    // datetime-local has no timezone: convert in the browser (user's local time) to an absolute ISO instant,
    // otherwise a UTC server stores and shows the departure hours off.
    const departureIso =
      departureAt && !Number.isNaN(Date.parse(departureAt))
        ? new Date(departureAt).toISOString()
        : ''
    onPost({
      origin,
      destination,
      departureAt: departureIso,
      seats: parseInt(seats),
      fare: parseFloat(fare),
      vehicle,
      notes,
    })
  }

  if (!account)
    return (
      <AuthForm
        signup={signup}
        setSignup={setSignup}
        onAuth={onAuth}
        error={error}
        apiMsg={apiMsg}
        pending={pending}
        lang={lang}
        onForgot={onForgot}
      />
    )
  return (
    <div className={FORM_PANEL}>
      <div className="mb-1 text-sm font-bold text-wasel-text">
        {ar ? 'انشر رحلتك' : 'Post Your Ride'}
      </div>
      <div className="mb-4 text-xs text-wasel-muted">
        {ar ? `مسجّل بـ: ${account}` : `Signed in as: ${account}`}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-xs text-[#FF9BA0]">
          {apiMsg(error)}
        </p>
      )}
      <form onSubmit={submit}>
        <div className="mb-3 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
          <InputField
            label={ar ? 'من' : 'From'}
            placeholder={ar ? 'نقطة الانطلاق' : 'Starting point'}
            value={origin}
            onChange={setOrigin}
          />
          <InputField
            label={ar ? 'إلى' : 'To'}
            placeholder={ar ? 'الوجهة' : 'Destination'}
            value={destination}
            onChange={setDestination}
          />
          <div>
            <label className={LABEL_CLS}>{ar ? 'وقت الانطلاق' : 'Departure'}</label>
            <input
              type="datetime-local"
              value={departureAt}
              onChange={(e) => setDepartureAt(e.target.value)}
              className={`${INPUT_CLS} [color-scheme:dark]`}
            />
          </div>
          <InputField
            label={ar ? 'المقاعد' : 'Seats'}
            placeholder="2"
            value={seats}
            onChange={setSeats}
          />
          <InputField
            label={ar ? 'السعر/مقعد (JOD)' : 'Price/Seat (JOD)'}
            placeholder="2.50"
            value={fare}
            onChange={setFare}
          />
          <InputField
            label={ar ? 'السيارة' : 'Vehicle'}
            placeholder={ar ? 'تويوتا كامري' : 'Toyota Camry'}
            value={vehicle}
            onChange={setVehicle}
          />
        </div>
        <InputField
          label={ar ? 'ملاحظات' : 'Notes (optional)'}
          placeholder={ar ? 'تكييف / لا تدخين' : 'A/C, no smoking...'}
          value={notes}
          onChange={setNotes}
        />
        <button
          type="submit"
          disabled={pending}
          className="mt-3.5 cursor-pointer rounded-xl bg-linear-to-br from-wasel-lime to-[#59C83B] px-5.5 py-2.5 text-sm font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {ar ? 'نشر الرحلة' : 'Post Ride'}
        </button>
      </form>
    </div>
  )
}

export function PkgSendForm({
  lang,
  account,
  pending,
  pkgFromVal,
  setPkgFromVal,
  pkgToVal,
  setPkgToVal,
  onSend,
  signup,
  setSignup,
  onAuth,
  error,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  account: string | null
  pending: boolean
  pkgFromVal: string
  setPkgFromVal: (v: string) => void
  pkgToVal: string
  setPkgToVal: (v: string) => void
  onSend: (data: Record<string, unknown>) => void
  signup: boolean
  setSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  error: string
  apiMsg: (e: string) => string
  onForgot?: (email: string) => Promise<string | null>
}) {
  const ar = lang === 'ar'
  const [weightKg, setWeightKg] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [recipientPhone, setRecipientPhone] = useState('')
  const [contents, setContents] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSend({
      fromCity: pkgFromVal,
      toCity: pkgToVal,
      weightKg: parseFloat(weightKg),
      recipientName,
      recipientPhone,
      contents,
    })
  }

  if (!account)
    return (
      <AuthForm
        signup={signup}
        setSignup={setSignup}
        onAuth={onAuth}
        error={error}
        apiMsg={apiMsg}
        pending={pending}
        lang={lang}
        onForgot={onForgot}
      />
    )
  return (
    <div className={FORM_PANEL}>
      <div className="mb-1 text-sm font-bold text-wasel-text">
        {ar ? 'أرسل طرداً' : 'Send a Package'}
      </div>
      <div className="mb-4 text-xs text-wasel-muted">
        {ar ? `مسجّل بـ: ${account}` : `Signed in as: ${account}`}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-xs text-[#FF9BA0]">
          {apiMsg(error)}
        </p>
      )}
      <form onSubmit={submit}>
        <div className="mb-3 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
          <InputField
            label={ar ? 'من' : 'From City'}
            placeholder={ar ? 'عمّان' : 'Amman'}
            value={pkgFromVal}
            onChange={setPkgFromVal}
          />
          <InputField
            label={ar ? 'إلى' : 'To City'}
            placeholder={ar ? 'إربد' : 'Irbid'}
            value={pkgToVal}
            onChange={setPkgToVal}
          />
          <InputField
            label={ar ? 'الوزن (كغ)' : 'Weight (kg)'}
            placeholder="2.5"
            value={weightKg}
            onChange={setWeightKg}
          />
          <InputField
            label={ar ? 'اسم المستلم' : 'Recipient Name'}
            placeholder={ar ? 'أحمد علي' : 'Ahmad Ali'}
            value={recipientName}
            onChange={setRecipientName}
          />
          <InputField
            label={ar ? 'هاتف المستلم' : 'Recipient Phone'}
            placeholder="+962 7X XXX XXXX"
            value={recipientPhone}
            onChange={setRecipientPhone}
          />
          <InputField
            label={ar ? 'محتويات الطرد' : 'Contents'}
            placeholder={ar ? 'وثائق، إلكترونيات' : 'Documents, Electronics'}
            value={contents}
            onChange={setContents}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded-xl bg-linear-to-br from-wasel-lime to-[#59C83B] px-5.5 py-2.5 text-sm font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {ar ? 'ابحث عن مرسل' : 'Find Couriers'}
        </button>
      </form>
    </div>
  )
}

export function LiveRideCard({
  trip,
  booked,
  onBook,
  onCancel,
  pending,
  account,
  color,
  lang,
}: {
  trip: LiveTrip
  booked: boolean
  onBook: () => void
  onCancel?: () => void
  pending: boolean
  account: string | null
  color: string
  lang: Lang
}) {
  const ar = lang === 'ar'
  const availableSeats = trip.seats - trip.bookedSeats
  const date = new Intl.DateTimeFormat(ar ? 'ar-JO' : 'en-JO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Amman',
  })
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-wasel-surface px-4 py-3.5 ${
        booked ? 'border-wasel-green/30' : 'border-wasel-cyan/10'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="flex size-9.5 items-center justify-center rounded-lg border text-base"
          style={{ background: `${color}12`, borderColor: `${color}28` }}
        >
          🚗
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-bold text-wasel-text">{trip.origin}</span>
            <svg
              aria-hidden="true"
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              className="rtl:-scale-x-100"
            >
              <path
                d="M5 12h14M13 6l6 6-6 6"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-sm font-bold text-wasel-text">{trip.destination}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-wasel-muted">
            <span>{date.format(new Date(trip.departureAt))}</span>
            <span>· {trip.vehicle}</span>
            {trip.notes && <span className="text-wasel-muted/80">· {trip.notes}</span>}
            <span className="text-[10px] text-wasel-muted/80">
              {availableSeats} {ar ? 'مقعد متاح' : `seat${availableSeats !== 1 ? 's' : ''} left`}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-grotesk text-base font-bold" style={{ color }}>
          {trip.fare > 0 ? `JOD ${trip.fare.toFixed(2)}` : ar ? 'مجاني' : 'Free'}
        </span>
        <button
          type="button"
          disabled={pending || (!account && !booked) || availableSeats <= 0}
          onClick={onBook}
          className={`min-w-19.5 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold disabled:cursor-not-allowed ${
            pending ? 'opacity-60' : ''
          } ${
            booked
              ? 'border border-wasel-green/25 bg-wasel-green/10 text-wasel-green'
              : availableSeats <= 0
                ? 'bg-wasel-red/10 text-wasel-red'
                : 'text-wasel-bg'
          }`}
          style={
            !booked && availableSeats > 0
              ? {
                  background: `linear-gradient(135deg,${color},${color === '#16C7F2' ? '#0A74C9' : '#59C83B'})`,
                }
              : undefined
          }
        >
          {booked
            ? ar
              ? 'محجوز'
              : 'Booked'
            : availableSeats <= 0
              ? ar
                ? 'مكتمل'
                : 'Full'
              : !account
                ? ar
                  ? 'سجّل الدخول'
                  : 'Sign in'
                : ar
                  ? 'احجز'
                  : 'Book Now'}
        </button>
        {booked && onCancel && (
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-wasel-red/30 bg-wasel-red/10 px-3 py-1.5 text-xs font-bold text-wasel-red disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ar ? 'إلغاء' : 'Cancel'}
          </button>
        )}
      </div>
    </div>
  )
}
