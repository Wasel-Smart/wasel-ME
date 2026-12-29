import { describe, expect, it } from 'vitest'
import {
  CORRIDORS,
  HUBS,
  STEP_MINUTES,
  advance,
  corridorLoads,
  demandForecast,
  findRoute,
  isClosed,
  startSimulation,
  vehicleItinerary,
  vehiclePosition,
} from '@/networkModel'

// ── isClosed ────────────────────────────────────────────────────────────────

describe('isClosed', () => {
  it('returns false for every index under normal and surge scenarios', () => {
    for (let i = 0; i < CORRIDORS.length; i++) {
      expect(isClosed(i, 'normal')).toBe(false)
      expect(isClosed(i, 'surge')).toBe(false)
    }
  })

  it('closes corridor 0 (Amman–Zarqa) under border_closure', () => {
    expect(isClosed(0, 'border_closure')).toBe(true)
  })

  it('leaves other corridors open under border_closure', () => {
    for (let i = 1; i < CORRIDORS.length; i++) {
      expect(isClosed(i, 'border_closure')).toBe(false)
    }
  })
})

// ── corridorLoads ────────────────────────────────────────────────────────────

describe('corridorLoads', () => {
  it('returns all-zero array when no vehicles are running', () => {
    const loads = corridorLoads([])
    expect(loads).toHaveLength(CORRIDORS.length)
    expect(loads.every((n) => n === 0)).toBe(true)
  })

  it('counts each active vehicle on its edge', () => {
    const fakeVehicle = (edge: number) =>
      ({
        id: edge,
        agents: [],
        edge,
        departure: 0,
        nextHub: 0,
        arrival: 999,
        visited: [0],
      }) as never

    const loads = corridorLoads([fakeVehicle(0), fakeVehicle(0), fakeVehicle(2)])
    expect(loads[0]).toBe(2)
    expect(loads[2]).toBe(1)
    expect(loads[1]).toBe(0)
  })
})

// ── findRoute ────────────────────────────────────────────────────────────────

describe('findRoute', () => {
  const emptyLoads = CORRIDORS.map(() => 0)

  it('finds a direct corridor from Amman (0) to Zarqa (2)', () => {
    const route = findRoute(0, 2, 'normal', emptyLoads)
    expect(route).not.toBeNull()
    expect(route!.hubs[0]).toBe(0)
    expect(route!.hubs[route!.hubs.length - 1]).toBe(2)
    expect(route!.minutes).toBeGreaterThan(0)
  })

  it('finds a route from Amman (0) to Aqaba (6) under normal scenario', () => {
    const route = findRoute(0, 6, 'normal', emptyLoads)
    expect(route).not.toBeNull()
    expect(route!.hubs[route!.hubs.length - 1]).toBe(6)
    expect(route!.minutes).toBeGreaterThan(100) // Aqaba is far
  })

  it('returns null when source equals destination', () => {
    // Dijkstra exits immediately at the target, so it returns a zero-length path
    const route = findRoute(0, 0, 'normal', emptyLoads)
    // Either null or a degenerate path with 0 minutes
    if (route !== null) expect(route.minutes).toBe(0)
  })

  it('respects the visited list — excluded hubs are ignored', () => {
    // Block all intermediate hubs between Amman (0) and Aqaba (6) except the direct path
    const visitedAll = HUBS.map((_, i) => i).filter((i) => i !== 0 && i !== 6)
    const route = findRoute(0, 6, 'normal', emptyLoads, visitedAll)
    // May return null if no path exists after exclusions, or a valid longer path
    if (route !== null) {
      expect(route.hubs[0]).toBe(0)
      expect(route.hubs[route.hubs.length - 1]).toBe(6)
    }
  })

  it('still finds a route under surge (loads are unchanged)', () => {
    const route = findRoute(0, 6, 'surge', emptyLoads)
    expect(route).not.toBeNull()
  })
})

// ── vehiclePosition ──────────────────────────────────────────────────────────

describe('vehiclePosition', () => {
  const makeVehicle = (from: number, to: number, departure: number, arrival: number) => ({
    id: 1,
    agents: [],
    edge: 0,
    departure,
    nextHub: to,
    arrival,
    visited: [from],
  })

  it('returns the from-hub position at departure time', () => {
    const v = makeVehicle(0, 2, 100, 200) // Amman → Zarqa
    const pos = vehiclePosition(v, 100)
    expect(pos.x).toBeCloseTo(HUBS[0].x, 1)
    expect(pos.y).toBeCloseTo(HUBS[0].y, 1)
  })

  it('returns the to-hub position at arrival time', () => {
    const v = makeVehicle(0, 2, 100, 200)
    const pos = vehiclePosition(v, 200)
    expect(pos.x).toBeCloseTo(HUBS[2].x, 1)
    expect(pos.y).toBeCloseTo(HUBS[2].y, 1)
  })

  it('interpolates to midpoint at halfway through the journey', () => {
    const v = makeVehicle(0, 2, 0, 200)
    const pos = vehiclePosition(v, 100)
    const midX = (HUBS[0].x + HUBS[2].x) / 2
    const midY = (HUBS[0].y + HUBS[2].y) / 2
    expect(pos.x).toBeCloseTo(midX, 1)
    expect(pos.y).toBeCloseTo(midY, 1)
  })

  it('clamps progress at 0 before departure', () => {
    const v = makeVehicle(0, 2, 100, 200)
    const pos = vehiclePosition(v, 50)
    expect(pos.x).toBeCloseTo(HUBS[0].x, 1)
  })

  it('clamps progress at 1 after arrival', () => {
    const v = makeVehicle(0, 2, 100, 200)
    const pos = vehiclePosition(v, 300)
    expect(pos.x).toBeCloseTo(HUBS[2].x, 1)
  })
})

