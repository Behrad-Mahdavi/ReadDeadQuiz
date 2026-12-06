import type { HonorMilestone } from '@/lib/journal/honor';
import { cn } from '@/lib/utils';

interface RedemptionGridProps {
  completedDaysCount: number;
  milestones: HonorMilestone[];
}

export function RedemptionGrid({ completedDaysCount, milestones }: RedemptionGridProps) {
  const milestoneDays = new Set<number>([3, 7, 14, 21]);

  return (
    <section className="space-y-4 border border-ink-border bg-paper p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">نقشه ۲۱ روزه دفترچه</h2>
        <span className="font-mono text-xs text-ink-muted">
          {Math.min(21, completedDaysCount)} / 21
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 21 }, (_, idx) => {
          const day = idx + 1;
          const isFilled = day <= completedDaysCount;
          const isMilestone = milestoneDays.has(day);

          return (
            <div
              key={day}
              className={cn(
                'flex h-9 items-center justify-center border font-mono text-xs transition-colors',
                isFilled
                  ? 'border-ink bg-ink text-paper'
                  : isMilestone
                    ? 'border-wax/60 bg-wax/5 text-wax'
                    : 'border-ink-border bg-paper-card text-ink-muted'
              )}
            >
              {day}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
        {milestones.map((m) => (
          <div
            key={m.day}
            className={cn(
              'border px-2.5 py-2 text-[11px]',
              m.unlocked
                ? 'border-ink bg-paper-card text-ink'
                : 'border-ink-border/70 bg-paper text-ink-muted/80'
            )}
          >
            <p className="font-mono font-semibold">روز {m.day}</p>
            <p className="mt-0.5 leading-4">{m.titleFa}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
