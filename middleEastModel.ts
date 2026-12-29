// Middle East Regional Atlas — schematic hub positions projected from approximate city-centre lat/lng
// Bounding box: lat 12–42 N, lng 25–63 E onto SVG 1200×900 viewBox (pad=40)
// px = 40 + (lng-25)/38*1120   py = 40 + (42-lat)/30*820
// Corridors, capacities, and durations are illustrative model inputs, not verified live services.
// Times are approximate scenario values; they are not schedules, traffic estimates, or guarantees.
// Border status, routes, and transport availability can change; verify before travel or shipment.

export type Country =
  | 'JO'
  | 'SA'
  | 'AE'
  | 'QA'
  | 'BH'
  | 'KW'
  | 'OM'
  | 'IQ'
  | 'LB'
  | 'SY'
  | 'PS'
  | 'IL'
  | 'EG'
  | 'TR'
  | 'IR'
  | 'CY'
  | 'YE'

export const COUNTRY_META: Record<Country, { en: string; ar: string; color: string }> = {
  JO: { en: 'Jordan', ar: 'الأردن', color: '#16C7F2' },
  SA: { en: 'Saudi Arabia', ar: 'المملكة العربية السعودية', color: '#C7FF1A' },
  AE: { en: 'UAE', ar: 'الإمارات', color: '#FFD275' },
  QA: { en: 'Qatar', ar: 'قطر', color: '#A78BFA' },
  BH: { en: 'Bahrain', ar: 'البحرين', color: '#F472B6' },
  KW: { en: 'Kuwait', ar: 'الكويت', color: '#34D399' },
  OM: { en: 'Oman', ar: 'عُمان', color: '#FB923C' },
  IQ: { en: 'Iraq', ar: 'العراق', color: '#60A5FA' },
  LB: { en: 'Lebanon', ar: 'لبنان', color: '#F87171' },
  SY: { en: 'Syria', ar: 'سوريا', color: '#A3A3A3' },
  PS: { en: 'Palestine', ar: 'فلسطين', color: '#4ADE80' },
  IL: { en: 'Israel', ar: 'إسرائيل', color: '#E5E7EB' },
  EG: { en: 'Egypt', ar: 'مصر', color: '#FCD34D' },
  TR: { en: 'Turkey', ar: 'تركيا', color: '#F9A8D4' },
  IR: { en: 'Iran', ar: 'إيران', color: '#6EE7B7' },
  CY: { en: 'Cyprus', ar: 'قبرص', color: '#D8B4FE' },
  YE: { en: 'Yemen', ar: 'اليمن', color: '#FCA5A5' },
}

