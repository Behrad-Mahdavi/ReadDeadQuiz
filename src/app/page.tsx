import Link from 'next/link';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { InkDivider, PaperFrame } from '@/components/layout/PaperFrame';
import { ResumeSessionLink } from '@/components/landing/ResumeSessionLink';

function JournalCompassEmblem() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="mx-auto h-14 w-14 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="32" cy="32" r="24" strokeDasharray="3 3" className="text-ink/40" />
      <circle cx="32" cy="32" r="19" />
      <path d="M32 10v6M32 48v6M10 32h6M48 32h6" />
      <polygon points="32,17 36,32 32,47 28,32" className="fill-ink/5" />
      <circle cx="32" cy="32" r="2.8" fill="#8B2621" stroke="#8B2621" />
    </svg>
  );
}

const VALUE_CARDS = [
  {
    index: '۰۱',
    title: 'تطابق اصلی و رگه ثانویه',
    description:
      'الگوی تصمیم‌گیری تو در موقعیت‌های دوپهلوی اخلاقی و عملی، با دقت تطبیقی سنجیده می‌شود.',
  },
  {
    index: '۰۲',
    title: 'افشای «سایه استرس»',
    description:
      'ببین زیر فشار شدید روانی، خشم، انزوا یا کنترل‌گری، واکنش پنهان تو به کدام چهره نزدیک می‌شود.',
  },
  {
    index: '۰۳',
    title: 'کارت دفترچه و عادت روزانه',
    description:
      'پرونده استوری قابل اشتراک‌گذاری همراه با میکروعادت‌های روزانه متناسب با نقاط کور شخصیتی.',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-between px-4 py-8 sm:px-6 sm:py-12">
      <div className="space-y-8">
        <PaperFrame className="text-center">
          <div className="space-y-5">
            <JournalCompassEmblem />

            <p className="text-xs font-medium tracking-wide text-ink-muted">
              آزمون روان‌سنجی تطبیقی • نسخه دفترچه رستگاری
            </p>

            <h1 className="text-2xl font-bold leading-relaxed text-ink sm:text-3xl sm:leading-snug">
              در لحظه حقیقت، شبیه کدام شخصیت هستی — و زیر فشار به چه کسی تبدیل می‌شوی؟
            </h1>

            <p className="mx-auto max-w-xl text-sm leading-7 text-ink-muted sm:text-base">
              ۱۸ موقعیت واقعی و خاکستری؛ بدون سوالات کلیشه‌ای. کشف الگوی شخصیتی، سایه استرس و مسیر
              عادت‌سازی اختصاصی تو در ۴ دقیقه.
            </p>

            <InkDivider />

            <div className="flex flex-col items-center gap-4 pt-1">
              <Link
                href="/assess"
                className="group inline-flex min-h-[54px] w-full max-w-sm items-center justify-center gap-3 border border-ink bg-ink px-6 py-3.5 text-base font-semibold text-paper transition-all hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:w-auto"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full bg-wax ring-2 ring-paper/30 transition-transform group-hover:scale-110"
                />
                <span>باز کردن دفترچه و شروع آزمون</span>
              </Link>

              <ResumeSessionLink />
            </div>
          </div>
        </PaperFrame>

        <section aria-label="ویژگی‌های دفترچه" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {VALUE_CARDS.map((card) => (
            <div
              key={card.index}
              className="border border-ink-border bg-paper-card p-4 text-right transition-colors hover:border-ink/40"
            >
              <span className="font-mono text-xs font-semibold text-wax">{card.index}</span>
              <h2 className="mt-1.5 text-sm font-bold text-ink">{card.title}</h2>
              <p className="mt-1.5 text-xs leading-6 text-ink-muted">{card.description}</p>
            </div>
          ))}
        </section>
      </div>

      <FooterDisclaimer />
    </main>
  );
}
