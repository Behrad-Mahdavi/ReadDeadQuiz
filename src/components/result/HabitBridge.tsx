'use client';

import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';
import { TRAIT_LABELS_FA } from '@/lib/radarGeometry';
import type { StarterHabitDTO } from '@/types/assessment';

interface HabitBridgeProps {
  sessionId: string;
  isOwner: boolean;
  primarySlug: string;
  primaryNameFa: string;
  starterHabits: StarterHabitDTO[];
}

export function HabitBridge({
  sessionId,
  isOwner,
  primarySlug,
  primaryNameFa,
  starterHabits,
}: HabitBridgeProps) {
  if (!isOwner) {
    return (
      <section className="border border-ink bg-ink p-6 text-paper">
        <div className="space-y-3">
          <p className="text-xs text-paper/75">آزمون تطبیقی شخصیت</p>
          <h2 className="text-xl font-bold leading-snug">
            تو در لحظه حقیقت شبیه کدام شخصیتی؟
          </h2>
          <p className="text-xs leading-6 text-paper/80">
            این پرونده متعلق به دوست توست. در ۱۸ موقعیت واقعی شرکت کن و کاراکتر اصلی و سایه
            استرس خودت را کشف کن.
          </p>
          <div className="pt-2">
            <Link
              href="/assess"
              className="inline-flex min-h-[46px] items-center justify-center border border-paper bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-paper/90"
            >
              شروع آزمون من
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4 border border-ink-border bg-paper p-5 sm:p-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-wax">گام بعدی • دفترچه رستگاری ۲۱ روزه</p>
        <h2 className="text-lg font-bold text-ink">
          میکروعادت‌های پیشنهادی برای تعادل الگوی {primaryNameFa}
        </h2>
        <p className="text-xs leading-6 text-ink-muted">
          برای تبدیل این بینش به تغییر رفتار واقعی، عادت‌های متناسب با نقاط حساس بردارت آماده
          شده‌اند:
        </p>
      </div>

      <ul className="space-y-2.5">
        {starterHabits.slice(0, 2).map((habit, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 border border-ink-border bg-paper-card p-3.5"
          >
            <span className="shrink-0 border border-ink-border bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
              {TRAIT_LABELS_FA[habit.target_trait] ?? habit.target_trait}
            </span>
            <span className="text-sm leading-6 text-ink">{habit.title_fa}</span>
          </li>
        ))}
      </ul>

      <div className="pt-1">
        <Link
          href={`/journal?session=${sessionId}`}
          onClick={() =>
            trackEvent('habit_waitlist_or_claim_clicked', {
              primary_slug: primarySlug,
            })
          }
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-ink bg-ink px-6 py-3 text-sm font-semibold text-paper transition-colors hover:bg-ink/90 sm:w-auto"
        >
          قفل‌گشایی دفترچه و شروع عادت‌های من
        </Link>
      </div>
    </section>
  );
}
