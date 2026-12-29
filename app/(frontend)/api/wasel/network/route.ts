import { getWaselPayload } from '@/lib/app-auth'
import { logRouteError } from '@/lib/log'

// Public and identical for every visitor: cache briefly so this unauthenticated endpoint
// (several queries, no rate limit) cannot be used to hammer the database.
const SNAPSHOT_TTL_MS = 10_000
let snapshot: { at: number; body: unknown } | null = null

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

// ── GET /api/wasel/network ─────────────────────────────────────────────────
// Public-safe live network snapshot: only cities, counts and fares are exposed
// (no emails, names, phones or document IDs of other users).
export async function GET() {
  try {
    if (snapshot && Date.now() - snapshot.at < SNAPSHOT_TTL_MS) return json(snapshot.body)
    const payload = await getWaselPayload()

    const [tripsResult, driversResult, packagesResult] = await Promise.all([
      payload.find({
        collection: 'ride-trips',
        overrideAccess: true,
        depth: 0,
        sort: 'departureAt',
        limit: 60,
        where: {
          active: { equals: true },
          departureAt: { greater_than: new Date().toISOString() },
        },
      }),
      payload.find({
        collection: 'users',
        overrideAccess: true,
        depth: 0,
        limit: 100,
        where: { driverOnline: { equals: true } },
      }),
      payload.find({
        collection: 'packages',
        overrideAccess: true,
        depth: 0,
        limit: 40,
        where: {
          and: [{ status: { equals: 'listed' } }, { active: { equals: true } }],
        },
      }),
    ])

    const tripIds = tripsResult.docs.map((trip) => trip.id)
    const seatsBookedByTrip = new Map<number, number>()
    if (tripIds.length) {
      const { docs } = await payload.find({
        collection: 'ride-bookings',
        overrideAccess: true,
        depth: 0,
        limit: 0,
        pagination: false,
        where: { and: [{ trip: { in: tripIds } }, { status: { equals: 'booked' } }] },
      })
      for (const booking of docs) {
        const key = Number(booking.trip)
        seatsBookedByTrip.set(key, (seatsBookedByTrip.get(key) ?? 0) + 1)
      }
    }

    const trips = tripsResult.docs.map((trip) => ({
      origin: trip.origin,
      destination: trip.destination,
      departureAt: trip.departureAt as string,
      seats: trip.seats as number,
      bookedSeats: seatsBookedByTrip.get(trip.id) ?? 0,
      fare: trip.fare as number,
    }))

    const drivers = driversResult.docs
      .map((user) => ((user.homeCity as string | null) ?? '').trim())
      .filter((city) => city.length >= 2)

    const packages = packagesResult.docs.map((pkg) => ({
      fromCity: pkg.fromCity,
      toCity: pkg.toCity,
      weightKg: pkg.weightKg as number,
    }))

    const body = {
      trips,
      driversOnline: driversResult.totalDocs,
      driverCities: Array.from(new Set(drivers)).slice(0, 20),
      packages,
      openPackages: packagesResult.totalDocs,
      activeTrips: tripsResult.totalDocs,
      seatsOpen: trips.reduce((sum, tr) => sum + Math.max(0, tr.seats - tr.bookedSeats), 0),
    }
    snapshot = { at: Date.now(), body }
    return json(body)
  } catch (err) {
    logRouteError('wasel/network', undefined, err)
    return json({ error: 'unavailable' }, 503)
  }
}
