'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { PublicCharacterSummary } from '@/types/assessment';

interface ShadowRevealProps {
  shadow: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
}

export function ShadowReveal({ shadow }: ShadowRevealProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="border border-wax/40 bg-paper p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-wax">پرونده محرمانه • سایه استرس</p>
          <h2 className="text-lg font-bold text-ink">
            زیر فشار شدید به چه کسی تبدیل می‌شوی؟
          </h2>
        </div>

        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-wax bg-wax text-xs font-bold text-paper shadow-sm"
        >
          مهر
        </span>
      </div>

      <AnimatePresence mode="wait">
        {!isRevealed ? (
          <motion.div
            key="sealed"
            initial={false}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="mt-4 space-y-4"
          >
            <p className="text-xs leading-6 text-ink-muted">
              هنگامی که فرسودگی، تهدید یا از دست دادن کنترل به اوج می‌رسد، مکانیزم دفاعی پنهان تو
              چهره دیگری را بیدار می‌کند. برای شکستن مهر کلیک کن.
            </p>
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-wax bg-wax px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-wax/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wax"
            >
              شکستن مهر و مشاهده سایه استرس
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="revealed"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeOut' }}
            className="mt-4 space-y-3 border-t border-wax/25 pt-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-xl font-bold text-ink">{shadow.character.name_fa}</h3>
                <p className="font-mono text-xs text-ink-muted">
                  {shadow.character.name_en} • {shadow.character.mbti} •{' '}
                  {shadow.character.enneagram}
                </p>
              </div>
              <span className="border border-wax/40 bg-wax/10 px-2.5 py-1 font-mono text-xs font-semibold text-wax">
                هم‌پوشانی بحران: {shadow.matchPercentage}%
              </span>
            </div>

            <p className="text-sm leading-7 text-ink">
              {shadow.character.archetype_summary_fa}
            </p>

            <p className="text-xs leading-6 text-ink-muted">
              تحلیل فشار: زیر استرس حاد، نظم و سازگاری افت می‌کنند و تنش هیجانی بالا می‌رود؛
              شناخت این الگو کمک می‌کند پیش از واکنش خودکار، ترمز آگاهانه بکشی.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
