/**
 * Integration tests for the cancel routes when a refund fails partway.
 *
 * Calls the real route handlers against real Payload + Postgres. Only the signed-in session
 * (no Next.js cookies here) and, on demand, refundIfCharged are replaced.
 * Opt-in through TEST_DATABASE_URL, like wasel-flows.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { refundIfCharged, walletEntry } from '@/lib/wallet'

const session = vi.hoisted(() => ({ user: null as unknown }))

vi.mock('@/lib/app-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/app-auth')>()
  return { ...actual, appAuth: { currentUser: async () => session.user } }
})

vi.mock('@/lib/wallet', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/wallet')>()
  return { ...actual, refundIfCharged: vi.fn(actual.refundIfCharged) }
})

const TEST_DB = process.env.TEST_DATABASE_URL
if (TEST_DB && !/test/i.test(new URL(TEST_DB).pathname))
  throw new Error('Refusing to run integration tests: the database name must contain "test".')
if (TEST_DB && process.env.DATABASE_URL !== TEST_DB)
  throw new Error(
    'TEST_DATABASE_URL must equal DATABASE_URL so tests cannot target another database.',
  )

const failNextRefund = () =>
  vi.mocked(refundIfCharged).mockRejectedValueOnce(new Error('forced refund failure'))

describe.skipIf(!TEST_DB || process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL)(
  'integration: refunds that fail partway',
  () => {
    let payload: Payload
    let ride: typeof import('@/app/(frontend)/api/wasel/ride/route')
    let bus: typeof import('@/app/(frontend)/api/wasel/bus/route')
    const stamp = Date.now().toString(36)
    const userIds: number[] = []
    const departureIds: number[] = []
    const chargingBefore = process.env.WALLET_CHARGE_ENABLED
    let counter = 0

    beforeAll(async () => {
      process.env.DATABASE_URL = TEST_DB!
      process.env.PAYLOAD_SECRET ||= 'integration-test-secret-not-for-runtime'
      process.env.FIGMA = '0'
      process.env.WALLET_CHARGE_ENABLED = '1'
      const { default: config } = await import('@/payload.config')
      const { getPayload } = await import('payload')
      payload = await getPayload({ config })
      ride = await import('@/app/(frontend)/api/wasel/ride/route')
      bus = await import('@/app/(frontend)/api/wasel/bus/route')
    }, 120_000)

    afterAll(async () => {
      if (chargingBefore === undefined) delete process.env.WALLET_CHARGE_ENABLED
      else process.env.WALLET_CHARGE_ENABLED = chargingBefore
      if (!payload) return
      const owned = { in: userIds }
      const targets = [
        ['ride-bookings', { rider: owned }],
        ['bus-bookings', { rider: owned }],
        ['bus-departures', { id: { in: departureIds } }],
        ['ride-trips', { poster: owned }],
        ['wallet-transactions', { owner: owned }],
        ['notifications', { owner: owned }],
        ['users', { id: owned }],
      ] as const
      for (const [collection, where] of targets)
        await payload
          .delete({ collection, overrideAccess: true, where: where as never })
          .catch(() => undefined)
      await (payload.db as unknown as { destroy?: () => Promise<void> }).destroy?.()
    }, 60_000)

    async function newUser(funds = 0) {
      counter += 1
      const doc = await payload.create({
        collection: 'users',
        overrideAccess: false,
        context: { waselSignup: true },
        data: { email: `rf-${counter}-${stamp}@test.wasel`, password: 'Integration-Test-Pass-1!' },
      })
      userIds.push(doc.id)
      const user = { ...doc, collection: 'users' as const }
      if (funds) await walletEntry(payload, user, { amount: funds, kind: 'topup', label: 'Test' })
      return user
    }

    async function newTrip(driver: unknown) {
      return payload.create({
        collection: 'ride-trips',
        overrideAccess: false,
        context: { waselRidePost: true },
        user: driver as never,
        depth: 0,
        data: {
          origin: 'Amman',
          destination: 'Irbid',
          departureAt: new Date(Date.now() + 86_400_000).toISOString(),
          seats: 3,
          fare: 2,
          vehicle: 'Test car',
          active: true,
        },
      })
    }

    async function post(
      route: { POST: (request: Request) => Promise<Response> },
      user: unknown,
      body: Record<string, unknown>,
    ) {
      session.user = user
      const response = await route.POST(
        new Request('http://localhost/api/wasel/test', {
          method: 'POST',
          headers: { 'x-wasel-request': '1', 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
      return { status: response.status, data: (await response.json()) as { id?: number } }
    }

    const balance = async (user: { id: number }) => {
      const doc = await payload.findByID({
        collection: 'users',
        id: user.id,
        overrideAccess: true,
        depth: 0,
      })
      return Number(doc.balanceJOD)
    }

    const refunds = async (user: { id: number }) => {
      const found = await payload.find({
        collection: 'wallet-transactions',
        overrideAccess: true,
        depth: 0,
        where: { and: [{ owner: { equals: user.id } }, { kind: { equals: 'refund' } }] },
      })
      return found.totalDocs
    }

    const bookingStatus = async (id: number) =>
      (await payload.findByID({ collection: 'ride-bookings', id, overrideAccess: true, depth: 0 }))
        .status

    it('rider cancel: keeps the booking on failure, refunds exactly once on retry', async () => {
      const driver = await newUser()
      const rider = await newUser(10)
      const trip = await newTrip(driver)
      const booked = await post(ride, rider, { action: 'book', tripId: trip.id })
      expect(booked.status).toBe(201)
      const bookingId = booked.data.id!
      expect(await balance(rider)).toBeCloseTo(8, 2)

      const cancel = { action: 'cancelBooking', bookingId }
      failNextRefund()
      expect((await post(ride, rider, cancel)).status).toBe(503)
      expect(await bookingStatus(bookingId)).toBe('booked')
      expect(await balance(rider)).toBeCloseTo(8, 2)

      expect((await post(ride, rider, cancel)).status).toBe(200)
      expect((await post(ride, rider, cancel)).status).toBe(200) // repeating is harmless
      expect(await bookingStatus(bookingId)).toBe('cancelled')
      expect(await balance(rider)).toBeCloseTo(10, 2)
      expect(await refunds(rider)).toBe(1)
    }, 60_000)

    it('trip cancel: reopens after a partial failure and finishes on retry', async () => {
      const driver = await newUser()
      const riders = [await newUser(10), await newUser(10)]
      const trip = await newTrip(driver)
      for (const rider of riders)
        expect((await post(ride, rider, { action: 'book', tripId: trip.id })).status).toBe(201)

      // The first refund goes through, the second one fails.
      const real = await vi.importActual<typeof import('@/lib/wallet')>('@/lib/wallet')
      vi.mocked(refundIfCharged)
        .mockImplementationOnce(real.refundIfCharged)
        .mockRejectedValueOnce(new Error('forced refund failure'))

      const cancel = { action: 'cancelTrip', tripId: trip.id }
      const isActive = async () =>
        (
          await payload.findByID({
            collection: 'ride-trips',
            id: trip.id,
            overrideAccess: true,
            depth: 0,
          })
        ).active

      expect((await post(ride, driver, cancel)).status).toBe(503)
      expect(await isActive()).toBe(true)
      expect((await refunds(riders[0])) + (await refunds(riders[1]))).toBe(1)

      expect((await post(ride, driver, cancel)).status).toBe(200)
      expect(await isActive()).toBe(false)
      for (const rider of riders) {
        expect(await refunds(rider)).toBe(1)
        expect(await balance(rider)).toBeCloseTo(10, 2)
      }
    }, 60_000)

    it('rebooking without funds leaves the old booking cancelled and charges nothing', async () => {
      const driver = await newUser()
      const rider = await newUser(2)
      const trip = await newTrip(driver)
      const book = { action: 'book', tripId: trip.id }
      const bookingId = (await post(ride, rider, book)).data.id!
      await post(ride, rider, { action: 'cancelBooking', bookingId })
      await walletEntry(payload, rider, { amount: -2, kind: 'ride', label: 'Spent elsewhere' })

      expect((await post(ride, rider, book)).status).toBe(402)
      expect(await bookingStatus(bookingId)).toBe('cancelled')
      expect(await balance(rider)).toBeCloseTo(0, 2)
    }, 60_000)

    it('bus cancel: keeps the ticket on failure, refunds exactly once on retry', async () => {
      const rider = await newUser(10)
      const departure = await payload.create({
        collection: 'bus-departures',
        overrideAccess: true,
        depth: 0,
        data: {
          serviceCode: `RF-${stamp}`,
          origin: 'Amman',
          originAr: 'عمان',
          destination: 'Irbid',
          destinationAr: 'إربد',
          departureAt: new Date(Date.now() + 86_400_000).toISOString(),
          capacity: 4,
          fare: 2,
          demo: true,
          active: true,
        },
      })
      departureIds.push(departure.id)
      const booked = await post(bus, rider, { action: 'book', departure: departure.id, seat: 1 })
      expect(booked.status).toBe(201)
      const cancel = { action: 'cancel', bookingId: booked.data.id }

      failNextRefund()
      expect((await post(bus, rider, cancel)).status).toBe(503)
      expect(await balance(rider)).toBeCloseTo(8, 2)

      // The retry succeeding also proves the ticket was still there.
      expect((await post(bus, rider, cancel)).status).toBe(200)
      expect(await balance(rider)).toBeCloseTo(10, 2)
      expect(await refunds(rider)).toBe(1)
    }, 60_000)
  },
)
