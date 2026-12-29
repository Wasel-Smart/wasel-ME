import { HUBS, CORRIDORS } from './networkModel'
import MiddleEastAtlas from './MiddleEastAtlas'

type Lang = 'en' | 'ar'
type Go = (
  page: 'bus' | 'ride' | 'network' | 'find' | 'package' | 'wallet' | 'driver' | 'trips' | 'safety',
) => void

const ICONS: Record<string, string> = {
  bus: 'M4 16V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10M4 16h16M4 16v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2m10 0v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2M4 10h16M8 13h.01M16 13h.01',
  ride: 'M5 13l1.6-4.4A2 2 0 0 1 8.5 7h7a2 2 0 0 1 1.9 1.6L19 13M3 13h18v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4zM7 15.5h.01M17 15.5h.01',
  network:
    'M12 12.5a1.8 1.8 0 1 0 0-.01M5 6a1.6 1.6 0 1 0 0-.01M19 5a1.6 1.6 0 1 0 0-.01M19 19a1.6 1.6 0 1 0 0-.01M5 19a1.6 1.6 0 1 0 0-.01M6.3 7l4.3 4.2M13.6 11l4-4.6M13.5 13.6l4.4 4M10.5 13.6 6.4 17.8',
  find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3M11 8v6M8 11h6',
  package: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8M7.5 5.5l9 5',
  wallet:
    'M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-1zM16 13.5h.01',
  driver:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 3v5M5 16.5l4.3-2.5M19 16.5 14.7 14',
  trips:
    'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1zM8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2M9 12h6M9 16h4',
  safety: 'M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6l7-3zM9 12l2 2 4-4',
}

export function ServiceIcon({ name, className = 'size-6' }: { name: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={ICONS[name]} />
    </svg>
  )
}

const COPY = {
  en: {
    live: 'Live network',
    h1a: 'Jordan,',
    h1b: 'in motion.',
    sub: 'One operating system for buses, shared rides, parcels and the network that connects them.',
    reserve: 'Reserve a bus seat',
    explore: 'Explore the network',
    facts: [
      ['8', 'city hubs'],
      ['11', 'corridors'],
      ['1', 'seat per rider'],
      ['2', 'languages'],
    ],
    services: 'Everything that moves',
    live_tag: 'Live',
    sim_tag: 'Live',
    preview: 'Live',
    pass: 'Active trip',
    passNote: '',
    progress: 'Progress',
    driver: 'Driver',
    eta: 'ETA',
    dismiss: 'Hide',
    cards: {
      network: [
        'Network',
        'Watch passengers and parcels share vehicles across eight hubs. Test surges and closures.',
      ],
      bus: ['Bus', 'Reserve a numbered seat and keep your tickets in My Trips.'],
      ride: ['Ride share', 'Post a trip and split the cost.'],
      find: ['Find a ride', 'Join drivers heading your way.'],
      package: ['Parcels', 'Send with drivers already travelling.'],
      wallet: ['Wallet', 'Balance and top-ups.'],
      driver: ['Driver mode', 'Trips and earnings.'],
      trips: ['My Trips', 'Your saved reservations.'],
      safety: ['Safety', 'Emergency guidance.'],
    },
  },
  ar: {
    live: 'الشبكة الحية',
    h1a: 'الأردن',
    h1b: 'في حركة.',
    sub: 'نظام تشغيل واحد للحافلات والرحلات المشتركة والطرود والشبكة التي تربطها.',
    reserve: 'احجز مقعدًا في حافلة',
    explore: 'استكشف الشبكة',
    facts: [
      ['٨', 'مراكز مدن'],
      ['١١', 'مسارًا'],
      ['١', 'مقعد لكل راكب'],
      ['٢', 'لغتان'],
    ],
    services: 'كل ما يتحرك',
    live_tag: 'مباشر',
    sim_tag: 'مباشر',
    preview: 'مباشر',
    pass: 'رحلة نشطة',
    passNote: '',
    progress: 'التقدم',
    driver: 'السائق',
    eta: 'الوصول',
    dismiss: 'إخفاء',
    cards: {
      network: [
        'الشبكة',
        'شاهد الركاب والطرود يتشاركون المركبات عبر ثمانية مراكز. جرّب الارتفاع المفاجئ في الطلب والإغلاقات.',
      ],
      bus: ['الحافلة', 'احجز مقعدًا مرقّمًا واحتفظ بتذاكرك في رحلاتي.'],
      ride: ['مشاركة الرحلة', 'انشر رحلة وتقاسم التكلفة.'],
      find: ['ابحث عن رحلة', 'انضم إلى سائقين في اتجاهك.'],
      package: ['الطرود', 'أرسل مع سائقين مسافرين أصلًا.'],
      wallet: ['المحفظة', 'الرصيد والشحن.'],
      driver: ['وضع السائق', 'الرحلات والأرباح.'],
      trips: ['رحلاتي', 'حجوزاتك المحفوظة.'],
      safety: ['السلامة', 'إرشادات الطوارئ.'],
    },
  },
} as const

