'use client';

import Link from 'next/link';
import { InkArrow } from '@/components/ink/Illustrations';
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
      <section className="relative overflow-hidden border-2 border-ink bg-paper-deep p-7 text-center shadow-[6px_6px_0_0_#141413] sm:p-10">
        <p className="eyebrow justify-center">آزمون تطبیقی شخصیت</p>
        <h2 className="font-display mt-4 text-3xl sm:text-4xl">تو در لحظه حقیقت شبیه کدام شخصیتی؟</h2>
        <p className="mx-auto mt-4 max-w-md text-sm font-medium leading-8 text-ink-muted">
          این پرونده متعلق به دوست توست. در ۱۸ موقعیت واقعی شرکت کن و کاراکتر اصلی و سایه استرس خودت را
          کشف کن.
        </p>
        <Link href="/assess" className="btn-ink mt-7 text-base">
          شروع آزمون من
          <InkArrow className="h-4 w-8" />
        </Link>
      </section>
    );
  }

  return (
    <section className="ink-card space-y-6 p-6 sm:p-8">
      <div className="space-y-2">
        <p className="eyebrow">گام بعدی · دفترچه رستگاری ۲۱ روزه</p>
        <h2 className="font-display text-2xl sm:text-3xl">
          میکروعادت‌های پیشنهادی برای تعادل الگوی {primaryNameFa}
        </h2>
        <p className="text-sm font-medium leading-8 text-ink-muted">
          برای تبدیل این بینش به تغییر رفتار واقعی، عادت‌های متناسب با نقاط حساس بردارت آماده شده‌اند:
        </p>
      </div>

      <ul className="space-y-3">
        {starterHabits.slice(0, 2).map((habit, idx) => (
          <li key={idx} className="flex items-start gap-4 border-[1.5px] border-ink bg-paper p-4">
            <span className="shrink-0 bg-ink px-2.5 py-1 text-[11px] font-black text-paper">
              {TRAIT_LABELS_FA[habit.target_trait] ?? habit.target_trait}
            </span>
            <span className="text-sm font-bold leading-8 text-ink">{habit.title_fa}</span>
          </li>
        ))}
      </ul>

      <Link
        href={`/journal?session=${sessionId}`}
        onClick={() =>
          trackEvent('habit_waitlist_or_claim_clicked', {
            primary_slug: primarySlug,
          })
        }
        className="btn-ink w-full text-base sm:w-auto"
      >
        قفل‌گشایی دفترچه و شروع عادت‌های من
        <InkArrow className="h-4 w-8" />
      </Link>
    </section>
  );
}
