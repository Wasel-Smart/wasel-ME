/**
 * Integration tests: real Payload + real Postgres.
 *
 * These exist because the riskiest logic (access rules, collection hooks, concurrency) cannot be
 * covered by pure unit tests. Every case below guards a bug that was actually found in review.
 *
 * They run only when TEST_DATABASE_URL is set and refuse databases without "test" in the name.
 *
 *   createdb wasel_test
 *   $env:DATABASE_URL = "postgres://wasel:<pw>@127.0.0.1:5432/wasel_test"; npm run payload -- migrate
 *   $env:TEST_DATABASE_URL = "postgres://wasel:<pw>@127.0.0.1:5432/wasel_test"; npm run test:int
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'

const TEST_DB = process.env.TEST_DATABASE_URL

function assertTestDatabase(url: string) {
  let dbName = ''
  try {
    dbName = new URL(url).pathname.replace(/^\//, '')
  } catch {
    throw new Error('TEST_DATABASE_URL is not a valid connection string.')
  }
  if (!/test/i.test(dbName)) {
    throw new Error(
      `Refusing to run integration tests against database "${dbName}": its name must contain "test".`,
    )
  }
}
if (TEST_DB) assertTestDatabase(TEST_DB)

const suite = describe.skipIf(
  !TEST_DB || process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL,
)

const PASSWORD = 'Integration-Test-Pass-1!'
const inOneDay = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

suite('integration: Wasel data layer', () => {
  let payload: Payload
  const stamp = Date.now().toString(36)
  const userIds: number[] = []
  const busDepartureIds: number[] = []
  let counter = 0

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB!
    process.env.PAYLOAD_SECRET ||= 'integration-test-secret-not-for-runtime'
    process.env.FIGMA = '0' // use the standalone (self-hosted) Payload config
    const { default: config } = await import('@/payload.config')
    const { getPayload } = await import('payload')
    payload = await getPayload({ config })
  }, 120_000)

  afterAll(async () => {
    if (!payload) return
    const owned = { in: userIds }
    const quiet = () => undefined
    await payload
      .delete({
        collection: 'package-bookings',
        overrideAccess: true,
        where: { or: [{ courier: owned }, { sender: owned }] },
      })
      .catch(quiet)
    await payload
      .delete({ collection: 'packages', overrideAccess: true, where: { sender: owned } })
      .catch(quiet)
    await payload
      .delete({ collection: 'ride-bookings', overrideAccess: true, where: { rider: owned } })
      .catch(quiet)
    await payload
      .delete({ collection: 'bus-bookings', overrideAccess: true, where: { rider: owned } })
      .catch(quiet)
    if (busDepartureIds.length)
      await payload
        .delete({
          collection: 'bus-departures',
          overrideAccess: true,
          where: { id: { in: busDepartureIds } },
        })
        .catch(quiet)
    await payload
      .delete({ collection: 'ride-trips', overrideAccess: true, where: { poster: owned } })
      .catch(quiet)
    await payload
      .delete({ collection: 'wallet-transactions', overrideAccess: true, where: { owner: owned } })
      .catch(quiet)
    await payload
      .delete({ collection: 'notifications', overrideAccess: true, where: { owner: owned } })
      .catch(quiet)
    await payload
      .delete({ collection: 'users', overrideAccess: true, where: { id: owned } })
      .catch(quiet)
    await (payload.db as unknown as { destroy?: () => Promise<void> }).destroy?.()
  }, 60_000)

  // A signed-in rider, created the same way the signup route creates one.
  async function newUser(label: string) {
    counter += 1
    const doc = await payload.create({
      collection: 'users',
      overrideAccess: false,
      context: { waselSignup: true },
      data: { email: `${label}-${counter}-${stamp}@test.wasel`, password: PASSWORD },
    })
    userIds.push(doc.id)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { ...doc, collection: 'users' } as any
  }

  async function newTrip(driver: unknown, seats: number) {
    return payload.create({
      collection: 'ride-trips',
      overrideAccess: false,
      context: { waselRidePost: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: driver as any,
      depth: 0,
      data: {
        origin: 'Amman',
        destination: 'Irbid',
        departureAt: inOneDay(),
        seats,
        fare: 2,
        vehicle: 'Test car',
        active: true,
      },
    })
  }

  const book = (rider: unknown, tripId: number) =>
    payload.create({
      collection: 'ride-bookings',
      overrideAccess: false,
      context: { waselRideBook: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: rider as any,
      depth: 0,
      draft: true,
      data: { trip: tripId },
    })

  async function newPackage(sender: unknown) {
    return payload.create({
      collection: 'packages',
      overrideAccess: false,
      context: { waselPkgPost: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: sender as any,
      depth: 0,
      draft: true,
      data: {
        fromCity: 'Amman',
        toCity: 'Aqaba',
        weightKg: 1,
        recipientName: 'Test Recipient',
        recipientPhone: '+962790000000',
        contents: 'documents',
        active: true,
      },
    })
  }

  async function newBusDeparture(capacity: number) {
    const departure = await payload.create({
      collection: 'bus-departures',
      overrideAccess: true,
      depth: 0,
      data: {
        serviceCode: `TEST-${stamp}-${counter++}`,
        origin: 'Amman',
        originAr: 'عمان',
        destination: 'Irbid',
        destinationAr: 'إربد',
        departureAt: inOneDay(),
        capacity,
        fare: 2,
        demo: true,
        active: true,
      },
    })
    busDepartureIds.push(departure.id)
    return departure
  }

  const reserveBusSeat = (rider: unknown, departureId: number, seat: number) =>
    payload.create({
      collection: 'bus-bookings',
      overrideAccess: false,
      context: { waselBooking: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: rider as any,
      depth: 0,
      data: { departure: departureId, seat },
    })

  const accept = (courier: unknown, packageId: number) =>
    payload.create({
      collection: 'package-bookings',
      overrideAccess: false,
      context: { waselPkgBook: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: courier as any,
      depth: 0,
      draft: true,
      data: { package: packageId },
    })

  // ── Accounts ────────────────────────────────────────────────────────────
  describe('accounts', () => {
    it('rejects signup that does not come through the signup route', async () => {
      await expect(
        payload.create({
          collection: 'users',
          overrideAccess: false,
          data: { email: `x-${stamp}@test.wasel`, password: PASSWORD },
        }),
      ).rejects.toThrow()
    })
  })

  // ── Ride seats ──────────────────────────────────────────────────────────
  describe('ride bookings', () => {
    it('never oversells a trip under concurrent bookings', async () => {
      const driver = await newUser('driver')
      const riders = await Promise.all([newUser('r1'), newUser('r2'), newUser('r3'), newUser('r4')])
      const trip = await newTrip(driver, 2)

      const results = await Promise.allSettled(riders.map((rider) => book(rider, trip.id)))

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(2)
      const { totalDocs } = await payload.find({
        collection: 'ride-bookings',
        overrideAccess: true,
        depth: 0,
        limit: 0,
        where: { and: [{ trip: { equals: trip.id } }, { status: { equals: 'booked' } }] },
      })
      expect(totalDocs).toBe(2)
    }, 60_000)

    it('lets the same rider book a trip only once', async () => {
      const driver = await newUser('driver')
      const rider = await newUser('solo')
      const trip = await newTrip(driver, 3)
      await book(rider, trip.id)
      await expect(book(rider, trip.id)).rejects.toThrow()
    }, 30_000)

    it('cancel and revive work as system operations, and revive respects capacity', async () => {
      const driver = await newUser('driver')
      const a = await newUser('a')
      const b = await newUser('b')
      const trip = await newTrip(driver, 1)

      const first = await book(a, trip.id)
      await expect(book(b, trip.id)).rejects.toThrow() // trip is full

      // Regression: this update used to throw "Not authorised" from the beforeChange hook.
      await payload.update({
        collection: 'ride-bookings',
        id: first.id,
        overrideAccess: true,
        depth: 0,
        data: { status: 'cancelled' },
      })

      await book(b, trip.id) // the freed seat can be taken again

      // The seat is gone, so reviving the first booking must be refused.
      await expect(
        payload.update({
          collection: 'ride-bookings',
          id: first.id,
          overrideAccess: true,
          depth: 0,
          data: { status: 'booked' },
        }),
      ).rejects.toThrow()
    }, 60_000)
  })

  // ── Bus seats ────────────────────────────────────────────────────────────
  describe('bus bookings', () => {
    it('rejects duplicate seats and duplicate reservations by the same rider', async () => {
      const riders = await Promise.all([newUser('bus-a'), newUser('bus-b')])
      const departure = await newBusDeparture(2)

      const results = await Promise.allSettled(
        riders.map((rider) => reserveBusSeat(rider, departure.id, 1)),
      )
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)

      const rider = await newUser('bus-rebook')
      const rebookingDeparture = await newBusDeparture(2)
      const booking = await reserveBusSeat(rider, rebookingDeparture.id, 2)
      await expect(reserveBusSeat(rider, rebookingDeparture.id, 2)).rejects.toThrow()

      await payload.delete({
        collection: 'bus-bookings',
        id: booking.id,
        overrideAccess: true,
      })
      const replacement = await reserveBusSeat(rider, rebookingDeparture.id, 2)
      expect(replacement.seat).toBe(2)
    }, 60_000)

    it('keeps timestamp/ID cursor ordering stable when many trips share a departure time', async () => {
      const sharedDepartureAt = inOneDay()
      const trips = await Promise.all(
        Array.from({ length: 3 }, (_, index) =>
          payload.create({
            collection: 'ride-trips',
            overrideAccess: false,
            context: { waselRidePost: true },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            user: { id: userIds[0], collection: 'users' } as any,
            depth: 0,
            data: {
              origin: 'Shared time',
              destination: `Destination ${index}`,
              departureAt: sharedDepartureAt,
              seats: 1,
              fare: 1,
              vehicle: 'Test vehicle',
              active: true,
            },
          }),
        ),
      )
      const { dateCursorWhere, makeDateCursor } = await import('@/lib/pagination')
      const sortedTrips = [...trips].sort((a, b) => a.id - b.id)
      const cursor = dateCursorWhere(
        'departureAt',
        makeDateCursor(String(sortedTrips[0].departureAt), sortedTrips[0].id),
        'asc',
      )
      const nextPage = await payload.find({
        collection: 'ride-trips',
        overrideAccess: true,
        depth: 0,
        where: {
          and: [{ origin: { equals: 'Shared time' } }, ...(cursor ? [cursor] : [])],
        },
        sort: ['departureAt', 'id'],
        limit: 2,
      })

      expect(nextPage.docs.map((trip) => trip.id)).toEqual(
        sortedTrips.slice(1).map((trip) => trip.id),
      )
    }, 30_000)

    it('rejects a seat reservation after departure', async () => {
      const rider = await newUser('latebus')
      const departure = await newBusDeparture(2)
      await payload.update({
        collection: 'bus-departures',
        id: departure.id,
        overrideAccess: true,
        depth: 0,
        data: { departureAt: new Date(Date.now() - 60_000).toISOString() },
      })

      await expect(reserveBusSeat(rider, departure.id, 1)).rejects.toThrow()
    }, 30_000)
  })

  // ── Packages ────────────────────────────────────────────────────────────
  describe('packages', () => {
    it('lets exactly one courier accept a package, even when two race', async () => {
      const sender = await newUser('sender')
      const c1 = await newUser('c1')
      const c2 = await newUser('c2')
      const pkg = await newPackage(sender)

      const results = await Promise.allSettled([accept(c1, pkg.id), accept(c2, pkg.id)])

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    }, 30_000)

    it('blocks a courier from taking their own package', async () => {
      const sender = await newUser('selfsender')
      const pkg = await newPackage(sender)
      await expect(accept(sender, pkg.id)).rejects.toThrow()
    }, 30_000)

    it('supports the full status lifecycle as system updates, and refuses late couriers', async () => {
      const sender = await newUser('lifesender')
      const courier = await newUser('lifecourier')
      const late = await newUser('latecomer')
      const pkg = await newPackage(sender)

      await accept(courier, pkg.id)
      // Regression: these updates used to throw "Not authorised" from the packages hook.
      for (const status of ['accepted', 'in_transit', 'delivered'] as const) {
        await payload.update({
          collection: 'packages',
          id: pkg.id,
          overrideAccess: true,
          depth: 0,
          data: { status },
        })
      }
      const done = await payload.findByID({
        collection: 'packages',
        id: pkg.id,
        overrideAccess: true,
        depth: 0,
      })
      expect(done.status).toBe('delivered')

      await expect(accept(late, pkg.id)).rejects.toThrow()
    }, 30_000)

    it('does not expose recipient details to anonymous visitors or other riders', async () => {
      const sender = await newUser('privsender')
      const stranger = await newUser('stranger')
      const pkg = await newPackage(sender)
      const where = { id: { equals: pkg.id } }
      const visible = (user?: unknown) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        payload
          .find({
            collection: 'packages',
            overrideAccess: false,
            user: user as any,
            depth: 0,
            where,
          })
          .then(
            (result) => result.totalDocs,
            () => 0, // a Forbidden error means nothing is exposed either
          )

      expect(await visible(undefined)).toBe(0)
      expect(await visible(stranger)).toBe(0)
      expect(await visible(sender)).toBe(1)
    }, 30_000)
  })

  // ── Wallet ──────────────────────────────────────────────────────────────
  describe('wallet', () => {
    it('keeps the balance exactly equal to the ledger under concurrent credits', async () => {
      const user = await newUser('wallet')
      await Promise.all(
        Array.from({ length: 10 }, () =>
          payload.create({
            collection: 'wallet-transactions',
            overrideAccess: false,
            context: { waselWallet: true },
            user,
            depth: 0,
            data: { label: 'Top-up via test', amount: 1, kind: 'topup' },
          }),
        ),
      )
      const fresh = await payload.findByID({
        collection: 'users',
        id: user.id,
        overrideAccess: true,
        depth: 0,
      })
      expect(Number(fresh.balanceJOD)).toBeCloseTo(10, 2)
    }, 60_000)

    it('cannot be credited without the server-side wallet context', async () => {
      const user = await newUser('nocontext')
      await expect(
        payload.create({
          collection: 'wallet-transactions',
          overrideAccess: false,
          user,
          depth: 0,
          data: { label: 'Free money', amount: 500, kind: 'topup' },
        }),
      ).rejects.toThrow()
    }, 30_000)
  })
})
