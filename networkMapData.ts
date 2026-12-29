// Seed data and layer config for the regional simulation map (/network).
// Positions and links are schematic. Figures on the map come from the live API.

export const MAP_VIEW = {
  route: '/network#hub=0',
  mode: 'REGIONAL_SIMULATION',
  focusHub: 'Amman',
  camera: '3D',
  layers: { stations: true, corridors: true, roadClosures: true, airRoutes: true },
} as const

export const CORRIDOR_CLUSTERS = [
  ['Istanbul', 'Izmir', 'Ankara', 'Mersin', 'Gaziantep', 'Nicosia'],
  ['Aleppo', 'Damascus', 'Zarqa', 'Amman', 'Tel Aviv', 'Aqaba', 'Tabuk', 'Irbid', "Ma'an", 'Jerash', 'Madaba', 'Karak'],
  ['Cairo', 'Alexandria', 'Suez', 'Sharm', 'Luxor'],
  ['Mosul', 'Erbil', 'Tabriz', 'Baghdad', 'Najaf', 'Tehran', 'Mashhad', 'Isfahan', 'Shiraz'],
  ['Basra', 'Kuwait City', 'Hail', 'Riyadh', 'Dammam', 'Manama', 'Doha', 'Abu Dhabi', 'Dubai', 'Muscat', 'Bandar Abbas'],
  ['Yanbu', 'Medina', 'Mecca', 'Jeddah'],
] as const

export type HubName = (typeof CORRIDOR_CLUSTERS)[number][number]
export const HUB_NAMES: readonly HubName[] = CORRIDOR_CLUSTERS.flatMap((c): readonly HubName[] => c)

/** from, to, curve bend in map pixels (sign picks the side). */
export type Edge = readonly [HubName, HubName, number]

export const CORRIDOR_EDGES: readonly Edge[] = [
  ['Istanbul', 'Ankara', -18], ['Istanbul', 'Ankara', 14], ['Istanbul', 'Mersin', 25], ['Ankara', 'Gaziantep', -20],
  ['Mersin', 'Aleppo', -12], ['Gaziantep', 'Aleppo', 8], ['Mersin', 'Nicosia', 8], ['Nicosia', 'Damascus', 10],
  ['Aleppo', 'Damascus', 10], ['Damascus', 'Amman', 8], ['Zarqa', 'Amman', 3], ['Tel Aviv', 'Amman', 5],
  ['Amman', 'Aqaba', 8], ['Aqaba', 'Tabuk', 6], ['Tabuk', 'Medina', 8], ['Alexandria', 'Amman', -20], ['Alexandria', 'Cairo', 8],
  ['Cairo', 'Suez', 4], ['Suez', 'Amman', 12], ['Suez', 'Sharm', 8], ['Amman', 'Baghdad', 18],
  ['Damascus', 'Baghdad', -14], ['Baghdad', 'Tehran', -15], ['Mosul', 'Tehran', -28], ['Erbil', 'Mosul', 6],
  ['Tabriz', 'Tehran', 10], ['Tabriz', 'Baghdad', -15], ['Mosul', 'Baghdad', 8], ['Baghdad', 'Najaf', 4],
  ['Najaf', 'Basra', 8], ['Basra', 'Kuwait City', 4], ['Kuwait City', 'Dammam', 14], ['Tehran', 'Isfahan', 5],
  ['Isfahan', 'Shiraz', 6], ['Shiraz', 'Bandar Abbas', 16], ['Dammam', 'Manama', 3], ['Manama', 'Doha', 5],
  ['Doha', 'Abu Dhabi', 10], ['Abu Dhabi', 'Dubai', 3], ['Dubai', 'Muscat', 8], ['Riyadh', 'Doha', 18],
  ['Riyadh', 'Hail', 14], ['Riyadh', 'Jeddah', 12], ['Riyadh', 'Mecca', -14], ['Mecca', 'Jeddah', 3],
  ['Mecca', 'Medina', 6], ['Medina', 'Yanbu', 5],
  ['Irbid', 'Jerash', 2], ['Jerash', 'Amman', 2], ['Irbid', 'Zarqa', -3], ['Amman', 'Madaba', 1],
  ['Madaba', 'Karak', 1], ['Karak', "Ma'an", 2], ["Ma'an", 'Aqaba', 3],
]

export const STATION_EDGES: readonly Edge[] = [
  ['Izmir', 'Istanbul', -16], ['Tehran', 'Mashhad', -35], ['Cairo', 'Luxor', -14], ['Riyadh', 'Dammam', -18],
]

export const ROAD_CLOSURES: readonly Edge[] = [
]

export const AIR_ROUTES: readonly Edge[] = [
  ['Istanbul', 'Tehran', -90], ['Istanbul', 'Alexandria', 35], ['Istanbul', 'Cairo', 60],
  ['Alexandria', 'Amman', -75], ['Amman', 'Jeddah', 30], ['Amman', 'Riyadh', 22], ['Hail', 'Amman', -20],
  ['Baghdad', 'Doha', -25], ['Baghdad', 'Abu Dhabi', -45], ['Tehran', 'Basra', 30], ['Isfahan', 'Muscat', -25],
]