export const ME_HUBS = [
  // ── Jordan ──
  {
    en: 'Amman',
    ar: 'عمّان',
    x: 362,
    y: 315,
    lat: 31.9539,
    lng: 35.9106,
    country: 'JO' as Country,
    r: 7,
    kind: 'city',
  },
  {
    en: 'Irbid',
    ar: 'إربد',
    x: 360,
    y: 298,
    lat: 32.5556,
    lng: 35.85,
    country: 'JO' as Country,
    r: 4,
    kind: 'city',
  },
  {
    en: 'Zarqa',
    ar: 'الزرقاء',
    x: 367,
    y: 311,
    lat: 32.0728,
    lng: 36.0878,
    country: 'JO' as Country,
    r: 4,
    kind: 'city',
  },
  {
    en: 'Aqaba',
    ar: 'العقبة',
    x: 335,
    y: 381,
    lat: 29.5321,
    lng: 35.0063,
    country: 'JO' as Country,
    r: 5,
    kind: 'port',
  },
  {
    en: 'Karak',
    ar: 'الكرك',
    x: 355,
    y: 336,
    lat: 31.1853,
    lng: 35.7044,
    country: 'JO' as Country,
    r: 3,
    kind: 'city',
  },
  // ── Saudi Arabia ──
  {
    en: 'Riyadh',
    ar: 'الرياض',
    x: 679,
    y: 512,
    lat: 24.7136,
    lng: 46.6753,
    country: 'SA' as Country,
    r: 8,
    kind: 'capital',
  },
  {
    en: 'Jeddah',
    ar: 'جدة',
    x: 458,
    y: 601,
    lat: 21.4858,
    lng: 39.1925,
    country: 'SA' as Country,
    r: 7,
    kind: 'port',
  },
  {
    en: 'Mecca',
    ar: 'مكة',
    x: 478,
    y: 603,
    lat: 21.3891,
    lng: 39.8579,
    country: 'SA' as Country,
    r: 6,
    kind: 'city',
  },
  {
    en: 'Medina',
    ar: 'المدينة',
    x: 469,
    y: 518,
    lat: 24.5247,
    lng: 39.5692,
    country: 'SA' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Dammam',
    ar: 'الدمام',
    x: 779,
    y: 466,
    lat: 26.4207,
    lng: 50.0888,
    country: 'SA' as Country,
    r: 6,
    kind: 'port',
  },
  {
    en: 'Tabuk',
    ar: 'تبوك',
    x: 381,
    y: 412,
    lat: 28.3835,
    lng: 36.5662,
    country: 'SA' as Country,
    r: 4,
    kind: 'city',
  },
  {
    en: 'Hail',
    ar: 'حائل',
    x: 533,
    y: 436,
    lat: 27.5114,
    lng: 41.7208,
    country: 'SA' as Country,
    r: 3,
    kind: 'city',
  },
  {
    en: 'Yanbu',
    ar: 'ينبع',
    x: 425,
    y: 530,
    lat: 24.0894,
    lng: 38.0618,
    country: 'SA' as Country,
    r: 4,
    kind: 'port',
  },
  {
    en: 'Abha',
    ar: 'أبها',
    x: 556,
    y: 690,
    lat: 18.2164,
    lng: 42.5053,
    country: 'SA' as Country,
    r: 4,
    kind: 'city',
  },
  // ── UAE ──
  {
    en: 'Dubai',
    ar: 'دبي',
    x: 932,
    y: 499,
    lat: 25.2048,
    lng: 55.2708,
    country: 'AE' as Country,
    r: 8,
    kind: 'hub',
  },
  {
    en: 'Abu Dhabi',
    ar: 'أبوظبي',
    x: 906,
    y: 520,
    lat: 24.4539,
    lng: 54.3773,
    country: 'AE' as Country,
    r: 7,
    kind: 'capital',
  },
  {
    en: 'Sharjah',
    ar: 'الشارقة',
    x: 937,
    y: 495,
    lat: 25.3463,
    lng: 55.4209,
    country: 'AE' as Country,
    r: 4,
    kind: 'city',
  },
  // ── Qatar ──
  {
    en: 'Doha',
    ar: 'الدوحة',
    x: 822,
    y: 497,
    lat: 25.2854,
    lng: 51.531,
    country: 'QA' as Country,
    r: 7,
    kind: 'capital',
  },
  // ── Bahrain ──
  {
    en: 'Manama',
    ar: 'المنامة',
    x: 794,
    y: 471,
    lat: 26.2235,
    lng: 50.5876,
    country: 'BH' as Country,
    r: 5,
    kind: 'capital',
  },
  // ── Kuwait ──
  {
    en: 'Kuwait City',
    ar: 'مدينة الكويت',
    x: 717,
    y: 385,
    lat: 29.3759,
    lng: 47.9774,
    country: 'KW' as Country,
    r: 6,
    kind: 'capital',
  },
  // ── Oman ──
  {
    en: 'Muscat',
    ar: 'مسقط',
    x: 1024,
    y: 543,
    lat: 23.588,
    lng: 58.3829,
    country: 'OM' as Country,
    r: 7,
    kind: 'capital',
  },
  {
    en: 'Salalah',
    ar: 'صلالة',
    x: 897,
    y: 723,
    lat: 17.0151,
    lng: 54.0924,
    country: 'OM' as Country,
    r: 4,
    kind: 'port',
  },
  // ── Iraq ──
  {
    en: 'Baghdad',
    ar: 'بغداد',
    x: 611,
    y: 277,
    lat: 33.3152,
    lng: 44.3661,
    country: 'IQ' as Country,
    r: 8,
    kind: 'capital',
  },
  {
    en: 'Basra',
    ar: 'البصرة',
    x: 711,
    y: 354,
    lat: 30.5085,
    lng: 47.7804,
    country: 'IQ' as Country,
    r: 6,
    kind: 'port',
  },
  {
    en: 'Mosul',
    ar: 'الموصل',
    x: 574,
    y: 195,
    lat: 36.335,
    lng: 43.1189,
    country: 'IQ' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Erbil',
    ar: 'أربيل',
    x: 600,
    y: 199,
    lat: 36.1911,
    lng: 44.0092,
    country: 'IQ' as Country,
    r: 5,
    kind: 'city',
  },
  // ── Lebanon ──
  {
    en: 'Beirut',
    ar: 'بيروت',
    x: 349,
    y: 262,
    lat: 33.8886,
    lng: 35.4955,
    country: 'LB' as Country,
    r: 6,
    kind: 'port',
  },
  // ── Syria ──
  {
    en: 'Damascus',
    ar: 'دمشق',
    x: 373,
    y: 272,
    lat: 33.5102,
    lng: 36.2912,
    country: 'SY' as Country,
    r: 6,
    kind: 'capital',
  },
  {
    en: 'Aleppo',
    ar: 'حلب',
    x: 398,
    y: 198,
    lat: 36.2021,
    lng: 37.1343,
    country: 'SY' as Country,
    r: 5,
    kind: 'city',
  },
  // ── Palestine / Israel ──
  {
    en: 'Jerusalem',
    ar: 'القدس',
    x: 341,
    y: 320,
    lat: 31.7683,
    lng: 35.2137,
    country: 'PS' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Tel Aviv',
    ar: 'تل أبيب',
    x: 328,
    y: 311,
    lat: 32.0853,
    lng: 34.7818,
    country: 'IL' as Country,
    r: 5,
    kind: 'city',
  },
  // ── Egypt ──
  {
    en: 'Cairo',
    ar: 'القاهرة',
    x: 224,
    y: 367,
    lat: 30.0444,
    lng: 31.2357,
    country: 'EG' as Country,
    r: 8,
    kind: 'capital',
  },
  {
    en: 'Alexandria',
    ar: 'الإسكندرية',
    x: 185,
    y: 335,
    lat: 31.2001,
    lng: 29.9187,
    country: 'EG' as Country,
    r: 6,
    kind: 'port',
  },
  {
    en: 'Suez',
    ar: 'السويس',
    x: 263,
    y: 369,
    lat: 29.9668,
    lng: 32.5498,
    country: 'EG' as Country,
    r: 5,
    kind: 'port',
  },
  {
    en: 'Sharm',
    ar: 'شرم الشيخ',
    x: 315,
    y: 425,
    lat: 27.9158,
    lng: 34.3299,
    country: 'EG' as Country,
    r: 4,
    kind: 'hub',
  },
  // ── Turkey ──
  {
    en: 'Istanbul',
    ar: 'إسطنبول',
    x: 157,
    y: 67,
    lat: 41.0082,
    lng: 28.9784,
    country: 'TR' as Country,
    r: 8,
    kind: 'hub',
  },
  {
    en: 'Ankara',
    ar: 'أنقرة',
    x: 272,
    y: 96,
    lat: 39.9334,
    lng: 32.8597,
    country: 'TR' as Country,
    r: 7,
    kind: 'capital',
  },
  {
    en: 'Gaziantep',
    ar: 'غازي عنتاب',
    x: 405,
    y: 175,
    lat: 37.0662,
    lng: 37.3833,
    country: 'TR' as Country,
    r: 4,
    kind: 'city',
  },
  {
    en: 'Mersin',
    ar: 'مرسين',
    x: 324,
    y: 182,
    lat: 36.8,
    lng: 34.6333,
    country: 'TR' as Country,
    r: 4,
    kind: 'port',
  },
  // ── Iran ──
  {
    en: 'Tehran',
    ar: 'طهران',
    x: 818,
    y: 212,
    lat: 35.6892,
    lng: 51.389,
    country: 'IR' as Country,
    r: 8,
    kind: 'capital',
  },
  {
    en: 'Isfahan',
    ar: 'أصفهان',
    x: 826,
    y: 295,
    lat: 32.6546,
    lng: 51.668,
    country: 'IR' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Shiraz',
    ar: 'شيراز',
    x: 853,
    y: 379,
    lat: 29.5918,
    lng: 52.5837,
    country: 'IR' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Tabriz',
    ar: 'تبريز',
    x: 667,
    y: 147,
    lat: 38.0962,
    lng: 46.2738,
    country: 'IR' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Bandar Abbas',
    ar: 'بندر عباس',
    x: 962,
    y: 445,
    lat: 27.1832,
    lng: 56.2666,
    country: 'IR' as Country,
    r: 5,
    kind: 'port',
  },
  // ── Cyprus ──
  {
    en: 'Nicosia',
    ar: 'نيقوسيا',
    x: 287,
    y: 226,
    lat: 35.1856,
    lng: 33.3823,
    country: 'CY' as Country,
    r: 4,
    kind: 'capital',
  },
  // ── Yemen ──
  {
    en: 'Sanaa',
    ar: 'صنعاء',
    x: 606,
    y: 768,
    lat: 15.3694,
    lng: 44.191,
    country: 'YE' as Country,
    r: 6,
    kind: 'capital',
  },
  {
    en: 'Aden',
    ar: 'عدن',
    x: 630,
    y: 839,
    lat: 12.7797,
    lng: 45.0095,
    country: 'YE' as Country,
    r: 5,
    kind: 'port',
  },
  // ── Depth additions: ports and second cities ──
  {
    en: 'Haifa',
    ar: 'حيفا',
    x: 334,
    y: 292,
    lat: 32.794,
    lng: 34.9896,
    country: 'IL' as Country,
    r: 5,
    kind: 'port',
  },
  {
    en: 'Latakia',
    ar: 'اللاذقية',
    x: 358,
    y: 217,
    lat: 35.5254,
    lng: 35.7804,
    country: 'SY' as Country,
    r: 4,
    kind: 'port',
  },
  {
    en: 'Hodeidah',
    ar: 'الحديدة',
    x: 569,
    y: 783,
    lat: 14.8081,
    lng: 42.9512,
    country: 'YE' as Country,
    r: 4,
    kind: 'port',
  },
  {
    en: 'Izmir',
    ar: 'إزمير',
    x: 103,
    y: 138,
    lat: 38.4189,
    lng: 27.1287,
    country: 'TR' as Country,
    r: 5,
    kind: 'port',
  },
  {
    en: 'Mashhad',
    ar: 'مشهد',
    x: 1060,
    y: 197,
    lat: 36.2605,
    lng: 59.6168,
    country: 'IR' as Country,
    r: 5,
    kind: 'city',
  },
  {
    en: 'Luxor',
    ar: 'الأقصر',
    x: 265,
    y: 486,
    lat: 25.6872,
    lng: 32.6396,
    country: 'EG' as Country,
    r: 4,
    kind: 'city',
  },
  {
    en: 'Najaf',
    ar: 'النجف',
    x: 610,
    y: 313,
    lat: 31.9959,
    lng: 44.3319,
    country: 'IQ' as Country,
    r: 4,
    kind: 'city',
  },
  // ── Depth additions: second hubs for single-hub countries ──
  {
    en: 'Mesaieed',
    ar: 'مسيعيد',
    x: 823,
    y: 505,
    lat: 24.9869,
    lng: 51.5545,
    country: 'QA' as Country,
    r: 3,
    kind: 'port',
  },
  {
    en: 'Muharraq',
    ar: 'المحرق',
    x: 795,
    y: 470,
    lat: 26.2572,
    lng: 50.6119,
    country: 'BH' as Country,
    r: 3,
    kind: 'city',
  },
  {
    en: 'Al Jahra',
    ar: 'الجهراء',
    x: 708,
    y: 386,
    lat: 29.3375,
    lng: 47.6581,
    country: 'KW' as Country,
    r: 3,
    kind: 'city',
  },
  {
    en: 'Tripoli',
    ar: 'طرابلس',
    x: 360,
    y: 247,
    lat: 34.4367,
    lng: 35.8497,
    country: 'LB' as Country,
    r: 4,
    kind: 'port',
  },
  {
    en: 'Limassol',
    ar: 'ليماسول',
    x: 276,
    y: 239,
    lat: 34.7071,
    lng: 33.0226,
    country: 'CY' as Country,
    r: 4,
    kind: 'port',
  },
  {
    en: "Be'er Sheva",
    ar: 'بئر السبع',
    x: 329,
    y: 334,
    lat: 31.253,
    lng: 34.7913,
    country: 'IL' as Country,
    r: 4,
    kind: 'city',
  },
  // ── Jordan planner parity hubs (appended to preserve existing indices) ───
  {
    en: 'Jerash',
    ar: 'جرش',
    x: 361,
    y: 306,
    lat: 32.2823,
    lng: 35.8997,
    country: 'JO' as Country,
    r: 3,
    kind: 'city',
  },
  {
    en: 'Madaba',
    ar: 'مادبا',
    x: 358,
    y: 321,
    lat: 31.7161,
    lng: 35.7937,
    country: 'JO' as Country,
    r: 3,
    kind: 'city',
  },
  {
    en: "Ma'an",
    ar: 'معان',
    x: 356,
    y: 363,
    lat: 30.1932,
    lng: 35.7342,
    country: 'JO' as Country,
    r: 3,
    kind: 'city',
  },
] as const