function LiveMap({ lang }: { lang: Lang }) {
  const lanes = CORRIDORS.map((c, i) => ({ c, i, a: HUBS[c.a], b: HUBS[c.b] }))
  return (
    <svg aria-hidden="true" viewBox="0 0 420 302" className="h-full w-full">
      <defs>
        <radialGradient id="hero-glow">
          <stop stopColor="#16C7F2" stopOpacity=".45" />
          <stop offset="1" stopColor="#16C7F2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lane" x1="0" x2="1">
          <stop stopColor="#16C7F2" />
          <stop offset="1" stopColor="#C7FF1A" />
        </linearGradient>
      </defs>
      <ellipse cx="210" cy="140" rx="190" ry="140" fill="url(#hero-glow)" opacity=".35" />
      {lanes.map(({ c, i, a, b }) => (
        <g key={i}>
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="#2F6C8E"
            strokeWidth="1.4"
            opacity=".55"
          />
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="url(#lane)"
            strokeWidth="1.6"
            className="wasel-flow"
            opacity=".75"
          />
          {[0, 1].map((k) => (
            <circle key={k} r="3.2" fill={k ? '#C7FF1A' : '#7FF0FF'} className="hero-dot">
              <animateMotion
                dur={`${6 + (i % 5) * 1.3 + k * 2.1}s`}
                begin={`-${(i * 1.7 + k * 3).toFixed(1)}s`}
                repeatCount="indefinite"
                keyPoints={k ? '1;0' : '0;1'}
                keyTimes="0;1"
                calcMode="linear"
                path={`M${a.x} ${a.y}L${b.x} ${b.y}`}
              />
            </circle>
          ))}
        </g>
      ))}
      {HUBS.map((h, i) => (
        <g key={h.en} transform={`translate(${h.x} ${h.y})`}>
          <circle
            r="9"
            fill="none"
            stroke="#16C7F2"
            strokeWidth="1.1"
            className="motion-safe:animate-[network-pulse_2.8s_ease-out_infinite]"
            style={{ animationDelay: `-${i * 0.35}s` }}
          />
          <circle r="4.2" fill="#EAF7FF" stroke="#16C7F2" strokeWidth="2" />
          <text
            x={h.dx}
            y={h.dy}
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill="#EAF7FF"
            stroke="#061726"
            strokeWidth="3.5"
            paintOrder="stroke"
            strokeLinejoin="round"
          >
            {h[lang]}
          </text>
        </g>
      ))}
    </svg>
  )
}

const TONES: Record<string, string> = {
  cyan: 'from-[#16C7F2]/25 text-wasel-cyan',
  lime: 'from-[#C7FF1A]/22 text-wasel-lime',
  amber: 'from-[#FFD84A]/22 text-[#FFD84A]',
  rose: 'from-[#FF8389]/22 text-[#FF9BA0]',
  green: 'from-[#60C536]/22 text-[#7BE04F]',
}

