// Fixed-window rate limiting for auth endpoints.
//
// - In-memory buckets always work (single container, tests).
// - When UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set, counters live in Redis so limits
//   hold across instances and deploys. If Redis is unreachable we fail open to the in-memory bucket.
// - The client IP is only trusted when TRUST_PROXY=1 (i.e. the app sits behind exactly one reverse
//   proxy that appends the real address). Otherwise X-Forwarded-For is attacker-controlled, so we
//   ignore it and rely on per-identity limits.

import { createHash } from 'node:crypto'

type Bucket = { count: number; resetAt: number }
type Verdict = { ok: boolean; retryAfterSec: number }

const buckets = new Map<string, Bucket>()
const WINDOW_MS = 10 * 60 * 1000

function sweep(now: number) {
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key)
}

export function checkRateLimit(key: string, limit: number, windowMs: number): Verdict {
  const now = Date.now()
  if (buckets.size > 10_000) sweep(now)
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfterSec: 0 }
  }
  bucket.count += 1
  if (bucket.count > limit)
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) }
  return { ok: true, retryAfterSec: 0 }
}

function clientIp(request: Request): string | null {
  if (process.env.TRUST_PROXY !== '1') return null
  const parts = request.headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  // Right-most entry = the address our proxy actually saw; the left-most is client-supplied.
  return parts?.[parts.length - 1] || request.headers.get('x-real-ip') || null
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 32)

function keysFor(request: Request, action: string, identity: string) {
  const ip = clientIp(request)
  const id = hash(identity.toLowerCase())
  const keys: { key: string; limit: number }[] = []
  if (ip) keys.push({ key: `auth:ip:${action}:${ip}`, limit: 20 })
  keys.push({ key: `auth:id:${action}:${ip ?? '-'}:${id}`, limit: 5 })
  // Per-identity cap regardless of IP: blunts distributed guessing against one account.
  keys.push({ key: `auth:id-global:${action}:${id}`, limit: 15 })
  return keys
}

function tooMany(retryAfterSec: number) {
  return Response.json(
    { error: 'tooManyAttempts' },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSec), 'Cache-Control': 'private, no-store' },
    },
  )
}

/** Synchronous, in-memory only. Returns a 429 Response when the caller must be rejected, else null. */
export function enforceAuthRateLimit(
  request: Request,
  action: string,
  identity: string,
): Response | null {
  let worst: Verdict = { ok: true, retryAfterSec: 0 }
  for (const { key, limit } of keysFor(request, action, identity)) {
    const verdict = checkRateLimit(key, limit, WINDOW_MS)
    if (!verdict.ok && (worst.ok || verdict.retryAfterSec > worst.retryAfterSec)) worst = verdict
  }
  return worst.ok ? null : tooMany(worst.retryAfterSec)
}

async function sharedCheck(key: string, limit: number): Promise<Verdict | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['PEXPIRE', key, String(WINDOW_MS), 'NX'],
        ['PTTL', key],
      ]),
      signal: AbortSignal.timeout(1500),
    })
    if (!res.ok) return null
    const out = (await res.json()) as { result?: number }[]
    const count = Number(out[0]?.result)
    const ttlMs = Number(out[2]?.result)
    if (!Number.isFinite(count)) return null
    return count > limit
      ? {
          ok: false,
          retryAfterSec: Math.max(
            1,
            Math.ceil((Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : WINDOW_MS) / 1000),
          ),
        }
      : { ok: true, retryAfterSec: 0 }
  } catch {
    return null
  }
}

/** Preferred entry point for routes: shared (Redis) counters when configured, memory otherwise. */
export async function enforceAuthRateLimitShared(
  request: Request,
  action: string,
  identity: string,
): Promise<Response | null> {
  if (!process.env.UPSTASH_REDIS_REST_URL) return enforceAuthRateLimit(request, action, identity)
  let worst: Verdict = { ok: true, retryAfterSec: 0 }
  for (const { key, limit } of keysFor(request, action, identity)) {
    const verdict = (await sharedCheck(key, limit)) ?? checkRateLimit(key, limit, WINDOW_MS)
    if (!verdict.ok && (worst.ok || verdict.retryAfterSec > worst.retryAfterSec)) worst = verdict
  }
  return worst.ok ? null : tooMany(worst.retryAfterSec)
}

// Test hook: clear state between unit tests.
export function __resetRateLimits() {
  buckets.clear()
}
