'use client'

import type { FormEvent } from 'react'
import { AuthForm, EmptyState, InputField, SkeletonList } from '@/AppLiveComponents'
import { C, T, txnIcon, type Lang, type WalletBoard } from '@/lib/wasel-client'
import { PageHeader, SectionLabel } from './ShellPrimitives'

export function WalletSection({
  lang,
  walletBoard,
  walletBalance,
  walletError,
  walletPending,
  walletSignup,
  setWalletSignup,
  topupAmt,
  setTopupAmt,
  onAuth,
  onTopUp,
  apiMsg,
  onForgot,
}: {
  lang: Lang
  walletBoard: WalletBoard | null
  walletBalance: number
  walletError: string
  walletPending: boolean
  walletSignup: boolean
  setWalletSignup: (v: boolean) => void
  topupAmt: string
  setTopupAmt: (v: string) => void
  onAuth: (e: FormEvent<HTMLFormElement>) => void
  onTopUp: () => void
  apiMsg: (err: string) => string
  onForgot: (email: string) => Promise<string | null>
}) {
  const t = T[lang]

  return (
    <div>
      <PageHeader
        title={t.wallet}
        subtitle={
          lang === 'ar'
            ? 'أدر رصيدك وتتبع كل معاملة'
            : 'Manage your balance, top up, and track every transaction'
        }
        accent={C.green}
      />

      {!walletBoard && !walletError && <SkeletonList count={2} />}
      {!walletBoard && walletError && (
        <p role="alert" className="mb-4 text-sm text-[#FF646A]">
          {apiMsg(walletError)}
        </p>
      )}

      {walletBoard && !walletBoard.account && (
        <div className="mb-5 rounded-2xl border border-wasel-border bg-wasel-surface p-5">
          <AuthForm
            signup={walletSignup}
            setSignup={setWalletSignup}
            onAuth={onAuth}
            error={walletError}
            apiMsg={apiMsg}
            pending={walletPending}
            lang={lang}
            onForgot={onForgot}
          />
        </div>
      )}

      {walletBoard?.account && (
        <>
          <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-br from-[#0A74C9] via-wasel-cyan to-[#33D7D0] p-6">
            <div
              aria-hidden="true"
              className="absolute -end-10 -top-10 size-40 rounded-full bg-white/5"
            />
            <div className="relative z-10">
              <div className="mb-1.5 text-[10px] font-bold tracking-widest text-white/70">
                {t.balance.toUpperCase()}
              </div>
              <div className="mb-1 font-grotesk text-[42px] leading-none font-bold tracking-tight text-white">
                <bdi>JOD {walletBalance.toFixed(2)}</bdi>
              </div>
              <div className="text-xs text-white/70">Wasel Wallet · {walletBoard.account}</div>
            </div>
          </div>

          <div className="mb-5 rounded-2xl border border-wasel-border bg-wasel-surface p-5">
            <div className="mb-3.5 font-grotesk text-sm font-bold text-wasel-text">{t.topup}</div>
            {walletError && (
              <p role="alert" className="mb-3 text-xs text-wasel-red">
                {apiMsg(walletError)}
              </p>
            )}
            <div className="mb-3.5 flex flex-wrap gap-2">
              {['5', '10', '20', '50'].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setTopupAmt(a)}
                  className={`cursor-pointer rounded-lg border px-4 py-1.5 text-xs font-semibold ${
                    topupAmt === a
                      ? 'border-wasel-cyan/40 bg-wasel-cyan/15 text-wasel-cyan'
                      : 'border-wasel-border bg-wasel-cyan/5 text-wasel-muted'
                  }`}
                >
                  JOD {a}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2.5">
              <div className="min-w-36 flex-1">
                <InputField
                  label={lang === 'ar' ? 'مبلغ مخصص (JOD)' : 'Custom Amount (JOD)'}
                  placeholder="Enter amount"
                  value={topupAmt}
                  onChange={setTopupAmt}
                />
              </div>
              <button
                type="button"
                onClick={onTopUp}
                disabled={walletPending}
                className="min-h-10 cursor-pointer rounded-xl bg-linear-to-br from-wasel-cyan to-[#0A74C9] px-5 py-2 text-sm font-bold whitespace-nowrap text-wasel-bg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {walletPending
                  ? lang === 'ar'
                    ? 'جارٍ...'
                    : 'Processing...'
                  : `${t.topup} via CliQ`}
              </button>
            </div>
          </div>

          <SectionLabel>{lang === 'ar' ? 'آخر المعاملات' : 'Recent Transactions'}</SectionLabel>
          {walletBoard.transactions.length === 0 && (
            <EmptyState
              label={
                lang === 'ar' ? 'لا توجد معاملات بعد' : 'No transactions yet — top up to get started'
              }
            />
          )}
          {walletBoard.transactions.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-wasel-border bg-wasel-surface">
              {walletBoard.transactions.map((txn, i) => (
                <div
                  key={txn.id}
                  className={`flex items-center justify-between px-4.5 py-3 ${
                    i < walletBoard.transactions.length - 1 ? 'border-b border-wasel-border' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex size-8.5 items-center justify-center rounded-lg border text-sm ${
                        txn.amount > 0
                          ? 'border-wasel-green/20 bg-wasel-green/10'
                          : 'border-wasel-border bg-wasel-cyan/10'
                      }`}
                    >
                      {txn.icon ?? txnIcon(txn.kind)}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-wasel-text">{txn.label}</div>
                      <div className="text-[11px] text-wasel-muted">
                        {new Date(txn.createdAt).toLocaleDateString(
                          lang === 'ar' ? 'ar-JO' : 'en-JO',
                        )}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-grotesk text-sm font-bold ${
                      txn.amount > 0 ? 'text-wasel-green' : 'text-wasel-text'
                    }`}
                  >
                    <bdi>
                      {txn.amount > 0 ? '+' : '-'}JOD {Math.abs(txn.amount).toFixed(2)}
                    </bdi>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
