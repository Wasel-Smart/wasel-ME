import type { Lang, LiveTrip } from '@/AppLiveComponents'

export type { Lang, LiveTrip }

export const API = {
  ride: '/api/wasel/ride',
  pkg: '/api/wasel/package',
  wallet: '/api/wasel/wallet',
  notif: '/api/wasel/notifications',
  profile: '/api/wasel/profile',
  network: '/api/wasel/network',
} as const

export const REQUEST_HEADERS = {
  'Content-Type': 'application/json',
  'X-Wasel-Request': '1',
} as const

export async function waselPost(endpoint: string, body: Record<string, unknown>) {
  const r = await fetch(endpoint, {
    method: 'POST',
    headers: REQUEST_HEADERS,
    body: JSON.stringify(body),
  })
  return { ok: r.ok, status: r.status, data: (await r.json()) as Record<string, unknown> }
}

export type Page =
  | 'home'
  | 'bus'
  | 'ride'
  | 'network'
  | 'find'
  | 'package'
  | 'wallet'
  | 'driver'
  | 'trips'
  | 'safety'
  | 'notifications'
  | 'profile'

export const SUB_PAGES: readonly Exclude<Page, 'home'>[] = [
  'bus',
  'ride',
  'network',
  'find',
  'package',
  'wallet',
  'driver',
  'trips',
  'safety',
  'notifications',
  'profile',
]

const PAGE_SET = new Set<string>(['home', ...SUB_PAGES])

export function isValidPage(value: string): value is Page {
  return PAGE_SET.has(value)
}

export function isSubPage(value: string): value is Exclude<Page, 'home'> {
  return value !== 'home' && PAGE_SET.has(value)
}

export function pageToPath(page: Page): string {
  return page === 'home' ? '/' : `/${page}`
}

export function pathToPage(pathname: string): Page {
  const clean = pathname.replace(/^\/+|\/+$/g, '')
  if (!clean) return 'home'
  return isValidPage(clean) ? clean : 'home'
}

/* ─── Live data types ─── */
export interface LivePackage {
  id: string
  fromCity: string
  toCity: string
  weightKg: number
  contents: string | null
  status: string
  mine?: boolean
}

export interface RideBooking {
  id: string
  trip: string
  snapshot: Record<string, unknown>
  status: string
}

export interface PkgBooking {
  id: string
  package: string
  snapshot: Record<string, unknown>
  status: string
  role?: 'courier' | 'sender'
  counterpart?: { name: string | null; phone: string | null } | null
  recipientPhone?: string | null
}

export interface DriverTrip {
  id: string
  origin: string
  destination: string
  departureAt: string
  seats: number
  fare: number
  vehicle: string
  active: boolean
  bookedSeats: number
}

export interface DriverStats {
  earningsTotal: number
  earningsWeek: number
  tripsCompleted: number
  seatsBooked: number
}

export interface DriverBoard {
  online: boolean
  verified?: boolean
  trips: DriverTrip[]
  bookings: {
    id: string
    trip: string
    createdAt: string
    status: string
    snapshot: Record<string, unknown> | null
    rider?: { name: string | null; phone: string | null } | null
  }[]
  stats: DriverStats
}

export interface RideBoard {
  trips: LiveTrip[]
  nextCursor: string | null
  myBookings: RideBooking[]
  driver: DriverBoard | null
  account: string | null
}

export interface NotifItem {
  id: string
  title: string
  body: string
  titleAr?: string
  bodyAr?: string
  icon?: string
  kind: string
  read: boolean
  createdAt: string
}

export interface NotifBoard {
  notifications: NotifItem[]
  unread: number
  account: string | null
}

export interface ProfileStats {
  busTickets: number
  rides: number
  packagesSent: number
  courierJobs: number
}

export interface ProfileBoard {
  account: string | null
  fullName: string | null
  phone: string | null
  homeCity: string | null
  avatarEmoji: string | null
  driverOnline: boolean
  memberSince: string | null
  balance: number
  stats: ProfileStats
}

