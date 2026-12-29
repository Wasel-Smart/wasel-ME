'use client'

import { T, type Lang } from '@/lib/wasel-client'

export function SafetySection({ lang }: { lang: Lang }) {
  const t = T[lang]
  return (
    <section className="rounded-2xl border border-[#854C54] bg-wasel-surface p-5">
      <h1 className="text-3xl font-bold">{t.safety}</h1>
      <p className="my-3 max-w-xl text-sm leading-6 text-[#ADC8DC]">
        {lang === 'ar'
          ? 'لا يرسل واصل تنبيهات طوارئ ولا يشارك موقعك. إذا كنت في خطر فوري في الأردن، اتصل بالطوارئ مباشرة.'
          : 'Wasel does not send emergency alerts or share your location. If you are in immediate danger in Jordan, call emergency services directly.'}
      </p>
      <a
        href="tel:911"
        className="inline-flex min-h-11 items-center rounded-lg bg-[#FF9BA0] px-4 text-sm font-bold text-wasel-bg"
      >
        {lang === 'ar' ? 'اتصل بالطوارئ: 911' : 'Call Jordan emergency services: 911'}
      </a>
    </section>
  )
}
