import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHmac } from 'node:crypto'
import { verifyPaymentWebhookSignature } from '@/lib/wallet'

const mockState = vi.hoisted(() => ({
  creditMock: vi.fn(),
  notifyMock: vi.fn(),
  payloadMock: {},
}))

vi.mock('@/lib/app-auth', () => ({
  getWaselPayload: async () => mockState.payloadMock,
}))

vi.mock('@/lib/notify', () => ({
  notifyUser: mockState.notifyMock,
}))

vi.mock('@/lib/wallet', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/wallet')>()
  return {
    ...actual,
    creditTopupFromWebhook: mockState.creditMock,
  }
})

import { POST as webhookPost } from '@/app/(frontend)/api/wasel/wallet/webhook/route'

describe('verifyPaymentWebhookSignature', () => {
  const secret = 'whsec_test_secret_12345'
  const body = JSON.stringify({ eventId: 'evt_1', userId: 42, amountJOD: 15 })

  const sign = (payload: string) =>
    createHmac('sha256', secret).update(payload, 'utf8').digest('hex')

  it('accepts a valid raw hex or sha256= prefixed signature', () => {
    const sig = sign(body)
    expect(verifyPaymentWebhookSignature(body, sig, secret)).toBe(true)
    expect(verifyPaymentWebhookSignature(body, `sha256=${sig}`, secret)).toBe(true)
  })

  it('rejects tampered payloads, wrong secrets, and malformed signatures', () => {
    const sig = sign(body)
    expect(verifyPaymentWebhookSignature(body + ' ', sig, secret)).toBe(false)
    expect(verifyPaymentWebhookSignature(body, sig, 'wrong_secret')).toBe(false)
    expect(verifyPaymentWebhookSignature(body, 'not-hex', secret)).toBe(false)
    expect(verifyPaymentWebhookSignature(body, sig, undefined)).toBe(false)
  })

  it('enforces timestamp replay protection when timestampSec is supplied', () => {
    const nowMs = 1_700_000_000_000
    const ts = 1_700_000_000
    const sig = sign(`${ts}.${body}`)

    expect(verifyPaymentWebhookSignature(body, sig, secret, { timestampSec: ts, nowMs })).toBe(true)
    expect(
      verifyPaymentWebhookSignature(body, sig, secret, {
        timestampSec: ts,
        nowMs: nowMs + 600_000,
      }),
    ).toBe(false)
  })
})

describe('POST /api/wasel/wallet/webhook', () => {
  const prevSecret = process.env.WASEL_PAYMENT_WEBHOOK_SECRET
  const secret = 'whsec_route_test_999'

  beforeEach(() => {
    mockState.creditMock.mockReset()
    mockState.notifyMock.mockReset()
    mockState.notifyMock.mockResolvedValue(undefined)
    process.env.WASEL_PAYMENT_WEBHOOK_SECRET = secret
  })

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.WASEL_PAYMENT_WEBHOOK_SECRET
    else process.env.WASEL_PAYMENT_WEBHOOK_SECRET = prevSecret
  })

  const makeReq = (body: string, signature?: string, timestamp?: string) =>
    new Request('http://localhost/api/wasel/wallet/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(signature ? { 'x-wasel-signature': signature } : {}),
        ...(timestamp ? { 'x-wasel-timestamp': timestamp } : {}),
      },
      body,
    })

  it('fails closed with 503 when WASEL_PAYMENT_WEBHOOK_SECRET is unset', async () => {
    delete process.env.WASEL_PAYMENT_WEBHOOK_SECRET
    const res = await webhookPost(makeReq('{}'))
    expect(res.status).toBe(503)
  })

  it('rejects invalid signatures with 401', async () => {
    const body = JSON.stringify({ eventId: 'evt_1', userId: 7, amountJOD: 10 })
    const res = await webhookPost(makeReq(body, '0'.repeat(64)))
    expect(res.status).toBe(401)
    expect(mockState.creditMock).not.toHaveBeenCalled()
  })

  it('credits once and notifies on valid signature, and skips notification on duplicate', async () => {
    const body = JSON.stringify({ eventId: 'evt_ok_1', userId: 7, amountJOD: 25, method: 'CliQ' })
    const ts = Math.floor(Date.now() / 1000)
    const sig = createHmac('sha256', secret).update(`${ts}.${body}`, 'utf8').digest('hex')

    mockState.creditMock.mockResolvedValueOnce('credited')
    const first = await webhookPost(makeReq(body, `sha256=${sig}`, String(ts)))
    expect(first.status).toBe(200)
    await expect(first.json()).resolves.toEqual({ ok: true, status: 'credited' })
    expect(mockState.creditMock).toHaveBeenCalledWith(mockState.payloadMock, {
      userId: 7,
      amountJOD: 25,
      externalId: 'evt_ok_1',
      method: 'CliQ',
    })
    expect(mockState.notifyMock).toHaveBeenCalledTimes(1)

    mockState.creditMock.mockResolvedValueOnce('duplicate')
    const dup = await webhookPost(makeReq(body, `sha256=${sig}`, String(ts)))
    expect(dup.status).toBe(200)
    await expect(dup.json()).resolves.toEqual({ ok: true, status: 'duplicate' })
    expect(mockState.notifyMock).toHaveBeenCalledTimes(1)
  })
})
