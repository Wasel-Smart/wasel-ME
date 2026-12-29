// Hub positions are projected from real lat/lng using Jordan's city-cluster bounding box
// (lat 29.3–32.8, lng 34.85–36.4) onto the SVG 420×302 viewBox (pad=36).
// dx/dy: label offset direction chosen to prevent overlap in the northern cluster.
export const HUBS = [
  { en: 'Amman', ar: 'عمّان', x: 274, y: 92, dx: 0, dy: 18, lat: 31.9539, lng: 35.9106 },
  { en: 'Irbid', ar: 'إربد', x: 261, y: 52, dx: -44, dy: -4, lat: 32.5556, lng: 35.85 },
  { en: 'Zarqa', ar: 'الزرقاء', x: 314, y: 84, dx: 44, dy: 0, lat: 32.0728, lng: 36.0878 },
  { en: 'Jerash', ar: 'جرش', x: 272, y: 70, dx: -44, dy: 0, lat: 32.2823, lng: 35.8997 },
  { en: 'Madaba', ar: 'مادبا', x: 248, y: 107, dx: -46, dy: 0, lat: 31.7161, lng: 35.7937 },
  { en: 'Karak', ar: 'الكرك', x: 228, y: 142, dx: -42, dy: 0, lat: 31.1853, lng: 35.7044 },
  { en: 'Aqaba', ar: 'العقبة', x: 71, y: 251, dx: -40, dy: 0, lat: 29.5321, lng: 35.0063 },
  { en: "Ma'an", ar: 'معان', x: 235, y: 207, dx: 42, dy: 0, lat: 30.1932, lng: 35.7342 },
] as const

// Illustrative corridors, not geographic road geometry or measured travel times.
export const CORRIDORS = [
  { a: 0, b: 2, minutes: 30, capacity: 5 },
  { a: 1, b: 3, minutes: 40, capacity: 5 },
  { a: 3, b: 0, minutes: 42, capacity: 6 },
  { a: 3, b: 2, minutes: 30, capacity: 4 },
  { a: 0, b: 4, minutes: 35, capacity: 5 },
  { a: 4, b: 5, minutes: 75, capacity: 5 },
  { a: 0, b: 5, minutes: 94, capacity: 7 },
  { a: 5, b: 6, minutes: 125, capacity: 7 },
  { a: 5, b: 7, minutes: 85, capacity: 5 },
  { a: 7, b: 6, minutes: 95, capacity: 5 },
  { a: 2, b: 7, minutes: 165, capacity: 8 },
]

// Same values as MEScenario in middleEastModel, so the page and the atlas share one scenario set.
export type Scenario = 'normal' | 'surge' | 'border_closure'
const CLOSED = 0
export const STEP_MINUTES = 30
const START_MINUTE = 7 * 60
const demandPairs = [
  { from: 0, to: 2, passengers: 8, parcels: 4 },
  { from: 1, to: 0, passengers: 7, parcels: 2 },
  { from: 2, to: 0, passengers: 5, parcels: 3 },
  { from: 4, to: 0, passengers: 4, parcels: 1 },
  { from: 0, to: 6, passengers: 3, parcels: 3 },
  { from: 5, to: 7, passengers: 2, parcels: 2 },
  { from: 6, to: 0, passengers: 2, parcels: 2 },
  { from: 3, to: 2, passengers: 2, parcels: 1 },
]

// k-NN regression over a reproducible, synthetic seven-day reference week.
const observations = Array.from({ length: 7 * 48 }, (_, i) => {
  const slot = i % 48
  const weekend = Math.floor(i / 48) >= 5
  const morning = Math.exp(-(((slot - 16) / 4) ** 2))
  const evening = Math.exp(-(((slot - 34) / 5) ** 2))
  return {
    slot,
    weekend,
    passengers:
      (0.35 + morning * 0.8 + evening * 0.7) * (weekend ? 0.75 : 1) + ((i * 29) % 13) / 90,
    parcels: 0.3 + Math.exp(-(((slot - 23) / 10) ** 2)) * 0.85 + ((i * 17) % 11) / 90,
  }
})

