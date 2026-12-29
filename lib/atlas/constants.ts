// Atlas constants — single source of truth for colors, geometry, perf limits.
// Replaces scattered magic numbers across MiddleEastAtlas.tsx.

export const ATLAS = {
  // ── World space ─────────────────────────────────────────────────────────
  WORLD_W: 1200,
  WORLD_H: 900,
  VIEW_PAD: 40,
  MIN_VIEW_W: 200,
  MIN_VIEW_H: 150,
  DEFAULT_VIEW: { x: 0, y: 0, w: 1200, h: 900 },

  // ── Projection (lat 12–42 N, lng 25–63 E → 1200×900) ──────────────────
  LAT_MIN: 12,
  LAT_MAX: 42,
  LNG_MIN: 25,
  LNG_MAX: 63,
  PROJECT_X: (lng: number) => 40 + ((lng - 25) / 38) * 1120,
  PROJECT_Y: (lat: number) => 40 + ((42 - lat) / 30) * 820,

  // ── Colours ─────────────────────────────────────────────────────────────
  CYAN: '#16C7F2',
  RED: '#FF6B6B',
  BG: '#020D1C',
  PANEL_BG: 'rgba(2,13,28,0.82)',
  PANEL_BORDER: 'rgba(22,199,242,0.3)',
  STAR_COLOR: '#FFD84A',
  SURGE_GLOW: 'rgba(255,167,51,',
  SURGE_FILL: 'rgba(255,167,51,',

  // ── Corridor styles ─────────────────────────────────────────────────────
  CORRIDOR_BASE_WIDTH: 6,
  CORRIDOR_STROKE_WIDTH: 1.8,
  CORRIDOR_AIR_WIDTH: 1.2,
  CORRIDOR_GLOW_ALPHA: '18',
  CORRIDOR_ACTIVE_ALPHA: '70',
  CORRIDOR_CLOSED_ALPHA: '99',
  CORRIDOR_GLOW_ALPHA_CLOSED: '18',

  // ── Bezier bow ──────────────────────────────────────────────────────────
  BOW_DEFAULT: 0.15,
  BOW_AIR: 0.22,

  // ── Hub styles ──────────────────────────────────────────────────────────
  HUB_GLOW_R_OFFSET: 4,
  HUB_INNER_DOT_RATIO: 0.35,
  HUB_STROKE_WIDTH: 1.4,
  HUB_GLOW_STROKE_WIDTH: 1,
  HUB_LABEL_Y_OFFSET: 10,
  HUB_LABEL_PILL_PAD_X: 10,
  HUB_LABEL_PILL_PAD_Y: 6,
  HUB_LABEL_ROUND: 3,
  HUB_LABEL_BG_ALPHA: 0.82,
  HUB_LABEL_STROKE_ALPHA: 0.4,
  HUB_LABEL_TEXT: '#EDF8FF',
  HUB_MIN_FONT: 10,
  HUB_MAX_FONT_SCALE: 1.6,
  HUB_LARGE_R: 8,
  HUB_LARGE_FONT: 12,
  HUB_NORMAL_FONT: 10,
  HUB_SELECTED_RING_OFFSET: 8,
  HUB_SELECTED_STROKE: '#FFFFFF80',
  HUB_SELECTED_STROKE_WIDTH: 1.5,
  HUB_SELECTED_DASH: [4, 3],
  HUB_HOVER_RING_OFFSET: 7,
  HUB_HOVER_STROKE_ALPHA: 'AA',
  HUB_HOVER_STROKE_WIDTH: 1.6,
  HUB_PRESS_FILL_ALPHA: '25',
  HUB_PRESS_RING_OFFSET: 10,
  HUB_BREATH_MIN_DEGREE: 6,
  HUB_BREATH_PHASE_OFFSET: 0.14,
  HUB_BREATH_SPEED: 0.55,
  HUB_BREATH_SEL_ALPHA: 0.5,
  HUB_BREATH_BUSY_ALPHA: 0.28,
  HUB_BUSY_DEGREE: 6,

  // ── Vehicle styles ──────────────────────────────────────────────────────
  VEHICLE_R_ROAD: 3,
  VEHICLE_R_AIR: 3.5,
  VEHICLE_GLOW_RATIO: 2.5,
  VEHICLE_GLOW_ALPHA: '60',
  VEHICLE_GLYPH_FONT_MIN: 7,
  VEHICLE_GLYPH_FONT_SCALE: 10,
  VEHICLE_SIM_LABEL_MIN: 7,
  VEHICLE_SIM_LABEL_SCALE: 7,
  VEHICLE_SIM_LABEL_ZOOM_THRESHOLD: 0.55,
  VEHICLE_SIM_LABEL_Y_OFFSET: 2.2,
  VEHICLE_INITIAL_SPEED: 0.00008,
  VEHICLE_SPEED_VARIANCE: 0.00005,
  VEHICLE_PARCEL_CHANCE: 0.35,
  VEHICLE_COUNT_RATIO: 0.6,
  VEHICLE_COUNT_MIN: 1,
  VEHICLE_PARCEL_GLYPH: '⛵',
  VEHICLE_AIR_GLYPH: '✈',
  VEHICLE_RAIL_GLYPH: '▬',
  VEHICLE_SIM_TEXT_EN: 'SIM',
  VEHICLE_SIM_TEXT_AR: 'محاكاة',

  // ── Animation / timing ──────────────────────────────────────────────────
  FRAME_DT: 0.016, // ~60fps
  STAR_COUNT: 90,
  STAR_A_COEFF: 12.9898,
  STAR_A_MUL: 43758.5453,
  STAR_B_COEFF: 78.233,
  STAR_B_MUL: 12345.6789,
  TWINKLE_SPEED: 1.6,
  TWINKLE_PHASE: 1.7,
  TWINKLE_ALPHA_BASE: 0.1,
  TWINKLE_ALPHA_VAR: 0.16,
  SURGE_SPEED_MUL: 2.2,
  SURGE_PULSE_SPEED: 3.5,
  SURGE_PULSE_BASE: 0.15,
  SURGE_PULSE_VAR: 0.25,
  SURGE_FILL_BASE: 0.07,
  SURGE_FILL_VAR: 0.07,
  SURGE_RING_OFFSET: 12,
  SURGE_RING_PULSE: 10,
  SURGE_TOP_CORRIDORS: 5,
  SURGE_TOP_WIDTH: 3,
  SURGE_TOP_ALPHA: 0.6,
  BREATH_RING_BASE: 6,
  BREATH_RING_VAR: 30,
  FOLLOW_CAM_SMOOTH: 0.07,
  STAR_Y_MAX: 900,
  STAR_X_MAX: 1200,

  // ── Canvas / perf ───────────────────────────────────────────────────────
  MAX_CANVAS_W: 1200,
  MAX_CANVAS_H: 900,
  GRID_STEP: 40,
  GRID_ALPHA: 0.03,
  GRID_WIDTH: 0.8,
  HEAT_RING_BASE: 20,
  HEAT_RING_VAR: 40,
  HEAT_MAX_CONNS: 8,
  HEAT_ALPHA_START: '20',
  COMPASS_X_OFFSET: 30,
  COMPASS_Y_OFFSET: 30,
  COMPASS_R: 14,
  COMPASS_STROKE_WIDTH: 1,
  COMPASS_ALPHA: '60',
  COMPASS_FILL_ALPHA: 0.75,
  COMPASS_N_FONT_SCALE: 7,
  COMPASS_TRIANGLE_SIZE: 4,
  BADGE_Y_OFFSET: 10,
  BADGE_HEIGHT: 20,
  BADGE_PAD_X: 10,
  BADGE_ROUND: 5,
  BADGE_FONT_SCALE: 10,
  BADGE_FILL_ALPHA: 0.6,
  BADGE_TEXT_ALPHA: 0.6,
  TOAST_MS: 2200,
  TICKER_MS: 5200,
  REDUCED_MOTION_QUERY: '(prefers-reduced-motion: reduce)',
  SEARCH_MAX_RESULTS: 8,
  SEARCH_MAX_TOP_HUBS: 10,
  LOCALSTORAGE_KEY: 'wasel.atlas.view',
  DEEP_LINK_HUB_PARAM: 'hub',
  DEEP_LINK_COUNTRY_PARAM: 'c',

  // ── Corridor dash patterns by kind ──────────────────────────────────────
  DASH_CLOSED: [6, 4],
  DASH_AIR: [4, 6],
  DASH_SEA: [3, 5],
  DASH_RAIL: [10, 3],
  DASH_ROAD: [],

  // ── Accessibility ───────────────────────────────────────────────────────
  HUB_HIT_RADIUS_MIN: 20,
  HUB_HIT_RADIUS_OFFSET: 10,
} as const