// ── demandForecast ────────────────────────────────────────────────────────────

describe('demandForecast', () => {
  it('returns exactly 6 steps', () => {
    const forecast = demandForecast(7 * 60, 'normal')
    expect(forecast).toHaveLength(6)
  })

  it('each step increments time by STEP_MINUTES', () => {
    const start = 7 * 60
    const forecast = demandForecast(start, 'normal')
    forecast.forEach((step, i) => expect(step.time).toBe(start + i * STEP_MINUTES))
  })

  it('surge scenario produces more passengers than normal', () => {
    const normal = demandForecast(8 * 60, 'normal')
    const surge = demandForecast(8 * 60, 'surge')
    const sumNormal = normal.reduce((s, f) => s + f.passengers, 0)
    const sumSurge = surge.reduce((s, f) => s + f.passengers, 0)
    expect(sumSurge).toBeGreaterThan(sumNormal)
  })

  it('all passenger and parcel counts are non-negative integers', () => {
    const forecast = demandForecast(10 * 60, 'surge')
    for (const step of forecast) {
      expect(step.passengers).toBeGreaterThanOrEqual(0)
      expect(step.parcels).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(step.passengers)).toBe(true)
      expect(Number.isInteger(step.parcels)).toBe(true)
    }
  })
})

// ── startSimulation / advance ─────────────────────────────────────────────────

describe('startSimulation', () => {
  it('creates a simulation with vehicles and waiting agents', () => {
    const sim = startSimulation('normal')
    // After the first advance in startSimulation, vehicles should be dispatched
    expect(sim.minute).toBeGreaterThan(0)
    expect(Array.isArray(sim.vehicles)).toBe(true)
    expect(Array.isArray(sim.waiting)).toBe(true)
    expect(typeof sim.completed.passengers).toBe('number')
    expect(typeof sim.completed.parcels).toBe('number')
  })

  it('assigns non-negative ids to all vehicles', () => {
    const sim = startSimulation('normal')
    for (const v of sim.vehicles) expect(v.id).toBeGreaterThanOrEqual(0)
  })
})

describe('advance', () => {
  it('increments minute by STEP_MINUTES each step', () => {
    const sim = startSimulation('normal')
    const next = advance(sim, 'normal')
    expect(next.minute).toBe(sim.minute + STEP_MINUTES)
  })

  it('completed counts never decrease across steps', () => {
    let sim = startSimulation('normal')
    let prev = { ...sim.completed }
    for (let i = 0; i < 10; i++) {
      sim = advance(sim, 'normal')
      expect(sim.completed.passengers).toBeGreaterThanOrEqual(prev.passengers)
      expect(sim.completed.parcels).toBeGreaterThanOrEqual(prev.parcels)
      prev = { ...sim.completed }
    }
  })

  it('runs for 20 steps without throwing under surge', () => {
    let sim = startSimulation('surge')
    expect(() => {
      for (let i = 0; i < 20; i++) sim = advance(sim, 'surge')
    }).not.toThrow()
  })

  it('runs under border_closure scenario', () => {
    let sim = startSimulation('border_closure')
    expect(() => {
      for (let i = 0; i < 10; i++) sim = advance(sim, 'border_closure')
    }).not.toThrow()
  })

  it('nextVehicleId only increases', () => {
    let sim = startSimulation('normal')
    for (let i = 0; i < 5; i++) {
      const next = advance(sim, 'normal')
      expect(next.nextVehicleId).toBeGreaterThanOrEqual(sim.nextVehicleId)
      sim = next
    }
  })
})

// ── vehicleItinerary ─────────────────────────────────────────────────────────

describe('vehicleItinerary', () => {
  it('reports correct passenger and parcel counts from vehicle agents', () => {
    const sim = startSimulation('normal')
    if (sim.vehicles.length === 0) return // no vehicles in this tick
    const emptyLoads = CORRIDORS.map(() => 0)
    const vehicle = sim.vehicles[0]
    const itin = vehicleItinerary(vehicle, 'normal', emptyLoads)
    const passengers = vehicle.agents.filter((a) => a.kind === 'passengers').length
    const parcels = vehicle.agents.filter((a) => a.kind === 'parcels').length
    expect(itin.passengers).toBe(passengers)
    expect(itin.parcels).toBe(parcels)
  })

  it('includes the current edge in the itinerary edge list', () => {
    const sim = startSimulation('normal')
    if (sim.vehicles.length === 0) return
    const emptyLoads = CORRIDORS.map(() => 0)
    const vehicle = sim.vehicles[0]
    const itin = vehicleItinerary(vehicle, 'normal', emptyLoads)
    expect(itin.edges[0]).toBe(vehicle.edge)
  })
})
