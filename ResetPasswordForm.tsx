'use client'

import { useState, type FormEvent } from 'react'

const input =
  'block min-h-12 w-full rounded-xl border border-white/15 bg-wasel-bg/70 px-3 text-base focus:border-wasel-cyan'
const button =
  'min-h-12 w-full cursor-pointer rounded-xl border border-wasel-cyan bg-wasel-cyan px-4 text-sm font-bold text-wasel-bg transition-colors hover:bg-[#6EE3FF] disabled:cursor-not-allowed disabled:opacity-60'

type Status = 'idle' | 'pending' | 'done' | 'error'

// Bilingual (EN/AR) on one screen: the visitor arrives from an email link, so there is no language state yet.
const MESSAGES: Record<string, { en: string; ar: string }> = {
  credentials: {
    en: 'Use a password of 12–72 characters.',
    ar: 'استخدم كلمة مرور من ١٢ إلى ٧٢ حرفًا.',
  },
  mismatch: {
    en: 'The two passwords do not match.',
    ar: 'كلمتا المرور غير متطابقتين.',
  },
  resetFailed: {
    en: 'This reset link is invalid or has expired. Request a new one from the sign-in screen.',
    ar: 'رابط إعادة التعيين غير صالح أو منتهي. اطلب رابطًا جديدًا من شاشة تسجيل الدخول.',
  },
  tooManyAttempts: {
    en: 'Too many attempts. Please wait a few minutes and try again.',
    ar: 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مجددًا.',
  },
  unavailable: {
    en: 'The service is unavailable. Please try again.',
    ar: 'الخدمة غير متاحة. حاول مرة أخرى.',
  },
}

export default function ResetPasswordForm({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = String(fields.get('password') ?? '')
    const confirm = String(fields.get('confirm') ?? '')
    if (password !== confirm) {
      setError('mismatch')
      setStatus('error')
      return
    }
    setStatus('pending')
    setError('')
    try {
      const response = await fetch('/api/wasel/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Wasel-Request': '1' },
        body: JSON.stringify({ action: 'reset', token, password }),
      })
      if (response.ok) {
        setStatus('done')
        return
      }
      const result = (await response.json().catch(() => ({}))) as { error?: string }
      setError(result.error && MESSAGES[result.error] ? result.error : 'unavailable')
      setStatus('error')
    } catch {
      setError('unavailable')
      setStatus('error')
    }
  }

  const message = error ? (MESSAGES[error] ?? MESSAGES.unavailable) : null

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <h1 className="font-grotesk text-3xl font-bold tracking-tight">Reset your password</h1>
        <p dir="rtl" className="mt-1 text-lg text-[#ADC8DC]">
          إعادة تعيين كلمة المرور
        </p>

        {!token && (
          <p role="alert" className="mt-4 text-sm text-[#FF9BA0]">
            {MESSAGES.resetFailed.en}
            <br />
            <span dir="rtl">{MESSAGES.resetFailed.ar}</span>
          </p>
        )}

        {token && status === 'done' && (
          <div role="status" className="mt-4 space-y-3">
            <p className="font-bold text-wasel-lime">
              Password updated. You can now sign in.
              <br />
              <span dir="rtl">تم تحديث كلمة المرور. يمكنك الآن تسجيل الدخول.</span>
            </p>
            <a href="/" className={`${button} flex items-center justify-center`}>
              Back to Wasel · العودة إلى واصل
            </a>
          </div>
        )}

        {token && status !== 'done' && (
          <form onSubmit={submit} className="mt-4 grid gap-3">
            {message && (
              <p role="alert" className="text-sm text-[#FF9BA0]">
                {message.en}
                <br />
                <span dir="rtl">{message.ar}</span>
              </p>
            )}
            <label className="text-sm font-semibold">
              New password (12–72 characters) · كلمة المرور الجديدة
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                className={`mt-1 ${input}`}
              />
            </label>
            <label className="text-sm font-semibold">
              Confirm password · تأكيد كلمة المرور
              <input
                name="confirm"
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                className={`mt-1 ${input}`}
              />
            </label>
            <button disabled={status === 'pending'} className={button}>
              {status === 'pending'
                ? 'Saving… · جارٍ الحفظ…'
                : 'Set new password · تعيين كلمة المرور'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}