type CorridorKind = 'road' | 'air' | 'sea' | 'rail'

// Illustrative regional corridors used by the map simulation and route-planner demo.
// minutes = approximate model duration by mode; this is not an operational timetable.
export const ME_CORRIDORS: {
  a: number
  b: number
  minutes: number
  capacity: number
  kind: CorridorKind
  cross?: true
}[] = [
  // ── Jordan internal ──────────────────────────────────────────────────────
  { a: 0, b: 1, minutes: 70, capacity: 6, kind: 'road' }, // Amman–Irbid
  { a: 0, b: 2, minutes: 30, capacity: 5, kind: 'road' }, // Amman–Zarqa
  { a: 0, b: 4, minutes: 90, capacity: 4, kind: 'road' }, // Amman–Karak
  { a: 0, b: 3, minutes: 150, capacity: 4, kind: 'road' }, // Amman–Aqaba
  { a: 4, b: 3, minutes: 120, capacity: 3, kind: 'road' }, // Karak–Aqaba
  // ── Jordan → neighbours ──────────────────────────────────────────────────
  { a: 0, b: 27, minutes: 90, capacity: 4, kind: 'road', cross: true }, // Amman–Damascus
  { a: 0, b: 29, minutes: 45, capacity: 3, kind: 'road', cross: true }, // Amman–Jerusalem
  { a: 0, b: 31, minutes: 600, capacity: 3, kind: 'road', cross: true }, // Amman–Cairo (via Aqaba ferry)
  { a: 3, b: 10, minutes: 120, capacity: 3, kind: 'road', cross: true }, // Aqaba–Tabuk
  // ── Saudi Arabia internal ────────────────────────────────────────────────
  { a: 5, b: 9, minutes: 390, capacity: 5, kind: 'road' }, // Riyadh–Dammam
  { a: 5, b: 7, minutes: 420, capacity: 4, kind: 'road' }, // Riyadh–Mecca
  { a: 5, b: 8, minutes: 510, capacity: 4, kind: 'road' }, // Riyadh–Medina
  { a: 5, b: 11, minutes: 720, capacity: 3, kind: 'road' }, // Riyadh–Hail
  { a: 6, b: 7, minutes: 75, capacity: 5, kind: 'road' }, // Jeddah–Mecca
  { a: 6, b: 8, minutes: 330, capacity: 4, kind: 'road' }, // Jeddah–Medina
  { a: 9, b: 18, minutes: 30, capacity: 5, kind: 'road', cross: true },  // Dammam–Manama (causeway)
  { a: 9, b: 19, minutes: 420, capacity: 4, kind: 'road', cross: true },  // Dammam–Kuwait City
  { a: 10, b: 12, minutes: 360, capacity: 3, kind: 'road' }, // Tabuk–Yanbu
  { a: 12, b: 6, minutes: 240, capacity: 4, kind: 'road' }, // Yanbu–Jeddah
  // ── Saudi → neighbours ───────────────────────────────────────────────────
  { a: 5, b: 17, minutes: 420, capacity: 4, kind: 'road', cross: true }, // Riyadh–Doha
  { a: 9, b: 14, minutes: 420, capacity: 5, kind: 'road', cross: true }, // Dammam–Dubai
  // ── UAE internal ─────────────────────────────────────────────────────────
  { a: 14, b: 15, minutes: 90, capacity: 6, kind: 'road' }, // Dubai–Abu Dhabi
  { a: 14, b: 16, minutes: 20, capacity: 5, kind: 'road' }, // Dubai–Sharjah
  // ── Gulf connections ──────────────────────────────────────────────────────
  { a: 17, b: 18, minutes: 60, capacity: 4, kind: 'air', cross: true },  // Doha–Manama air (no direct road exists)
  { a: 14, b: 20, minutes: 270, capacity: 4, kind: 'road', cross: true },  // Dubai–Muscat
  { a: 15, b: 20, minutes: 360, capacity: 4, kind: 'road', cross: true },  // Abu Dhabi–Muscat
  { a: 17, b: 14, minutes: 390, capacity: 4, kind: 'air', cross: true },  // Doha–Dubai air
  // ── Iraq internal & connections ───────────────────────────────────────────
  { a: 22, b: 23, minutes: 300, capacity: 4, kind: 'road' }, // Baghdad–Basra
  { a: 22, b: 24, minutes: 270, capacity: 3, kind: 'road' }, // Baghdad–Mosul
  { a: 22, b: 19, minutes: 240, capacity: 4, kind: 'road', cross: true }, // Baghdad–Kuwait City
  { a: 22, b: 27, minutes: 480, capacity: 3, kind: 'road', cross: true }, // Baghdad–Damascus
  { a: 22, b: 39, minutes: 480, capacity: 3, kind: 'road', cross: true }, // Baghdad–Tehran
  { a: 23, b: 9, minutes: 360, capacity: 3, kind: 'road', cross: true }, // Basra–Dammam
  { a: 24, b: 25, minutes: 90, capacity: 3, kind: 'road' }, // Mosul–Erbil
  // ── Levant connections ────────────────────────────────────────────────────
  { a: 26, b: 27, minutes: 90, capacity: 4, kind: 'road', cross: true },  // Beirut–Damascus
  { a: 26, b: 30, minutes: 60, capacity: 3, kind: 'road', cross: true },  // Beirut–Tel Aviv
  { a: 27, b: 28, minutes: 270, capacity: 3, kind: 'road' }, // Damascus–Aleppo
  { a: 28, b: 37, minutes: 180, capacity: 3, kind: 'road', cross: true }, // Aleppo–Gaziantep
  // ── Egypt internal ────────────────────────────────────────────────────────
  { a: 31, b: 32, minutes: 180, capacity: 5, kind: 'road' }, // Cairo–Alexandria
  { a: 31, b: 33, minutes: 150, capacity: 4, kind: 'road' }, // Cairo–Suez
  { a: 33, b: 34, minutes: 240, capacity: 3, kind: 'road' }, // Suez–Sharm
  // ── Egypt → neighbours ────────────────────────────────────────────────────
  { a: 32, b: 30, minutes: 120, capacity: 3, kind: 'air', cross: true }, // Alexandria–Tel Aviv air
  // ── Turkey internal ───────────────────────────────────────────────────────
  { a: 35, b: 36, minutes: 360, capacity: 5, kind: 'road' }, // Istanbul–Ankara
  { a: 36, b: 38, minutes: 360, capacity: 4, kind: 'road' }, // Ankara–Mersin
  { a: 38, b: 37, minutes: 180, capacity: 4, kind: 'road' }, // Mersin–Gaziantep
  { a: 37, b: 28, minutes: 180, capacity: 3, kind: 'road', cross: true }, // Gaziantep–Aleppo
  // ── Iran internal ─────────────────────────────────────────────────────────
  { a: 39, b: 25, minutes: 600, capacity: 3, kind: 'road', cross: true }, // Tehran–Erbil
  { a: 39, b: 35, minutes: 480, capacity: 4, kind: 'air', cross: true },  // Tehran–Istanbul air
  { a: 39, b: 40, minutes: 360, capacity: 4, kind: 'road' }, // Tehran–Isfahan
  { a: 40, b: 41, minutes: 270, capacity: 3, kind: 'road' }, // Isfahan–Shiraz
  { a: 41, b: 43, minutes: 480, capacity: 3, kind: 'road' }, // Shiraz–Bandar Abbas
  { a: 39, b: 42, minutes: 390, capacity: 3, kind: 'road' }, // Tehran–Tabriz
  { a: 42, b: 22, minutes: 480, capacity: 3, kind: 'road', cross: true }, // Tabriz–Baghdad
  { a: 43, b: 20, minutes: 360, capacity: 3, kind: 'sea', cross: true }, // Bandar Abbas–Muscat (Gulf ferry)
  // ── Yemen ─────────────────────────────────────────────────────────────────
  { a: 45, b: 13, minutes: 720, capacity: 3, kind: 'air', cross: true }, // Sanaa–Abha
  { a: 45, b: 46, minutes: 300, capacity: 3, kind: 'road' }, // Sanaa–Aden
  // ── Air corridors ─────────────────────────────────────────────────────────
  { a: 0, b: 14, minutes: 200, capacity: 5, kind: 'air', cross: true },  // Amman–Dubai
  { a: 0, b: 5, minutes: 210, capacity: 4, kind: 'air', cross: true },  // Amman–Riyadh
  { a: 31, b: 14, minutes: 210, capacity: 5, kind: 'air', cross: true },  // Cairo–Dubai
  { a: 35, b: 14, minutes: 210, capacity: 5, kind: 'air', cross: true },  // Istanbul–Dubai
  { a: 14, b: 22, minutes: 120, capacity: 4, kind: 'air', cross: true },  // Dubai–Baghdad
  { a: 17, b: 22, minutes: 120, capacity: 4, kind: 'air', cross: true },  // Doha–Baghdad
  { a: 35, b: 31, minutes: 180, capacity: 4, kind: 'air', cross: true },  // Istanbul–Cairo
  { a: 39, b: 22, minutes: 120, capacity: 3, kind: 'air', cross: true },  // Tehran–Baghdad
  // ── Missing connections (isolated nodes + Suez Canal sea lane) ──────────
  { a: 20, b: 21, minutes: 480, capacity: 3, kind: 'road' }, // Muscat–Salalah
  { a: 44, b: 26, minutes: 90, capacity: 3, kind: 'air', cross: true }, // Nicosia–Beirut air
  { a: 44, b: 32, minutes: 90, capacity: 3, kind: 'air', cross: true }, // Nicosia–Alexandria air
  { a: 33, b: 26, minutes: 480, capacity: 3, kind: 'sea', cross: true }, // Suez–Beirut (Suez Canal / Med sea lane)
  { a: 33, b: 32, minutes: 120, capacity: 4, kind: 'sea' }, // Suez–Alexandria (Red Sea → Med)
  // ── Missing cross-border links ──────────────────────────────────────────
  { a: 0, b: 22, minutes: 600, capacity: 3, kind: 'road', cross: true }, // Amman–Baghdad
  { a: 0, b: 6, minutes: 180, capacity: 4, kind: 'air', cross: true }, // Amman–Jeddah
  { a: 23, b: 19, minutes: 180, capacity: 3, kind: 'road', cross: true }, // Basra–Kuwait City
  { a: 45, b: 21, minutes: 900, capacity: 2, kind: 'road', cross: true }, // Sanaa–Salalah (Yemen–Oman land)
  // ── Rail corridors (real passenger/freight lines) ──────────────────────
  // Istanbul-Ankara and Baghdad-Basra are covered by their road entries above
  // (same hub indices a=35,b=36 and a=22,b=23); keeping both road+rail caused
  // two vehicle layers on the same line. Those pairs are road-only here.
  { a: 5, b: 9, minutes: 300, capacity: 3, kind: 'rail' }, // Riyadh–Dammam
  { a: 14, b: 15, minutes: 240, capacity: 3, kind: 'rail' }, // Dubai–Abu Dhabi (Etihad Rail)
  { a: 50, b: 35, minutes: 240, capacity: 3, kind: 'rail' }, // Izmir–Istanbul
  { a: 51, b: 39, minutes: 480, capacity: 3, kind: 'rail' }, // Mashhad–Tehran
  { a: 52, b: 31, minutes: 600, capacity: 3, kind: 'rail' }, // Luxor–Cairo overnight
  { a: 0, b: 27, minutes: 240, capacity: 2, kind: 'rail', cross: true }, // Amman–Damascus (Hejaz freight)
  // ── New-hub connectors ──────────────────────────────────────────────────
  { a: 47, b: 30, minutes: 60, capacity: 4, kind: 'road' }, // Haifa–Tel Aviv
  { a: 48, b: 28, minutes: 60, capacity: 3, kind: 'road' }, // Latakia–Aleppo
  { a: 49, b: 45, minutes: 300, capacity: 3, kind: 'road' }, // Hodeidah–Sanaa
  { a: 53, b: 22, minutes: 270, capacity: 3, kind: 'road' }, // Najaf–Baghdad
  // ── Additional sea lanes ────────────────────────────────────────────────
  { a: 47, b: 32, minutes: 480, capacity: 3, kind: 'sea', cross: true }, // Haifa–Alexandria (Med)
  { a: 48, b: 38, minutes: 300, capacity: 3, kind: 'sea', cross: true }, // Latakia–Mersin
  { a: 49, b: 6, minutes: 480, capacity: 3, kind: 'sea', cross: true }, // Hodeidah–Jeddah (Red Sea)
  // ── Second-hub connectors and cross-links ──────────────────────────────
  { a: 17, b: 54, minutes: 60, capacity: 3, kind: 'road' }, // Doha–Mesaieed
  { a: 18, b: 55, minutes: 15, capacity: 3, kind: 'road' }, // Manama–Muharraq (causeway)
  { a: 19, b: 56, minutes: 45, capacity: 3, kind: 'road' }, // Kuwait City–Al Jahra
  { a: 26, b: 57, minutes: 60, capacity: 3, kind: 'road' }, // Beirut–Tripoli
  { a: 44, b: 58, minutes: 60, capacity: 3, kind: 'road' }, // Nicosia–Limassol
  { a: 30, b: 59, minutes: 90, capacity: 4, kind: 'road' }, // Tel Aviv–Be'er Sheva
  { a: 58, b: 47, minutes: 480, capacity: 3, kind: 'sea', cross: true }, // Limassol–Haifa (Med lane)
  { a: 19, b: 39, minutes: 90, capacity: 3, kind: 'air', cross: true }, // Kuwait City–Tehran air
  { a: 44, b: 30, minutes: 90, capacity: 3, kind: 'air', cross: true }, // Nicosia–Tel Aviv air
  // ── Jordan planner parity links ─────────────────────────────────────────
  { a: 0, b: 60, minutes: 42, capacity: 5, kind: 'road' }, // Amman–Jerash
  { a: 60, b: 1, minutes: 40, capacity: 4, kind: 'road' }, // Jerash–Irbid
  { a: 0, b: 61, minutes: 35, capacity: 5, kind: 'road' }, // Amman–Madaba
  { a: 61, b: 4, minutes: 75, capacity: 4, kind: 'road' }, // Madaba–Karak
  { a: 4, b: 62, minutes: 85, capacity: 4, kind: 'road' }, // Karak–Ma'an
  { a: 62, b: 3, minutes: 95, capacity: 4, kind: 'road' }, // Ma'an–Aqaba
]