import type { Country, MEScenario } from '@/middleEastModel'

export type CorridorKind = 'road' | 'air' | 'sea' | 'rail'
export type { Country, MEScenario }

export interface AtlasHub {
  en: string
  ar: string
  x: number
  y: number
  lat: number
  lng: number
  country: Country
  r: number
  kind: string
}

export interface AtlasCorridor {
  a: number
  b: number
  minutes: number
  capacity: number
  kind: CorridorKind
  cross?: boolean
}

export interface AtlasLiveRow {
  trips: number
  seats: number
  parcels: number
}

export interface AtlasViewState {
  hub: number | null
  country: Country | 'all'
  scenario: MEScenario
  kinds: {
    road: boolean
    air: boolean
    sea: boolean
    rail: boolean
    heat: boolean
  }
  favs: number[]
}

export interface AtlasRenderConfig {
  hubs: AtlasHub[]
  corridors: AtlasCorridor[]
  hubDegree: number[]
  lang?: string
  isAr: boolean
  scenario: MEScenario
  filterCountry: Country | 'all'
  selectedHub: number | null
  showRoad: boolean
  showAir: boolean
  showSea: boolean
  showRail: boolean
  showHeat: boolean
  liveCorridors: Map<string, AtlasLiveRow> | null
  favs: number[]
  closedSet: Set<number>
}

export interface AtlasInteraction {
  vb: { x: number; y: number; w: number; h: number }
  zoomTo: (factor: number, anchorX?: number, anchorY?: number) => void
  focusHub: (hi: number) => void
  handleWheel: (e: React.WheelEvent) => void
  handleMouseDown: (e: React.MouseEvent) => void
  handleMouseMove: (e: React.MouseEvent) => void
  handleMouseUp: () => void
  handleTouchStart: (e: React.TouchEvent) => void
  handleTouchMove: (e: React.TouchEvent) => void
  handleTouchEnd: (e: React.TouchEvent) => void
  handleCanvasClick: (e: React.MouseEvent) => void
  handleCanvasKeyDown: (e: React.KeyboardEvent<HTMLCanvasElement>) => void
}
