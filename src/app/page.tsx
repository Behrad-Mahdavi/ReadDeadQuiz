import Link from 'next/link';
import { ResumeSessionLink } from '@/components/landing/ResumeSessionLink';
import { DossierPreview } from '@/components/landing/DossierPreview';
import { InkArrow, InkQuill } from '@/components/ink/Illustrations';
import { InkUnderline, Marquee, Reveal } from '@/components/ink/Motion';
import { WaxSeal } from '@/components/ink/WaxSeal';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { SiteHeader } from '@/components/layout/SiteHeader';

const MARQUEE_ITEMS = [
  'گشودگی',
  'وظیفه‌شناسی',
  'برون‌گرایی',
  'سازگاری',
  'حساسیت هیجانی',
  'صداقت و تواضع',
  'سایه استرس',
  'رگه ثانویه',
];

const STEPS = [
  {
    index: '۰۱',
    title: '۱۸ موقعیت، بدون جواب درست',
    body: 'سناریوهای خاکستری و واقعی؛ نه نوار درصد، نه برچسب بُعد. فقط تو و انتخابی که واقعاً می‌کنی.',
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M8 40V10l16 6 16-6v30l-16-6-16 6Z" fill="rgba(20,20,19,0.06)" />
        <path d="M24 16v24" />
      </svg>
    ),
  },
  {
    index: '۰۲',
    title: 'پرونده‌ات مهر می‌شود',
    body: 'کاراکتر اصلی، رگه ثانویه و «سایه استرس» — همان چهره‌ای که زیر فشار بیدار می‌شود.',
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="24" cy="24" r="15" fill="rgba(139,38,33,0.12)" stroke="#8B2621" />
        <path d="M17 25l5 5 10-12" stroke="#8B2621" strokeWidth="3" />
      </svg>
    ),
  },
  {
    index: '۰۳',
    title: 'دفترچه ۲۱ روزه',
    body: 'میکروعادت‌های ۶۰ ثانیه‌ای متناسب با نقطه کور شخصیتت و شاخص شرافتی که با هر روز بالا می‌رود.',
    icon: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="8" y="10" width="32" height="30" rx="2" fill="rgba(20,20,19,0.06)" />
        <path d="M8 18h32M16 6v8M32 6v8M16 26h4M24 26h4M32 26h0M16 33h4M24 33h4" />
      </svg>
    ),
  },
];

const STATS = [
  { value: '۱۸', label: 'موقعیت واقعی' },
  { value: '۴', label: 'دقیقه زمان' },
  { value: '۲۰', label: 'الگوی شخصیتی' },
  { value: '۶', label: 'بُعد روان‌سنجی' },
];