// Project geographic [lat, lng] boundary rings onto the 1200×900 atlas world space
// using the exact same linear projection as ME_HUBS so ports and borders align.
function coordsToPath(points: readonly (readonly [number, number])[]): string {
  return (
    points
      .map(([lat, lng], i) => {
        const x = (40 + ((lng - 25) / 38) * 1120).toFixed(1)
        const y = (40 + ((42 - lat) / 30) * 820).toFixed(1)
        return `${i === 0 ? 'M' : 'L'}${x} ${y}`
      })
      .join(' ') + ' Z'
  )
}

export const SEA_LABELS: { en: string; ar: string; x: number; y: number }[] = [
  {
    en: 'MEDITERRANEAN SEA',
    ar: 'البحر الأبيض المتوسط',
    x: 40 + ((30.5 - 25) / 38) * 1120,
    y: 40 + ((42 - 34.2) / 30) * 820,
  },
  {
    en: 'RED SEA',
    ar: 'البحر الأحمر',
    x: 40 + ((38.2 - 25) / 38) * 1120,
    y: 40 + ((42 - 21.5) / 30) * 820,
  },
  {
    en: 'ARABIAN GULF',
    ar: 'الخليج العربي',
    x: 40 + ((51.4 - 25) / 38) * 1120,
    y: 40 + ((42 - 26.8) / 30) * 820,
  },
  {
    en: 'ARABIAN SEA',
    ar: 'بحر العرب',
    x: 40 + ((58.5 - 25) / 38) * 1120,
    y: 40 + ((42 - 15.5) / 30) * 820,
  },
  {
    en: 'BLACK SEA',
    ar: 'البحر الأسود',
    x: 40 + ((34.0 - 25) / 38) * 1120,
    y: 40 + ((42 - 41.9) / 30) * 820,
  },
]

