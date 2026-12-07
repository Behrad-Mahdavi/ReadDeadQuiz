'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { WaxSeal } from '@/components/ink/WaxSeal';
import { toFa } from '@/lib/fa';
import type { PublicCharacterSummary } from '@/types/assessment';

interface ShadowRevealProps {
  shadow: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
}

export function ShadowReveal({ shadow }: ShadowRevealProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  return (
    <section className="relative overflow-hidden border-2 border-ink bg-ink p-6 text-paper shadow-[8px_8px_0_0_#8B2621] sm:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(135deg, #F5F1E8 0 1px, transparent 1px 14px)',
        }}
      />

      <div className="relative space-y-2">
        <p className="eyebrow !text-paper/70 before:!bg-wax">پرونده محرمانه · سایه استرس</p>
        <h2 className="font-display text-2xl sm:text-4xl">زیر فشار شدید به چه کسی تبدیل می‌شوی؟</h2>
      </div>

      <AnimatePresence mode="wait">
        {!isRevealed ? (
          <motion.div
            key="sealed"
            exit={{ opacity: 0, scale: 0.9, filter: 'blur(6px)' }}
            transition={{ duration: 0.3 }}
            className="relative mt-8 flex flex-col items-center gap-6 py-4 text-center"
          >
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              aria-label="شکستن مهر و مشاهده سایه استرس"
              className="group relative"
            >
              <motion.div
                animate={{ rotate: [0, -3, 3, -2, 0] }}
                transition={{ duration: 3, repeat: Infinity, repeatDelay: 1.5 }}
              >
                <WaxSeal size={150} glyph="؟" seed={11} animate={false} />
              </motion.div>
              <span className="pointer-events-none absolute -inset-4 rounded-full border border-dashed border-paper/30 transition-all group-hover:scale-105" />
            </button>
            <p className="max-w-md text-sm font-medium leading-8 text-paper/75">
              وقتی فرسودگی، تهدید یا از دست دادن کنترل به اوج می‌رسد، مکانیزم دفاعی پنهانت چهره دیگری را
              بیدار می‌کند. برای شکستن مهر ضربه بزن.
            </p>
            <button type="button" onClick={() => setIsRevealed(true)} className="btn-paper !border-paper !bg-paper">
              شکستن مهر و دیدن سایه
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="revealed"
            initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-paper/25 py-5">
              <div>
                <h3 className="font-display text-4xl sm:text-5xl">{shadow.character.name_fa}</h3>
                <p className="mt-1 font-mono text-[11px] font-bold tracking-[0.2em] text-paper/60">
                  {shadow.character.name_en.toUpperCase()} · {shadow.character.mbti} ·{' '}
                  {shadow.character.enneagram}
                </p>
              </div>
              <div className="text-center">
                <p className="font-display text-5xl text-wax [-webkit-text-stroke:1px_#F5F1E8]">
                  {toFa(shadow.matchPercentage)}٪
                </p>
                <p className="text-[11px] font-black text-paper/70">هم‌پوشانی بحران</p>
              </div>
            </div>

            <p className="text-base font-medium leading-9 text-paper/90">
              {shadow.character.archetype_summary_fa}
            </p>

            <p className="border-r-[3px] border-wax bg-wax/15 py-3 pr-4 text-sm font-medium leading-8 text-paper/80">
              تحلیل فشار: زیر استرس حاد، نظم و سازگاری افت می‌کنند و تنش هیجانی بالا می‌رود؛ شناخت این الگو
              کمک می‌کند پیش از واکنش خودکار، ترمز آگاهانه بکشی.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
