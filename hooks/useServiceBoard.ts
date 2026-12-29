'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { waselPost } from '@/lib/wasel-client'

interface UseServiceBoardOptions<TBoard> {
  /** Fetch when enabled; skip network work while disabled. */
  enabled: boolean
  /** Optional polling interval (ms) while `enabled` is true and tab is visible. */
  pollMs?: number
  /** Current session key (e.g. account email or '__anon__') so stale boards reset when auth changes. */
  authKey?: string
  /** Optional transform merging a fresh page 1 response with existing state (e.g. cursor pagination). */
  mergeRefresh?: (current: TBoard | null, incoming: TBoard) => TBoard
  /** Invoked after a login/logout succeeds (e.g. to refresh header profile/notifications). */
  onAuthChange?: () => void
  /** Invoked after any non-auth mutation succeeds (e.g. booking/topup affecting wallet or notifications). */
  onMutate?: () => void
}

/**
 * Shared state, lazy fetching, visibility-aware polling, and auth/action submission
 * for a Wasel service board endpoint.
 */
export function useServiceBoard<TBoard>(endpoint: string, options: UseServiceBoardOptions<TBoard>) {
  const { enabled, pollMs = 0, authKey, mergeRefresh, onAuthChange, onMutate } = options

  const [board, setBoard] = useState<TBoard | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [signup, setSignup] = useState(false)
  const prevAuthRef = useRef<string | undefined>(undefined)

  const mergeRef = useRef(mergeRefresh)
  mergeRef.current = mergeRefresh

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const r = await fetch(endpoint, { signal, cache: 'no-store' })
      if (!r.ok) throw new Error('unavailable')
      const incoming = (await r.json()) as TBoard
      setError('')
      setBoard((current) => (mergeRef.current ? mergeRef.current(current, incoming) : incoming))
      return incoming
    },
    [endpoint],
  )

  // Clear cached board when the signed-in account changes between two known auth states.
  useEffect(() => {
    if (authKey === undefined) return
    if (prevAuthRef.current !== undefined && prevAuthRef.current !== authKey) {
      setBoard(null)
      setError('')
    }
    prevAuthRef.current = authKey
  }, [authKey])

  // Lazy fetch when the board becomes enabled and hasn't loaded yet.
  useEffect(() => {
    if (!enabled || board !== null) return
    const controller = new AbortController()
    refresh(controller.signal).catch(() => {
      if (!controller.signal.aborted) setError('unavailable')
    })
    return () => controller.abort()
  }, [enabled, board, refresh])

  // Visibility-aware polling only while enabled.
  useEffect(() => {
    if (!enabled || pollMs <= 0) return
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      refresh().catch(() => {})
    }
    const timer = window.setInterval(tick, pollMs)
    return () => window.clearInterval(timer)
  }, [enabled, pollMs, refresh])

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      if (pending) return
      setPending(true)
      setError('')
      try {
        const { ok, data } = await waselPost(endpoint, body)
        if (!ok) setError((data.error as string) ?? 'unavailable')
        await refresh()
        if (ok && (body.action === 'login' || body.action === 'logout')) {
          onAuthChange?.()
        } else if (ok) {
          onMutate?.()
        }
      } catch {
        setError('unavailable')
      } finally {
        setPending(false)
      }
    },
    [endpoint, pending, refresh, onAuthChange, onMutate],
  )

  const onCredentials = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      void act({
        action: signup ? 'signup' : 'login',
        email: f.get('email'),
        password: f.get('password'),
      })
    },
    [act, signup],
  )

  return {
    board,
    setBoard,
    error,
    setError,
    pending,
    setPending,
    signup,
    setSignup,
    refresh,
    act,
    onCredentials,
  }
}
