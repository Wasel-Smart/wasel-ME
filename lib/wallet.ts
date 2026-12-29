import { createHmac, timingSafeEqual } from 'node:crypto'
import {
  commitTransaction,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'

// Wallet charging is opt-in (WALLET_CHARGE_ENABLED=1) until real top-ups exist, so riders are never
// charged from a balance they have no way to fill.
export const chargingEnabled = () => process.env.WALLET_CHARGE_ENABLED === '1'

type Kind = 'topup' | 'ride' | 'bus' | 'package' | 'refund' | 'bonus'
type Entry = { amount: number; kind: Kind; label: string; ref?: string; icon?: string }

/**
 * Run `fn` inside a single Payload DB transaction when supported by the adapter.
 * Any thrown error rolls back every write performed with the yielded `txReq`.
 */
export async function withPayloadTransaction<T>(
  payload: Payload,
  fn: (txReq: Partial<PayloadRequest>) => Promise<T>,
): Promise<T> {
  const req: Partial<PayloadRequest> & { payload: Payload } = { payload }
  const started = await initTransaction(req)
  const txReq: Partial<PayloadRequest> = req.transactionID
    ? { transactionID: req.transactionID }
    : {}
  try {
    const result = await fn(txReq)
    if (started) await commitTransaction(req)
    return result
  } catch (err) {
    if (started) await killTransaction(req)
    throw err
  }
}

/** Writes one ledger row; the collection hook applies it to the balance atomically (402 if it would overdraw). */
export async function walletEntry(
  payload: Payload,
  user: { id: unknown },
  entry: Entry,
  context: Record<string, unknown> = {},
  req?: Partial<PayloadRequest>,
) {
  await payload.create({
    collection: 'wallet-transactions',
    overrideAccess: false,
    context: { waselWallet: true, ...context },
    user: { ...user, collection: 'users' } as never,
    req,
    depth: 0,
    data: {
      label: entry.label.slice(0, 120),
      amount: +entry.amount.toFixed(2),
      kind: entry.kind,
      icon: entry.icon,
      ref: entry.ref,
    },
  })
}

/** "ok" | "insufficient" | "skipped" (charging off or free). Other failures throw. */
export async function chargeFare(
  payload: Payload,
  user: { id: unknown },
  fare: number,
  kind: 'ride' | 'bus',
  label: string,
  ref: string,
  req?: Partial<PayloadRequest>,
): Promise<'ok' | 'insufficient' | 'skipped'> {
  if (!chargingEnabled() || !(fare > 0)) return 'skipped'
  try {
    await walletEntry(
      payload,
      user,
      {
        amount: -fare,
        kind,
        label,
        ref,
        icon: kind === 'bus' ? '🚌' : '🚗',
      },
      {},
      req,
    )
    return 'ok'
  } catch (err) {
    if ((err as { status?: number })?.status === 402) return 'insufficient'
    throw err
  }
}

/** Refunds every not-yet-refunded debit whose ref starts with `refPrefix` (e.g. `ride-booking:12:`). No-op if nothing was charged. */
export async function refundIfCharged(
  payload: Payload,
  ownerId: unknown,
  refPrefix: string,
  label: string,
) {
  const owner = Number(ownerId)
  const debits = await payload.find({
    collection: 'wallet-transactions',
    overrideAccess: true,
    depth: 0,
    limit: 20,
    pagination: false,
    where: {
      and: [
        { owner: { equals: owner } },
        { ref: { like: refPrefix } },
        { amount: { less_than: 0 } },
      ],
    },
  })
  for (const debit of debits.docs) {
    if (!debit.ref || !debit.ref.startsWith(refPrefix)) continue
    const done = await payload.find({
      collection: 'wallet-transactions',
      overrideAccess: true,
      depth: 0,
      limit: 1,
      where: { and: [{ owner: { equals: owner } }, { ref: { equals: `refund:${debit.ref}` } }] },
    })
    if (done.docs[0]) continue
    try {
      await walletEntry(
        payload,
        { id: owner },
        {
          amount: Math.abs(Number(debit.amount)),
          kind: 'refund',
          label,
          ref: `refund:${debit.ref}`,
          icon: '↩️',
        },
        // externalId is UNIQUE: if two cancels race past the check above, the second refund is rejected
        // by the database instead of crediting the rider twice.
        { waselExternalId: `refund:${debit.id}` },
      )
    } catch (err) {
      // 400 = unique violation on externalId, i.e. another request already refunded this debit.
      if ((err as { status?: number })?.status === 400) continue
      throw err
    }
  }
}

/**
 * Constant-time HMAC-SHA256 verification for payment-provider webhooks.
 * Supports raw hex or `sha256=<hex>`, and optional timestamp replay protection.
 */
export function verifyPaymentWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | undefined,
  options?: { timestampSec?: number; nowMs?: number; maxSkewSec?: number },
): boolean {
  if (!secret || !signatureHeader) return false
  const normalized = signatureHeader
    .trim()
    .replace(/^sha256=/i, '')
    .toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalized)) return false

  let signedPayload = rawBody
  if (options?.timestampSec !== undefined) {
    const { timestampSec, nowMs = Date.now(), maxSkewSec = 300 } = options
    if (!Number.isFinite(timestampSec)) return false
    if (Math.abs(nowMs / 1000 - timestampSec) > maxSkewSec) return false
    signedPayload = `${Math.trunc(timestampSec)}.${rawBody}`
  }

  const expected = createHmac('sha256', secret).update(signedPayload, 'utf8').digest()
  const actual = Buffer.from(normalized, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/**
 * Idempotent server-side top-up settlement for verified payment webhooks.
 * Duplicate provider event IDs are rejected by the unique `externalId` index and return `'duplicate'`.
 */
export async function creditTopupFromWebhook(
  payload: Payload,
  params: { userId: number; amountJOD: number; externalId: string; method?: string },
): Promise<'credited' | 'duplicate'> {
  const { userId, amountJOD, externalId, method = 'Payment' } = params
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Invalid userId')
  if (!Number.isFinite(amountJOD) || amountJOD <= 0 || amountJOD > 5000)
    throw new Error('Invalid top-up amount')
  const cleanId = externalId.trim()
  if (!cleanId) throw new Error('externalId required')

  try {
    await walletEntry(
      payload,
      { id: userId },
      {
        amount: +amountJOD.toFixed(2),
        kind: 'topup',
        label: `Top-up via ${method.slice(0, 40)}`,
        ref: cleanId.slice(0, 120),
        icon: '💳',
      },
      { waselExternalId: `topup:${cleanId}` },
    )
    return 'credited'
  } catch (err) {
    if ((err as { status?: number })?.status === 400) return 'duplicate'
    throw err
  }
}
