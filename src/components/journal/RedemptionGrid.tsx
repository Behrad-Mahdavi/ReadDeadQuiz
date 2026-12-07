import type { HonorMilestone } from '@/lib/journal/honor';
import { toFa } from '@/lib/fa';
import { cn } from '@/lib/utils';

interface RedemptionGridProps {
  completedDaysCount: number;
  milestones: HonorMilestone[];
}

export function RedemptionGrid({ completedDaysCount, milestones }: RedemptionGridProps) {
  const milestoneDays = new Set<number>([3, 7, 14, 21]);

  return (
    <section className="ink-card-soft space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="eyebrow">مسیر ۲۱ روزه</p>
          <h2 className="font-display mt-2 text-2xl">نقشه رستگاری</h2>
        </div>
        <span className="font-display text-outline text-4xl">
          {toFa(Math.min(21, completedDaysCount))}
          <span className="text-lg">/۲۱</span>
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
                'relative flex aspect-square items-center justify-center border-[1.5px] text-sm font-black transition-colors',
                isFilled
                  ? 'border-ink bg-ink text-paper'
                  : isMilestone
                    ? 'border-wax bg-wax/10 text-wax'
                    : 'border-ink/25 bg-paper-card text-ink-muted'
              )}
            >
              {toFa(day)}
              {isMilestone && !isFilled && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-wax" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {milestones.map((m) => (
          <div
            key={m.day}
            className={cn(
              'border-[1.5px] p-3 text-[11px]',
              m.unlocked ? 'border-ink bg-ink text-paper' : 'border-ink/25 bg-paper text-ink-muted'
            )}
          >
            <p className={cn('font-display text-lg', m.unlocked ? 'text-paper' : 'text-ink/50')}>
              روز {toFa(m.day)}
            </p>
            <p className="mt-0.5 font-bold leading-5">{m.unlocked ? m.titleFa : '🔒 ' + m.titleFa}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
