import Link from 'next/link';
import type { HonorMetrics } from '@/lib/journal/honor';
import type { ClaimedSessionSummaryDTO } from '@/lib/journal/types';
import { toFa } from '@/lib/fa';

interface HonorMeterProps {
  honor: HonorMetrics;
  claimedSession: ClaimedSessionSummaryDTO | null;
}

export function HonorMeter({ honor, claimedSession }: HonorMeterProps) {
  // Map [-100..+100] -> [0..100]%
  const positionPercent = Math.max(0, Math.min(100, ((honor.honorScore + 100) / 200) * 100));
  const signed = honor.honorScore >= 0 ? `+${toFa(honor.honorScore)}` : `-${toFa(Math.abs(honor.honorScore))}`;

  return (
    <section className="ink-card space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">شاخص شرافت</p>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-display text-5xl text-ink">{honor.level}</span>
            <span className="font-mono text-sm font-bold text-ink-muted" dir="ltr">
              {signed}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="border-[1.5px] border-ink bg-paper px-4 py-2 text-center">
            <p className="font-display text-3xl leading-none text-ink">{toFa(honor.currentStreakDays)}</p>
            <p className="mt-1 text-[10px] font-black text-wax">روز پیاپی</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="relative h-4 border-[1.5px] border-ink bg-gradient-to-l from-ink/25 via-paper to-wax/40">
          <div
            className="absolute -top-2 h-8 w-2 border border-paper bg-ink shadow-[0_0_0_1.5px_#141413] transition-all duration-500"
            style={{ left: `calc(${positionPercent}% - 4px)` }}
            aria-label={`امتیاز شرافت ${honor.honorScore}`}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-black">
          <span className="text-wax">سایه</span>
          <span className="text-ink-muted">تعادل</span>
          <span className="text-ink">رستگاری</span>
        </div>
      </div>

      {claimedSession && (
        <Link
          href={`/result/${claimedSession.sessionId}`}
          className="inline-flex items-center gap-2 border-b-2 border-wax pb-0.5 text-sm font-black text-ink transition-colors hover:text-wax"
        >
          پرونده {claimedSession.primaryNameFa} ←
        </Link>
      )}
    </section>
  );
}
