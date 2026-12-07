'use client';

import { motion } from 'framer-motion';
import { toFa } from '@/lib/fa';
import { cn } from '@/lib/utils';

interface InkProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function InkProgress({ currentStep, totalSteps }: InkProgressProps) {
  const filledCount = Math.max(0, Math.min(totalSteps, currentStep - 1));

  return (
    <div className="space-y-4" aria-label={`گام ${currentStep} از ${totalSteps}`}>
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <motion.span
            key={currentStep}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35 }}
            className="font-display text-outline text-6xl leading-none sm:text-7xl"
          >
            {toFa(currentStep)}
          </motion.span>
          <span className="pb-1.5 text-sm font-black text-ink-muted">از {toFa(totalSteps)}</span>
        </div>
        <span className="pb-1.5 text-xs font-bold tracking-wide text-wax">صفحه دفترچه</span>
      </div>

      <div
        className="flex items-end gap-[3px] sm:gap-1"
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
      >
        {Array.from({ length: totalSteps }, (_, idx) => {
          const isCompleted = idx < filledCount;
          const isCurrent = idx === filledCount;
          const tall = 14 + ((idx * 7) % 5) * 1.5; // hand-drawn height variance

          return (
            <div key={idx} className="relative flex-1" style={{ height: 26 }}>
              <div
                className={cn(
                  'absolute bottom-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink/15',
                  isCurrent && 'bg-wax/40'
                )}
                style={{ height: tall }}
              />
              {isCompleted && (
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="absolute bottom-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink"
                  style={{ height: tall, transformOrigin: 'bottom' }}
                />
              )}
              {isCurrent && (
                <motion.div
                  animate={{ opacity: [1, 0.35, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                  className="absolute bottom-0 left-1/2 h-[26px] w-[4px] -translate-x-1/2 rounded-full bg-wax"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