function forecastPairs(minute: number, scenario: Scenario) {
  const slot = Math.floor(minute / STEP_MINUTES) % 48
  const weekend = Math.floor(minute / 1440) % 7 >= 5
  const neighbors = observations
    .map((sample) => {
      const gap = Math.abs(slot - sample.slot)
      return { sample, distance: Math.min(gap, 48 - gap) + (weekend === sample.weekend ? 0 : 5) }
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 7)
  const weight = neighbors.reduce((sum, n) => sum + 1 / (1 + n.distance), 0)
  const predict = (kind: 'passengers' | 'parcels') =>
    neighbors.reduce((sum, n) => sum + n.sample[kind] / (1 + n.distance), 0) / weight
  const passengers = predict('passengers') * (scenario === 'surge' ? 1.65 : 1)
  const parcels = predict('parcels') * (scenario === 'surge' ? 1.3 : 1)
  return demandPairs.map((pair) => ({
    ...pair,
    passengers: Math.round(pair.passengers * passengers),
    parcels: Math.round(pair.parcels * parcels),
  }))
}

export function demandForecast(minute: number, scenario: Scenario) {
  return Array.from({ length: 6 }, (_, i) => {
    const time = minute + i * STEP_MINUTES
    return forecastPairs(time, scenario).reduce(
      (sum, pair) => ({
        time,
        passengers: sum.passengers + pair.passengers,
        parcels: sum.parcels + pair.parcels,
      }),
      { time, passengers: 0, parcels: 0 },
    )
  })
}

export function isClosed(index: number, scenario: Scenario) {
  return scenario === 'border_closure' && index === CLOSED
}

function travelTime(index: number, loads: number[]) {
  const edge = CORRIDORS[index]
  return Math.round(edge.minutes * (1 + 0.55 * (loads[index] / edge.capacity) ** 2))
}

export function findRoute(
  from: number,
  to: number,
  scenario: Scenario,
  loads: number[],
  visited: number[] = [],
) {
  const distance = HUBS.map(() => Infinity)
  const previous = HUBS.map(() => -1)
  const remaining = new Set(HUBS.map((_, index) => index))
  for (const hub of visited) remaining.delete(hub)
  distance[from] = 0
  while (remaining.size) {
    const node = [...remaining].reduce((best, next) =>
      distance[next] < distance[best] ? next : best,
    )
    if (!Number.isFinite(distance[node]) || node === to) break
    remaining.delete(node)
    CORRIDORS.forEach((edge, index) => {
      if (isClosed(index, scenario)) return
      const next = edge.a === node ? edge.b : edge.b === node ? edge.a : -1
      if (!remaining.has(next)) return
      const total = distance[node] + travelTime(index, loads)
      if (total < distance[next]) {
        distance[next] = total
        previous[next] = index
      }
    })
  }
  if (!Number.isFinite(distance[to])) return null
  const hubs = [to]
  const edges: number[] = []
  while (hubs[0] !== from) {
    const index = previous[hubs[0]]
    const edge = CORRIDORS[index]
    edges.unshift(index)
    hubs.unshift(edge.a === hubs[0] ? edge.b : edge.a)
  }
  return { hubs, edges, minutes: distance[to] }
}

type Agent = { kind: 'passengers' | 'parcels'; from: number; to: number }
export type Vehicle = {
  id: number
  agents: Agent[]
  edge: number
  departure: number
  nextHub: number
  arrival: number
  visited: number[]
}
export type Simulation = {
  minute: number
  vehicles: Vehicle[]
  waiting: Agent[]
  completed: { passengers: number; parcels: number }
  nextVehicleId: number
  finishedLegs: Vehicle[]
}

export function vehiclePosition(vehicle: Vehicle, minute: number) {
  const from = HUBS[vehicle.visited[vehicle.visited.length - 1]]
  const to = HUBS[vehicle.nextHub]
  const progress = Math.max(
    0,
    Math.min(1, (minute - vehicle.departure) / (vehicle.arrival - vehicle.departure)),
  )
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress }
}

