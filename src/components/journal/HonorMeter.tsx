import Link from 'next/link';
import type { HonorMetrics } from '@/lib/journal/honor';
import type { ClaimedSessionSummaryDTO } from '@/lib/journal/types';

interface HonorMeterProps {
  honor: HonorMetrics;
  claimedSession: ClaimedSessionSummaryDTO | null;
}

export function HonorMeter({ honor, claimedSession }: HonorMeterProps) {
  // Map [-100..+100] -> [0..100]%
  const positionPercent = Math.max(0, Math.min(100, ((honor.honorScore + 100) / 200) * 100));

  return (
    <section className="space-y-4 border border-ink-border bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-ink-muted">شاخص شرافت دفترچه</p>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="text-xl font-bold text-ink">{honor.level}</span>
            <span className="font-mono text-xs text-ink-muted">
              ({honor.honorScore >= 0 ? `+${honor.honorScore}` : honor.honorScore})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="border border-ink-border bg-paper-card px-3 py-1.5 text-xs">
            <span className="text-ink-muted">استریک: </span>
            <strong className="font-mono text-ink">{honor.currentStreakDays}</strong>
            <span className="text-ink-muted"> روز</span>
          </div>

          {claimedSession && (
            <Link
              href={`/result/${claimedSession.sessionId}`}
              className="border-b border-ink-muted/50 pb-0.5 text-xs font-medium text-ink-muted transition-colors hover:border-ink hover:text-ink"
            >
              پرونده {claimedSession.primaryNameFa} ←
            </Link>
          )}
        </div>
      </div>

      {/* Horizontal Ink Honor Bar */}
      <div className="space-y-1.5">
        <div className="relative h-3 w-full border border-ink-border bg-gradient-to-l from-ink/15 via-paper-card to-wax/20">
          <div
            className="absolute top-1/2 h-5 w-1.5 -translate-y-1/2 bg-ink transition-all duration-300"
            style={{ left: `calc(${positionPercent}% - 3px)` }}
            aria-label={`امتیاز شرافت ${honor.honorScore}`}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-medium">
          <span className="text-wax">سایه</span>
          <span className="text-ink-muted">تعادل</span>
          <span className="text-ink">رستگاری</span>
        </div>
      </div>
    </section>
  );
}