export interface NetworkLiveBoard {
  trips: {
    origin: string
    destination: string
    departureAt: string
    seats: number
    bookedSeats: number
    fare: number
  }[]
  driversOnline: number
  driverCities: string[]
  packages: { fromCity: string; toCity: string; weightKg: number }[]
  openPackages: number
  activeTrips: number
  seatsOpen: number
}

export interface PkgBoard {
  packages: LivePackage[]
  nextCursor: string | null
  myBookings: PkgBooking[]
  account: string | null
}

export interface WalletTxn {
  id: string
  label: string
  amount: number
  kind: string
  icon?: string
  createdAt: string
}

export interface WalletBoard {
  balance: number
  transactions: WalletTxn[]
  account: string | null
}

/* ─── Shared UI constants & helpers ─── */
export const PKG_STATUS: Record<string, { en: string; ar: string; color: string }> = {
  listed: { en: 'Awaiting courier', ar: 'بانتظار مرسل', color: '#FFD84A' },
  accepted: { en: 'Courier assigned', ar: 'مرسل معيّن', color: '#16C7F2' },
  in_transit: { en: 'In transit', ar: 'في الطريق', color: '#C7FF1A' },
  delivered: { en: 'Delivered', ar: 'تم التسليم', color: '#60C536' },
  cancelled: { en: 'Cancelled', ar: 'ملغى', color: '#FF646A' },
}

export function relTime(iso: string, lang: Lang) {
  const ms = Date.now() - Date.parse(iso)
  if (!Number.isFinite(ms) || ms < 0) return ''
  const m = Math.floor(ms / 60000)
  const h = Math.floor(ms / 3600000)
  const d = Math.floor(ms / 86400000)
  const ar = lang === 'ar'
  if (m < 1) return ar ? 'الآن' : 'just now'
  if (m < 60) return ar ? `قبل ${m} د` : `${m}m ago`
  if (h < 24) return ar ? `قبل ${h} س` : `${h}h ago`
  if (d < 7) return ar ? `قبل ${d} ي` : `${d}d ago`
  return new Intl.DateTimeFormat(ar ? 'ar-JO' : 'en-JO', {
    dateStyle: 'medium',
    timeZone: 'Asia/Amman',
  }).format(new Date(iso))
}

export const C = {
  bg: '#061726',
  surface: '#0B2135',
  cyan: '#16C7F2',
  lime: '#C7FF1A',
  green: '#60C536',
  red: '#FF646A',
  yellow: '#FFD84A',
  text: '#EAF7FF',
  muted: 'rgba(153,184,210,0.9)',
  border: 'rgba(22,199,242,0.12)',
} as const

export const T: Record<Lang, Record<string, string>> = {
  en: {
    home: 'Home',
    bus: 'Bus',
    ride: 'Ride Share',
    network: 'Network',
    find: 'Find Ride',
    package: 'Package',
    wallet: 'Wallet',
    driver: 'Driver Mode',
    trips: 'My Trips',
    safety: 'Safety',
    notifications: 'Alerts',
    profile: 'Profile',
    balance: 'Available Balance',
    topup: 'Top Up',
    online: 'Go Online',
    offline: 'Go Offline',
    search: 'Search',
    postRide: 'Post Ride',
    sendPkg: 'Find Couriers',
    publishTrip: 'Publish Trip',
    markRead: 'Mark all read',
    activeTrip: 'Active Trip',
  },
  ar: {
    home: 'الرئيسية',
    bus: 'الحافلة',
    ride: 'مشاركة الرحلة',
    network: 'الشبكة',
    find: 'ابحث عن رحلة',
    package: 'طرد',
    wallet: 'المحفظة',
    driver: 'وضع السائق',
    trips: 'رحلاتي',
    safety: 'السلامة',
    notifications: 'التنبيهات',
    profile: 'الملف الشخصي',
    balance: 'الرصيد المتاح',
    topup: 'إعادة شحن',
    online: 'متاح',
    offline: 'غير متاح',
    search: 'بحث',
    postRide: 'نشر رحلة',
    sendPkg: 'ابحث عن مرسل',
    publishTrip: 'نشر الرحلة',
    markRead: 'تعليم الكل كمقروء',
    activeTrip: 'رحلة نشطة',
  },
}

