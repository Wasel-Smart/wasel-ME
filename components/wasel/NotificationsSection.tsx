'use client'

import type { FormEvent } from 'react'
import { AuthForm, EmptyState, SkeletonList } from '@/AppLiveComponents'
import { C, relTime, T, type Lang, type NotifBoard, type NotifItem } from '@/lib/wasel-client'
import { PageHeader } from './ShellPrimitives'

export function NotificationsSection({
  lang,
  notifBoard,
  notifications,
  unreadCount,
  notifError,
  notifPending,
  notifSignup,
  setNotifSignup,
  onAuth,
  act,
  markAllRead,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  notifBoard: NotifBoard | null
  notifications: NotifItem[]
  unreadCount: number
  notifError: string
  notifPending: boolean
  notifSignup: boolean
  setNotifSignup: (v: boolean) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  act: (body: Record<string, unknown>) => Promise<void>
  markAllRead: () => void
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
}) {
  const t = T[lang]

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <PageHeader
          title={t.notifications}
          subtitle={`${unreadCount} ${lang === 'ar' ? 'غير مقروء' : 'unread'}`}
          accent={C.cyan}
        />
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="cursor-pointer rounded-lg border border-wasel-border bg-wasel-cyan/10 px-3.5 py-1.5 text-xs font-semibold text-wasel-cyan hover:bg-wasel-cyan/15"
          >
            {t.markRead}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {notifBoard && !notifBoard.account && (
          <AuthForm
            signup={notifSignup}
            setSignup={setNotifSignup}
            onAuth={onAuth}
            error={notifError}
            apiMsg={apiMsg}
            pending={notifPending}
            lang={lang}
            onForgot={onForgot}
          />
        )}
        {!notifBoard && !notifError && <SkeletonList count={4} />}
        {notifError && (
          <p role="alert" className="text-sm text-wasel-red">
            {apiMsg(notifError)}
          </p>
        )}
        {notifBoard?.account && notifications.length === 0 && (
          <EmptyState
            icon="🔔"
            label={lang === 'ar' ? 'لا تنبيهات بعد' : 'No alerts yet'}
            hint={
              lang === 'ar'
                ? 'ستظهر هنا الحجوزات والتوصيلات والتعبئات.'
                : 'Bookings, courier matches, and top-ups will appear here.'
            }
          />
        )}
        {notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => {
              if (!n.read) void act({ action: 'read', id: n.id })
            }}
            className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-start transition-colors ${
              n.read
                ? 'border-wasel-border bg-wasel-surface'
                : 'border-wasel-cyan/25 bg-wasel-cyan/6'
            }`}
          >
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-lg border border-wasel-border text-base ${
                n.read ? 'bg-wasel-cyan/5' : 'bg-wasel-cyan/10'
              }`}
            >
              {n.icon ?? '🔔'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex items-center justify-between gap-2">
                <span
                  className={`text-xs ${n.read ? 'font-medium text-wasel-muted' : 'font-bold text-wasel-text'}`}
                >
                  {lang === 'ar' && n.titleAr ? n.titleAr : n.title}
                </span>
                <span className="shrink-0 text-[11px] text-wasel-muted">
                  {relTime(n.createdAt, lang)}
                </span>
              </div>
              <p className="m-0 text-xs leading-relaxed text-wasel-muted">
                {lang === 'ar' && n.bodyAr ? n.bodyAr : n.body}
              </p>
            </div>
            {!n.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-wasel-cyan" />}
          </button>
        ))}
      </div>
    </div>
  )
}