export function corridorLoads(vehicles: Vehicle[]) {
  const loads = CORRIDORS.map(() => 0)
  for (const vehicle of vehicles) loads[vehicle.edge]++
  return loads
}

export function vehicleItinerary(vehicle: Vehicle, scenario: Scenario, loads: number[]) {
  const destination = vehicle.agents[0].to
  const onward = findRoute(vehicle.nextHub, destination, scenario, loads, vehicle.visited)
  const passengers = vehicle.agents.filter((agent) => agent.kind === 'passengers').length
  return {
    destination,
    passengers,
    parcels: vehicle.agents.length - passengers,
    edges: [vehicle.edge, ...(onward?.edges ?? [])],
    hubs: [vehicle.visited[vehicle.visited.length - 1], ...(onward?.hubs ?? [vehicle.nextHub])],
  }
}

export function advance(sim: Simulation, scenario: Scenario): Simulation {
  const minute = sim.minute + STEP_MINUTES
  const vehicles = [...sim.vehicles]
  const waiting = [...sim.waiting]
  const completed = { ...sim.completed }
  const finishedLegs: Vehicle[] = []
  let nextVehicleId = sim.nextVehicleId
  // Process arrivals in chronological order; replan each next leg against current occupancy.
  for (;;) {
    const index = vehicles.reduce(
      (next, vehicle, i) =>
        vehicle.arrival <= minute && (next < 0 || vehicle.arrival < vehicles[next].arrival)
          ? i
          : next,
      -1,
    )
    if (index < 0) break
    const [vehicle] = vehicles.splice(index, 1)
    finishedLegs.push(vehicle)
    const to = vehicle.agents[0].to
    if (vehicle.nextHub === to) {
      for (const agent of vehicle.agents) completed[agent.kind]++
      continue
    }
    const loads = corridorLoads(vehicles)
    const route = findRoute(vehicle.nextHub, to, scenario, loads, vehicle.visited)
    if (!route) {
      for (const agent of vehicle.agents) waiting.push({ ...agent, from: vehicle.nextHub })
      continue
    }
    const edge = route.edges[0]
    vehicles.push({
      ...vehicle,
      edge,
      departure: vehicle.arrival,
      nextHub: route.hubs[1],
      visited: [...vehicle.visited, vehicle.nextHub],
      arrival: vehicle.arrival + travelTime(edge, loads),
    })
  }
  for (const pair of forecastPairs(minute, scenario)) {
    for (const kind of ['passengers', 'parcels'] as const) {
      for (let i = 0; i < pair[kind]; i++) waiting.push({ kind, from: pair.from, to: pair.to })
    }
  }
  const groups = new Map<string, { passengers: Agent[]; parcels: Agent[] }>()
  for (const agent of waiting) {
    const key = `${agent.from}:${agent.to}`
    if (!groups.has(key)) groups.set(key, { passengers: [], parcels: [] })
    groups.get(key)![agent.kind].push(agent)
  }
  const queued: Agent[] = []
  const loads = corridorLoads(vehicles)
  for (const group of groups.values()) {
    const { from, to } = group.passengers[0] ?? group.parcels[0]
    while (group.passengers.length || group.parcels.length) {
      const route = findRoute(from, to, scenario, loads)
      const edge = route?.edges[0]
      if (!route || edge === undefined || loads[edge] >= 2 * CORRIDORS[edge].capacity) {
        queued.push(...group.passengers, ...group.parcels)
        break
      }
      vehicles.push({
        id: nextVehicleId++,
        departure: minute,
        agents: [...group.passengers.splice(0, 4), ...group.parcels.splice(0, 3)],
        edge,
        nextHub: route.hubs[1],
        visited: [from],
        arrival: minute + travelTime(edge, loads),
      })
      loads[edge]++
    }
  }
  return { minute, vehicles, waiting: queued, completed, nextVehicleId, finishedLegs }
}

export function startSimulation(scenario: Scenario): Simulation {
  return advance(
    {
      minute: START_MINUTE - STEP_MINUTES,
      vehicles: [],
      waiting: [],
      completed: { passengers: 0, parcels: 0 },
      nextVehicleId: 0,
      finishedLegs: [],
    },
    scenario,
  )
}
