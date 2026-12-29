'use client'

import type { FormEvent } from 'react'
import { AuthForm, InputField, SkeletonList } from '@/AppLiveComponents'
import { C, T, type Lang, type ProfileBoard } from '@/lib/wasel-client'
import { PageHeader, SectionLabel } from './ShellPrimitives'

export function ProfileSection({
  lang,
  profileBoard,
  profileError,
  profilePending,
  profileSignup,
  setProfileSignup,
  pfName,
  setPfName,
  pfPhone,
  setPfPhone,
  pfCity,
  setPfCity,
  pfEmoji,
  setPfEmoji,
  onAuth,
  onSaveProfile,
  onLogoutAll,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  profileBoard: ProfileBoard | null
  profileError: string
  profilePending: boolean
  profileSignup: boolean
  setProfileSignup: (v: boolean) => void
  pfName: string
  setPfName: (v: string) => void
  pfPhone: string
  setPfPhone: (v: string) => void
  pfCity: string
  setPfCity: (v: string) => void
  pfEmoji: string
  setPfEmoji: (v: string) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  onSaveProfile: () => void
  onLogoutAll: () => void
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
}) {
  const t = T[lang]

  return (
    <div>
      <PageHeader
        title={t.profile}
        subtitle={
          lang === 'ar'
            ? 'بياناتك ونشاطك عبر جميع خدمات واصل'
            : 'Your details and activity across every Wasel service'
        }
        accent={C.cyan}
      />
      {profileBoard && !profileBoard.account && (
        <AuthForm
          signup={profileSignup}
          setSignup={setProfileSignup}
          onAuth={onAuth}
          error={profileError}
          apiMsg={apiMsg}
          pending={profilePending}
          lang={lang}
          onForgot={onForgot}
        />
      )}
      {!profileBoard && !profileError && <SkeletonList count={2} />}
      {profileError && (
        <p role="alert" className="mb-4 text-sm text-wasel-red">
          {apiMsg(profileError)}
        </p>
      )}
      {profileBoard?.account && (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-wasel-border bg-wasel-surface p-5.5">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-[#0A74C9] to-wasel-cyan text-3xl">
              {profileBoard.avatarEmoji ?? '🙂'}
            </div>
            <div className="min-w-48 flex-1">
              <div className="font-grotesk text-xl font-bold text-wasel-text">
                {profileBoard.fullName || profileBoard.account}
              </div>
              <div className="mt-0.5 text-xs text-wasel-muted">{profileBoard.account}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {profileBoard.memberSince && (
                  <span className="rounded-full bg-wasel-cyan/10 px-2.5 py-0.5 text-[11px] font-bold text-wasel-cyan">
                    {lang === 'ar' ? 'عضو منذ' : 'Member since'}{' '}
                    {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-JO', {
                      dateStyle: 'medium',
                      timeZone: 'Asia/Amman',
                    }).format(new Date(profileBoard.memberSince))}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    profileBoard.driverOnline
                      ? 'bg-wasel-green/12 text-wasel-green'
                      : 'bg-wasel-muted/10 text-wasel-muted'
                  }`}
                >
                  {profileBoard.driverOnline
                    ? lang === 'ar'
                      ? 'سائق متاح'
                      : 'Driver online'
                    : lang === 'ar'
                      ? 'راكب'
                      : 'Rider'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogoutAll}
              disabled={profilePending}
              className="cursor-pointer rounded-xl border border-wasel-red/30 bg-wasel-red/10 px-5 py-2.5 text-xs font-bold text-wasel-red disabled:cursor-not-allowed disabled:opacity-60"
            >
              {lang === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
            </button>
          </div>

          <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
            {[
              {
                label: lang === 'ar' ? 'رحلات محجوزة' : 'Rides booked',
                value: String(profileBoard.stats.rides),
                colorClass: 'text-wasel-lime',
              },
              {
                label: lang === 'ar' ? 'تذاكر باص' : 'Bus tickets',
                value: String(profileBoard.stats.busTickets),
                colorClass: 'text-wasel-cyan',
              },
              {
                label: lang === 'ar' ? 'طرود مرسلة' : 'Packages sent',
                value: String(profileBoard.stats.packagesSent),
                colorClass: 'text-wasel-amber',
              },
              {
                label: lang === 'ar' ? 'مهام توصيل' : 'Courier jobs',
                value: String(profileBoard.stats.courierJobs),
                colorClass: 'text-wasel-green',
              },
              {
                label: lang === 'ar' ? 'رصيد المحفظة' : 'Wallet balance',
                value: `JOD ${profileBoard.balance.toFixed(2)}`,
                colorClass: 'text-wasel-cyan',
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

          <SectionLabel>{lang === 'ar' ? 'تعديل الملف الشخصي' : 'Edit Profile'}</SectionLabel>
          <div className="rounded-2xl border border-wasel-border bg-wasel-surface p-5">
            <div className="mb-3.5 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
              <InputField
                label={lang === 'ar' ? 'الاسم الكامل' : 'Full name'}
                placeholder={lang === 'ar' ? 'محمد العمد' : 'Mohammad Alomari'}
                value={pfName}
                onChange={setPfName}
              />
              <InputField
                label={lang === 'ar' ? 'الهاتف' : 'Phone'}
                placeholder="+962 7X XXX XXXX"
                value={pfPhone}
                onChange={setPfPhone}
              />
              <InputField
                label={lang === 'ar' ? 'المدينة' : 'Home city'}
                placeholder={lang === 'ar' ? 'عمّان' : 'Amman'}
                value={pfCity}
                onChange={setPfCity}
              />
            </div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider text-wasel-muted uppercase">
                {lang === 'ar' ? 'الرمز' : 'Avatar'}
              </span>
              {['🙂', '🧕', '👨', '👩', '🌟', '🚗'].map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setPfEmoji(e)}
                  className={`size-9.5 cursor-pointer rounded-xl border text-lg ${
                    pfEmoji === e
                      ? 'border-wasel-cyan bg-wasel-cyan/10'
                      : 'border-wasel-border bg-wasel-bg'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onSaveProfile}
              disabled={profilePending}
              className="mt-3.5 cursor-pointer rounded-xl bg-linear-to-br from-wasel-cyan to-[#0A74C9] px-5.5 py-2.5 text-sm font-bold text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {profilePending
                ? lang === 'ar'
                  ? 'جارٍ الحفظ...'
                  : 'Saving...'
                : lang === 'ar'
                  ? 'حفظ التغييرات'
                  : 'Save changes'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