const API_MESSAGES: Record<Lang, Record<string, string>> = {
  en: {
    unavailable: 'Service is temporarily unavailable. Please try again in a moment.',
    credentials: 'Enter a valid email and a password between 12 and 72 characters.',
    authFailed: 'Email or password is incorrect. Please try again.',
    signInRequired: 'Sign in to use this feature.',
    insufficientFunds: 'Your wallet balance is too low for this. Top up and try again.',
    tooLate: 'This booking can no longer be changed online. Contact support.',
    seatUnavailable: 'All seats on this trip are now taken.',
    ownPackage: "You can't courier your own package.",
    invalidAmount: 'Enter an amount between JOD 0.01 and JOD 500.',
    topupDisabled: "Wallet top-ups aren't available yet.",
    packageTaken: 'Another courier already accepted this package.',
    invalidField: 'Some fields have invalid values — check the highlighted ones.',
    courierOnly: 'Only the assigned courier can start this delivery.',
    invalid: 'Something went wrong. Please try again.',
    notFound: 'This record no longer exists.',
    forbidden: "You don't have permission to do that.",
    conflict: 'This action conflicts with an existing record.',
    expired: 'Your session has expired. Please sign in again.',
    rateLimited: 'Too many requests. Please wait a moment and try again.',
    tooManyAttempts: 'Too many attempts. Please wait a few minutes and try again.',
    verifyEmail: 'Check your inbox and open the verification link we sent, then sign in.',
    resetFailed: 'This reset link is invalid or has expired. Request a new one.',
  },
  ar: {
    unavailable: 'الخدمة غير متاحة مؤقتاً. حاول مرة أخرى بعد لحظة.',
    credentials: 'أدخل بريداً صالحاً وكلمة مرور من 12 إلى 72 حرفاً.',
    authFailed: 'البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول مجدداً.',
    signInRequired: 'سجّل الدخول لاستخدام هذه الميزة.',
    insufficientFunds: 'رصيد محفظتك لا يكفي. اشحن المحفظة وحاول مجدداً.',
    tooLate: 'لم يعد بالإمكان تعديل هذا الحجز عبر التطبيق. تواصل مع الدعم.',
    seatUnavailable: 'امتلأت جميع مقاعد هذه الرحلة.',
    ownPackage: 'لا يمكنك توصيل طردك الخاص.',
    invalidAmount: 'أدخل مبلغاً بين 0.01 و 500 دينار.',
    topupDisabled: 'شحن المحفظة غير متاح بعد.',
    packageTaken: 'قبل مرسِل آخر هذا الطرد مسبقاً.',
    invalidField: 'تحقق من الحقول المُشار إليها — بعضها يحتوي على قيم غير صالحة.',
    courierOnly: 'المرسل المعيّن فقط يمكنه بدء التوصيل.',
    invalid: 'حدث خطأ ما. حاول مرة أخرى.',
    notFound: 'هذا السجل لم يعد موجوداً.',
    forbidden: 'ليس لديك صلاحية للقيام بذلك.',
    conflict: 'هذا الإجراء يتعارض مع سجل موجود.',
    expired: 'انتهت صلاحية جلستك. سجّل الدخول مجدداً.',
    rateLimited: 'طلبات كثيرة جداً. انتظر لحظة وحاول مجدداً.',
    tooManyAttempts: 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مجدداً.',
    verifyEmail: 'افتح بريدك واضغط رابط التأكيد الذي أرسلناه، ثم سجّل الدخول.',
    resetFailed: 'رابط إعادة التعيين غير صالح أو منتهي. اطلب رابطاً جديداً.',
  },
}

export function apiMsg(lang: Lang, err: string): string {
  return API_MESSAGES[lang][err] ?? API_MESSAGES[lang].unavailable
}

export async function forgotPassword(email: string): Promise<string | null> {
  try {
    const { ok, data } = await waselPost(API.profile, { action: 'forgot', email })
    return ok ? null : ((data.error as string) ?? 'unavailable')
  } catch {
    return 'unavailable'
  }
}

export function txnIcon(kind: string): string {
  return (
    { topup: '💳', ride: '🚗', bus: '🚌', package: '📦', refund: '↩️', bonus: '🎁' }[kind] ?? '💰'
  )
}