// Schematic country outline paths projected from approximate geographic vertices; not authoritative borders.
export const COUNTRY_OUTLINES: { country: Country; d: string }[] = [
  {
    country: 'JO',
    d: coordsToPath([
      [32.75, 35.6],
      [32.68, 36.05],
      [32.35, 36.85],
      [33.37, 38.79],
      [32.16, 39.2],
      [31.5, 38.0],
      [30.5, 37.95],
      [30.0, 37.55],
      [29.35, 36.07],
      [29.36, 34.96],
      [29.55, 34.98],
      [30.8, 35.35],
      [31.5, 35.48],
      [32.35, 35.55],
    ]),
  },
  {
    country: 'SA',
    d: coordsToPath([
      [29.36, 34.96],
      [29.35, 36.07],
      [30.0, 37.55],
      [30.5, 37.95],
      [31.5, 38.0],
      [32.16, 39.2],
      [31.2, 41.4],
      [29.85, 44.5],
      [29.1, 46.55],
      [28.53, 48.42],
      [27.05, 49.62],
      [26.42, 50.15],
      [25.55, 50.28],
      [24.55, 51.05],
      [24.0, 51.6],
      [22.7, 55.0],
      [22.0, 55.67],
      [19.0, 52.0],
      [18.2, 47.0],
      [17.4, 45.2],
      [17.45, 43.8],
      [16.4, 42.75],
      [17.9, 41.8],
      [19.8, 40.65],
      [21.49, 39.12],
      [22.8, 38.9],
      [24.09, 38.0],
      [25.5, 36.9],
      [27.3, 35.6],
      [28.1, 34.65],
    ]),
  },
  {
    country: 'AE',
    d: coordsToPath([
      [24.0, 51.6],
      [24.15, 52.7],
      [24.45, 54.3],
      [25.2, 55.25],
      [25.55, 55.65],
      [26.05, 56.1],
      [25.55, 56.35],
      [24.95, 56.35],
      [24.2, 55.8],
      [22.7, 55.0],
    ]),
  },
  {
    country: 'QA',
    d: coordsToPath([
      [24.55, 51.05],
      [25.0, 50.78],
      [25.6, 50.85],
      [26.17, 51.2],
      [25.68, 51.52],
      [25.29, 51.57],
      [24.95, 51.58],
      [24.55, 51.35],
    ]),
  },
  {
    country: 'BH',
    d: coordsToPath([
      [26.28, 50.58],
      [26.22, 50.65],
      [25.98, 50.62],
      [25.8, 50.55],
      [26.05, 50.45],
      [26.23, 50.47],
    ]),
  },
  {
    country: 'KW',
    d: coordsToPath([
      [28.53, 48.42],
      [29.1, 46.55],
      [30.08, 47.68],
      [29.95, 48.2],
      [29.4, 48.05],
      [29.05, 48.18],
    ]),
  },
  {
    country: 'OM',
    d: coordsToPath([
      [24.95, 56.35],
      [24.36, 56.75],
      [23.62, 58.55],
      [22.55, 59.8],
      [20.65, 58.9],
      [19.65, 57.7],
      [18.0, 56.5],
      [17.0, 54.1],
      [16.65, 53.1],
      [19.0, 52.0],
      [22.0, 55.67],
      [24.2, 55.8],
    ]),
  },
  {
    country: 'IQ',
    d: coordsToPath([
      [37.1, 42.35],
      [37.35, 44.78],
      [35.8, 46.2],
      [34.4, 45.5],
      [32.9, 47.4],
      [31.0, 47.9],
      [29.9, 48.55],
      [30.08, 47.68],
      [29.1, 46.55],
      [29.85, 44.5],
      [31.2, 41.4],
      [32.16, 39.2],
      [33.37, 38.79],
      [34.35, 40.95],
      [36.05, 41.25],
    ]),
  },
  {
    country: 'LB',
    d: coordsToPath([
      [34.62, 35.97],
      [34.65, 36.6],
      [33.3, 35.85],
      [33.09, 35.11],
      [33.89, 35.47],
      [34.44, 35.82],
    ]),
  },
  {
    country: 'SY',
    d: coordsToPath([
      [35.92, 35.92],
      [36.82, 36.7],
      [36.7, 38.0],
      [37.1, 42.35],
      [36.05, 41.25],
      [34.35, 40.95],
      [33.37, 38.79],
      [32.35, 36.85],
      [32.68, 36.05],
      [32.75, 35.65],
      [33.3, 35.85],
      [34.65, 36.6],
      [34.62, 35.97],
      [35.53, 35.75],
    ]),
  },
  {
    country: 'EG',
    d: coordsToPath([
      [31.65, 25.15],
      [31.35, 27.24],
      [31.22, 29.9],
      [31.48, 31.05],
      [31.27, 32.3],
      [31.32, 34.24],
      [29.49, 34.9],
      [27.85, 34.28],
      [29.95, 32.55],
      [27.25, 33.85],
      [24.0, 35.5],
      [22.0, 36.85],
      [22.0, 25.0],
    ]),
  },
  {
    country: 'TR',
    d: coordsToPath([
      [41.8, 26.35],
      [41.2, 29.1],
      [41.55, 32.0],
      [42.02, 35.15],
      [41.3, 36.35],
      [41.0, 39.72],
      [41.5, 41.55],
      [40.1, 43.65],
      [39.7, 44.8],
      [37.35, 44.78],
      [37.1, 42.35],
      [36.7, 38.0],
      [36.82, 36.7],
      [35.92, 35.92],
      [36.6, 36.15],
      [36.78, 34.63],
      [36.88, 30.7],
      [36.7, 27.4],
      [38.42, 27.08],
      [40.1, 26.25],
    ]),
  },
  {
    country: 'IR',
    d: coordsToPath([
      [39.7, 44.8],
      [39.4, 47.6],
      [38.4, 48.88],
      [37.45, 49.45],
      [36.8, 53.9],
      [37.6, 55.0],
      [38.0, 57.5],
      [36.55, 61.15],
      [34.1, 60.55],
      [31.4, 61.75],
      [27.5, 62.75],
      [25.29, 60.64],
      [26.6, 57.1],
      [27.18, 56.27],
      [28.97, 50.83],
      [30.35, 48.28],
      [32.9, 47.4],
      [34.4, 45.5],
      [35.8, 46.2],
      [37.35, 44.78],
    ]),
  },
  {
    country: 'CY',
    d: coordsToPath([
      [35.1, 32.28],
      [35.34, 33.3],
      [35.69, 34.58],
      [35.02, 34.06],
      [34.91, 33.64],
      [34.67, 33.04],
      [34.76, 32.41],
    ]),
  },
  {
    country: 'YE',
    d: coordsToPath([
      [16.4, 42.75],
      [17.45, 43.8],
      [17.4, 45.2],
      [18.2, 47.0],
      [19.0, 52.0],
      [16.65, 53.1],
      [16.2, 52.18],
      [14.53, 49.13],
      [12.77, 45.03],
      [12.68, 43.45],
      [14.8, 42.92],
    ]),
  },
  {
    country: 'IL',
    d: coordsToPath([
      [33.09, 35.11],
      [33.25, 35.65],
      [32.52, 35.55],
      [32.54, 35.25],
      [32.15, 35.02],
      [31.78, 34.95],
      [31.35, 35.0],
      [31.35, 35.38],
      [30.8, 35.35],
      [29.5, 34.92],
      [31.25, 34.27],
      [31.59, 34.49],
      [32.08, 34.76],
      [32.82, 34.96],
    ]),
  },
  {
    country: 'PS',
    d: coordsToPath([
      [32.52, 35.55],
      [32.54, 35.25],
      [32.15, 35.02],
      [31.77, 35.21],
      [31.35, 35.0],
      [31.35, 35.38],
      [31.95, 35.52],
    ]),
  },
]

// Single scenario enum shared with networkModel's simulation; labels are the one
// source both the network page and the atlas render.
export type MEScenario = 'normal' | 'surge' | 'border_closure'

export const ME_SCENARIOS: Record<
  MEScenario,
  { en: string; ar: string; closedCorridors: number[] }
> = {
  normal: { en: 'Normal demand', ar: 'الطلب المعتاد', closedCorridors: [] },
  surge: { en: 'Demand surge', ar: 'ارتفاع الطلب', closedCorridors: [] },
  border_closure: { en: 'Corridor closures', ar: 'إغلاق مسارات', closedCorridors: [5, 8, 29, 32] }, // Amman-Damascus, Aqaba-Tabuk, Baghdad-Kuwait, Basra-Dammam
}