export default function HomePage() {
  return (
    <div className="overflow-x-clip">
      <SiteHeader />

      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:pb-28 lg:pt-12">
        <div className="space-y-8 lg:col-span-7">
          <Reveal>
            <div className="inline-flex items-center gap-2.5 border border-ink bg-paper-card px-3.5 py-1.5 text-xs font-bold shadow-[3px_3px_0_0_#141413]">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-wax" />
              آزمون روان‌سنجی تطبیقی • نسخه دفترچه رستگاری
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="font-display text-[2.35rem] sm:text-6xl lg:text-[4.3rem] lg:leading-[1.3]">
              در لحظه حقیقت،{' '}
              <InkUnderline color="#141413">شبیه کدام شخصیت</InkUnderline> هستی — و{' '}
              <span className="text-wax">زیر فشار</span> به چه کسی تبدیل می‌شوی؟
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="max-w-xl text-base font-medium leading-9 text-ink-muted sm:text-lg">
              ۱۸ موقعیت واقعی و خاکستری؛ بدون سوالات کلیشه‌ای. کشف الگوی شخصیتی، سایه استرس و
              مسیر عادت‌سازی اختصاصی تو در ۴ دقیقه.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="flex flex-col items-start gap-5">
              <Link href="/assess" className="btn-ink group w-full text-lg sm:w-auto">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-full bg-wax ring-2 ring-paper/40 transition-transform group-hover:scale-125"
                />
                <span>باز کردن دفترچه و شروع آزمون</span>
                <InkArrow className="h-4 w-8 transition-transform group-hover:-translate-x-1.5" />
              </Link>
              <ResumeSessionLink />
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold text-ink-muted">
                {['بدون ثبت‌نام', 'نتیجه فوری', 'کارت اشتراک‌گذاری ۹:۱۶'].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="text-wax">✦</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="relative px-2 pb-8 lg:col-span-5">
          <DossierPreview />
        </div>
      </section>

      {/* MARQUEE */}
      <section className="-rotate-1 border-y-2 border-ink bg-ink text-paper">
        <Marquee items={MARQUEE_ITEMS} />
      </section>

      {/* STEPS */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <Reveal>
          <p className="eyebrow">چطور کار می‌کند</p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl sm:text-5xl">
            سه صفحه تا <span className="scribble-highlight">شناخت واقعی</span>
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Reveal key={step.index} delay={i * 0.1}>
              <article className="ink-card relative h-full p-6 transition-transform hover:-translate-y-1.5">
                <span className="font-display text-outline absolute left-5 top-3 text-7xl opacity-90">
                  {step.index}
                </span>
                <div className="mb-6 flex h-16 w-16 items-center justify-center border border-ink bg-paper text-ink">
                  {step.icon}
                </div>
                <h3 className="text-xl font-black leading-8">{step.title}</h3>
                <p className="mt-3 text-sm font-medium leading-8 text-ink-muted">{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-ink-border bg-paper-deep/60">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 px-4 py-14 sm:px-6 md:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="text-center">
              <p className="font-display text-outline text-7xl sm:text-8xl">{s.value}</p>
              <p className="mt-2 text-sm font-black text-ink">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* BENTO */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <Reveal>
          <p className="eyebrow">داخل پرونده چه می‌بینی؟</p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl sm:text-5xl">
            یک پرونده، <InkUnderline>سه چهره</InkUnderline>
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-6">
          <Reveal className="md:col-span-3">
            <article className="ink-card h-full p-7">
              <p className="text-xs font-black text-wax">چهره اول</p>
              <h3 className="mt-2 text-2xl font-black">تطابق اصلی</h3>
              <p className="mt-3 text-sm font-medium leading-8 text-ink-muted">
                نزدیک‌ترین الگوی شخصیتی به انتخاب‌های تو، با درصد شباهت و نمودار راداری ۶ ضلعی که
                نقاط شباهت و تفاوت را نشان می‌دهد.
              </p>
              <div className="mt-6 space-y-2.5">
                {[88, 64, 47].map((w, i) => (
                  <div key={i} className="h-3 border border-ink bg-paper">
                    <div className="h-full bg-ink" style={{ width: `${w}%` }} />
                  </div>
                ))}
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-3">
            <article className="ink-card h-full p-7">
              <p className="text-xs font-black text-wax">چهره دوم</p>
              <h3 className="mt-2 text-2xl font-black">رگه ثانویه</h3>
              <p className="mt-3 text-sm font-medium leading-8 text-ink-muted">
                لایه‌ای که کمتر دیده می‌شود اما در روابط نزدیک و تصمیم‌های آرام، رنگ شخصیتت را
                تغییر می‌دهد.
              </p>
              <div className="mt-6 flex items-end gap-2">
                {[40, 72, 55, 90, 62, 35].map((h, i) => (
                  <div key={i} className="flex-1 border border-ink bg-ink/80" style={{ height: `${h * 0.8}px` }} />
                ))}
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.05} className="md:col-span-4">
            <article className="relative h-full overflow-hidden border-[1.5px] border-wax bg-wax p-7 text-paper shadow-[6px_6px_0_0_#141413]">
              <p className="text-xs font-black text-paper/70">چهره سوم • محرمانه</p>
              <h3 className="mt-2 max-w-sm text-2xl font-black leading-10 sm:text-3xl">
                زیر فشار شدید به چه کسی تبدیل می‌شوی؟
              </h3>
              <p className="mt-3 max-w-md text-sm font-medium leading-8 text-paper/80">
                سایه استرس پشت یک مهر موم پنهان است. فقط وقتی حاضر باشی، مهر را می‌شکنی.
              </p>
              <div className="absolute -bottom-6 -left-4 opacity-95">
                <WaxSeal size={130} glyph="؟" seed={9} className="!drop-shadow-[0_8px_12px_rgba(0,0,0,0.4)]" />
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-2">
            <article className="ink-card flex h-full flex-col justify-between p-6">
              <div>
                <p className="text-xs font-black text-wax">قابل اشتراک</p>
                <h3 className="mt-2 text-xl font-black">کارت دفترچه</h3>
              </div>
              <div className="mx-auto mt-5 flex aspect-[9/16] w-24 -rotate-3 flex-col justify-between border-2 border-ink bg-paper p-2">
                <div className="h-1.5 w-8 bg-wax" />
                <div className="space-y-1">
                  <div className="h-2 w-full bg-ink" />
                  <div className="h-2 w-2/3 bg-ink/40" />
                </div>
                <div className="mx-auto h-9 w-9 rounded-full border border-ink" />
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-4 pb-24 sm:px-6">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden border-2 border-ink bg-ink px-6 py-16 text-center text-paper shadow-[8px_8px_0_0_#8B2621] sm:px-12 sm:py-24">
            <InkQuill className="absolute -right-6 -top-6 h-40 w-40 rotate-12 text-paper/10" />
            <WaxSeal size={64} className="mx-auto mb-8" glyph="ر" />
            <h2 className="font-display mx-auto max-w-3xl text-3xl sm:text-5xl">
              دفترچه‌ات منتظر اولین صفحه است.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-base font-medium leading-9 text-paper/75">
              چهار دقیقه صادق باش؛ باقی‌اش را پرونده‌ات می‌گوید.
            </p>
            <Link
              href="/assess"
              className="group mt-10 inline-flex min-h-[58px] items-center gap-3 border-2 border-paper bg-paper px-8 text-lg font-black text-ink shadow-[-5px_5px_0_0_#8B2621] transition-all hover:translate-x-[-3px] hover:translate-y-[3px] hover:shadow-[-2px_2px_0_0_#8B2621]"
            >
              شروع آزمون
              <InkArrow className="h-4 w-8 transition-transform group-hover:-translate-x-1.5" />
            </Link>
          </div>
        </Reveal>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <FooterDisclaimer />
      </div>
    </div>
  );
}