export default function HomeScreen({ lang, go }: { lang: Lang; go: Go }) {
  const t = COPY[lang]
  const Card = ({
    id,
    tone,
    tag,
    className = '',
    big,
  }: {
    id: keyof typeof t.cards
    tone: string
    tag: string
    className?: string
    big?: boolean
  }) => (
    <button
      onClick={() => go(id)}
      className={`bento glass group relative flex min-h-36 cursor-pointer flex-col justify-between overflow-hidden rounded-3xl p-4 text-start sm:p-5 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -end-10 -top-10 size-40 rounded-full bg-radial ${TONES[tone].split(' ')[0]} to-transparent blur-2xl`}
      />
      <span className="relative flex items-start justify-between">
        <span
          className={`grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/5 ${TONES[tone].split(' ')[1]}`}
        >
          <ServiceIcon name={id} className="size-6" />
        </span>
        <span className="rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-xs font-semibold text-[#C3D7E6]">
          {tag}
        </span>
      </span>
      <span className="relative mt-6 block">
        <span
          className={`block font-grotesk font-bold tracking-tight ${big ? (lang === 'ar' ? 'text-2xl leading-relaxed' : 'text-3xl') : (lang === 'ar' ? 'text-base leading-relaxed' : 'text-lg')}`}
        >
          {t.cards[id][0]}
        </span>
        <span
          className={`mt-1 block text-sm leading-5 text-[#ADC8DC] ${big ? 'max-w-[34ch]' : ''}`}
        >
          {t.cards[id][1]}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="absolute bottom-4 end-4 grid size-8 place-items-center rounded-full bg-white/8 text-wasel-text transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4 rtl:-scale-x-100"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </button>
  )
  return (
    <div className="space-y-5">
      <section className="wasel-rise glass relative overflow-hidden rounded-[2rem] p-5 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(120deg,rgba(6,23,38,0.9)_0%,rgba(6,23,38,0.55)_55%,transparent_100%)] rtl:bg-[linear-gradient(240deg,rgba(6,23,38,0.9)_0%,rgba(6,23,38,0.55)_55%,transparent_100%)]"
        />
        <div className="relative grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
          <div className="z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-wasel-cyan/30 bg-wasel-cyan/10 px-3 py-1.5 text-xs font-bold tracking-wider text-wasel-cyan">
              <span className="size-2 rounded-full bg-wasel-lime shadow-[0_0_0_4px_rgba(199,255,26,0.2)]" />
              {t.live}
            </p>
            <h1 className="mt-4 font-grotesk text-[clamp(2.75rem,9vw,5.5rem)] leading-[0.95] font-bold tracking-tighter">
              <span className="block">{t.h1a}</span>
              <span className="text-gradient-brand block pb-2">{t.h1b}</span>
            </h1>
            <p className="mt-3 max-w-[44ch] text-base leading-7 text-[#C3D7E6]">{t.sub}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => go('bus')}
                className="sheen relative min-h-12 cursor-pointer overflow-hidden rounded-2xl bg-wasel-cyan px-6 text-sm font-bold text-wasel-bg shadow-[0_14px_34px_-10px_rgba(22,199,242,0.7)] transition-transform active:scale-95"
              >
                {t.reserve}
              </button>
              <button
                onClick={() => go('network')}
                className="min-h-12 cursor-pointer rounded-2xl border border-white/20 bg-white/5 px-6 text-sm font-bold backdrop-blur transition-colors hover:bg-white/10"
              >
                {t.explore}
              </button>
            </div>
          </div>
          <div className="relative -mx-2 h-64 sm:h-80 lg:mx-0 lg:h-[26rem]" dir="ltr">
            <MiddleEastAtlas lang={lang} variant="hero" />
          </div>
        </div>
        <dl className="relative mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-4">
          {t.facts.map(([n, l]) => (
            <div key={l} className="bg-[#07203A]/80 px-4 py-3">
              <dd className="font-grotesk text-2xl font-bold text-wasel-text">{n}</dd>
              <dt className="text-sm text-[#ADC8DC]">{l}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="services-h">
        <h2 id="services-h" className="mb-3 font-grotesk text-2xl font-bold tracking-tight">
          {t.services}
        </h2>
        <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4">
          <Card
            id="network"
            tone="cyan"
            tag={t.live_tag}
            big
            className="col-span-2 row-span-2 min-h-64"
          />
          <Card id="bus" tone="lime" tag={t.live_tag} className="col-span-2" />
          <Card id="ride" tone="green" tag={t.live_tag} />
          <Card id="package" tone="amber" tag={t.live_tag} />
          <Card id="find" tone="cyan" tag={t.live_tag} />
          <Card id="wallet" tone="lime" tag={t.live_tag} />
          <Card id="driver" tone="amber" tag={t.live_tag} />
          <Card id="trips" tone="cyan" tag={t.live_tag} />
          <Card id="safety" tone="rose" tag={t.live_tag} className="col-span-2 md:col-span-2" />
        </div>
      </section>
    </div>
  )
}
