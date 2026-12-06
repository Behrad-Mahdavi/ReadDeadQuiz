'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface InkProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function InkProgress({ currentStep, totalSteps }: InkProgressProps) {
  const shouldReduceMotion = useReducedMotion();
  const filledCount = Math.max(0, Math.min(totalSteps, currentStep - 1));

  return (
    <div className="space-y-2" aria-label={`گام ${currentStep} از ${totalSteps}`}>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>صفحه {currentStep} از {totalSteps}</span>
        <span className="tracking-wide">دفترچه ثبت تصمیم</span>
      </div>

      <div className="grid grid-cols-18 gap-1 sm:gap-1.5" role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={totalSteps}>
        {Array.from({ length: totalSteps }, (_, idx) => {
          const isCompleted = idx < filledCount;
          const isCurrent = idx === filledCount;

          return (
            <div
              key={idx}
              className={cn(
                'relative h-2.5 overflow-hidden border border-ink-border/90 bg-paper transition-colors',
                isCurrent && 'border-ink/70'
              )}
            >
              {isCompleted && (
                <motion.div
                  initial={shouldReduceMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: 'easeOut' }}
                  style={{ transformOrigin: 'right' }}
                  className="h-full w-full bg-ink"
                />
              )}
              {isCurrent && (
                <div className="h-full w-full bg-wax/45" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
