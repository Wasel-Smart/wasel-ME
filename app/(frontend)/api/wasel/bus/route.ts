import { appAuth, getWaselPayload } from '@/lib/app-auth'
import { handleAuthAction } from '@/lib/auth-actions'
import { isValidId } from '@/lib/validation'
import { logRouteError } from '@/lib/log'
import { notifyUser } from '@/lib/notify'
import { chargeFare, refundIfCharged, withPayloadTransaction } from '@/lib/wallet'

class BusBookingError extends Error {
  constructor(readonly kind: 'seatUnavailable' | 'insufficientFunds') {
    super(kind)
  }
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET() {
  try {
    const [payload, user] = await Promise.all([getWaselPayload(), appAuth.currentUser()])
    const { docs } = await payload.find({
      collection: 'bus-departures',
      overrideAccess: false,
      user: user ?? undefined,
      depth: 0,
      where: { active: { equals: true }, departureAt: { greater_than: new Date().toISOString() } },
      sort: 'departureAt',
      limit: 30,
    })
    // Trusted aggregation in ONE query for every departure (previously one query per departure):
    // only seat numbers are read, never reservation documents or identities.
    const ids = docs.map((doc) => doc.id)
    const takenByDeparture = new Map<number, Set<number>>()
    if (ids.length) {
      const { docs: occupied } = await payload.find({
        collection: 'bus-bookings',
        overrideAccess: true,
        depth: 0,
        limit: 0,
        pagination: false,
        where: { departure: { in: ids } },
        select: { seat: true, departure: true },
      })
      for (const item of occupied) {
        const key = Number(item.departure)
        if (!takenByDeparture.has(key)) takenByDeparture.set(key, new Set())
        takenByDeparture.get(key)!.add(Number(item.seat))
      }
    }
    const departures = docs.map((doc) => {
      const taken = takenByDeparture.get(Number(doc.id)) ?? new Set<number>()
      return {
        ...doc,
        seats: Array.from({ length: doc.capacity }, (_, i) => i + 1).filter(
          (seat) => !taken.has(seat),
        ),
      }
    })
    const history = user
      ? await payload.find({
          collection: 'bus-bookings',
          overrideAccess: false,
          user,
          depth: 0,
          sort: '-createdAt',
          limit: 100,
        })
      : null
    return json({
      departures,
      bookings:
        history?.docs.map(({ id, departure, seat, ticket }) => ({ id, departure, seat, ticket })) ??
        [],
      account: user?.email ?? null,
    })
  } catch (err) {
    logRouteError('wasel/bus', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}

export async function POST(request: Request) {
  // JSON + a custom header requires a cross-origin preflight; this route does not allow CORS.
  if (
    request.headers.get('x-wasel-request') !== '1' ||
    !request.headers.get('content-type')?.startsWith('application/json')
  ) {
    return json({ error: 'invalid' }, 400)
  }
  const text = await request.text()
  if (text.length > 2048) return json({ error: 'invalid' }, 400)
  let body: Record<string, unknown>
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return json({ error: 'invalid' }, 400)
    body = parsed
  } catch {
    return json({ error: 'invalid' }, 400)
  }

  const auth = await handleAuthAction(request, body, 'wasel/bus')
  if (auth) return auth

  // ── Cancel a reservation (rider, only before departure) ──────────────────
  if (body.action === 'cancel') {
    if (!isValidId(body.bookingId)) return json({ error: 'invalid' }, 400)
    try {
      const user = await appAuth.currentUser()
      if (!user) return json({ error: 'signInRequired' }, 401)
      const payload = await getWaselPayload()
      const booking = await payload
        .findByID({
          collection: 'bus-bookings',
          id: Number(body.bookingId),
          overrideAccess: true,
          depth: 0,
        })
        .catch(() => null)
      if (!booking || String(booking.rider) !== String(user.id))
        return json({ error: 'invalid' }, 403)
      const ticket = (booking.ticket ?? {}) as {
        departureAt?: string
        origin?: string
        destination?: string
      }
      if (!ticket.departureAt || Date.parse(ticket.departureAt) <= Date.now())
        return json({ error: 'tooLate' }, 409)
      // Refund first, so a failed refund leaves the booking in place for a retry. Double refunds are
      // blocked by the unique externalId on the ledger.
      await refundIfCharged(
        payload,
        user.id,
        `bus-booking:${booking.id}:`,
        `Refund: Bus ${ticket.origin ?? ''} → ${ticket.destination ?? ''}`,
      )
      // Deleting frees the seat and both unique keys.
      await payload.delete({
        collection: 'bus-bookings',
        id: booking.id,
        overrideAccess: true,
        depth: 0,
      })
      await notifyUser(payload, user.id, {
        title: 'Bus seat cancelled',
        body: 'Your reservation was cancelled and any fare was refunded to your wallet.',
        titleAr: 'تم إلغاء مقعد الباص',
        bodyAr: 'تم إلغاء حجزك وأُعيدت الأجرة إلى محفظتك إن كانت قد خُصمت.',
        icon: '🚌',
        kind: 'bus',
      }).catch(() => {})
      return json({ ok: true })
    } catch (err) {
      logRouteError('wasel/bus', 'cancel', err)
      return json({ error: 'unavailable' }, 503)
    }
  }

  if (
    body.action !== 'book' ||
    !isValidId(body.departure) ||
    typeof body.seat !== 'number' ||
    !Number.isInteger(body.seat) ||
    body.seat < 1 ||
    body.seat > 80
  ) {
    return json({ error: 'invalid' }, 400)
  }
  const departureId = Number(body.departure)
  const seatNumber = body.seat
  try {
    const user = await appAuth.currentUser()
    if (!user) return json({ error: 'signInRequired' }, 401)
    const payload = await getWaselPayload()
    const existing = () =>
      payload.find({
        collection: 'bus-bookings',
        user,
        overrideAccess: false,
        depth: 0,
        limit: 1,
        where: { departure: { equals: departureId } },
      })
    const prior = (await existing()).docs[0]
    if (prior) return json({ id: prior.id, seat: prior.seat })
    let booking: { id: number; seat: number; ticket?: unknown }
    try {
      booking = await withPayloadTransaction(payload, async (txReq) => {
        let created: { id: number; seat: number; ticket?: unknown }
        try {
          created = await payload.create({
            collection: 'bus-bookings',
            user,
            overrideAccess: false,
            context: { waselBooking: true },
            req: txReq,
            depth: 0,
            data: { departure: departureId, seat: seatNumber },
          })
        } catch (err) {
          logRouteError('wasel/bus', 'book', err)
          throw new BusBookingError('seatUnavailable')
        }
        const ticket = (created.ticket ?? {}) as {
          fare?: number
          origin?: string
          destination?: string
        }
        const paid = await chargeFare(
          payload,
          user,
          Number(ticket.fare ?? 0),
          'bus',
          `Bus ${ticket.origin} → ${ticket.destination}`,
          `bus-booking:${created.id}:${Date.now()}`,
          txReq,
        )
        if (paid === 'insufficient') throw new BusBookingError('insufficientFunds')
        return created
      })
    } catch (err) {
      if (err instanceof BusBookingError) {
        if (err.kind === 'insufficientFunds') return json({ error: 'insufficientFunds' }, 402)
        const duplicate = (await existing()).docs[0]
        return duplicate
          ? json({ id: duplicate.id, seat: duplicate.seat })
          : json({ error: 'seatUnavailable' }, 409)
      }
      throw err
    }
    await notifyUser(payload, user.id, {
      title: 'Bus seat booked',
      body: `Seat ${body.seat} is confirmed. Find your ticket under My Trips.`,
      titleAr: 'تم حجز مقعد الباص',
      bodyAr: `تم تأكيد المقعد ${body.seat}. تذكرتك في رحلاتي.`,
      icon: '🚌',
      kind: 'bus',
    }).catch(() => {})
    return json({ id: booking.id, seat: booking.seat }, 201)
  } catch (err) {
    logRouteError('wasel/bus', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}
