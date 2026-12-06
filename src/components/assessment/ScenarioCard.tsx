'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { InkDivider } from '@/components/layout/PaperFrame';
import type { PublicScenarioDTO } from '@/types/assessment';
import { OptionButton } from './OptionButton';

interface ScenarioCardProps {
  scenario: PublicScenarioDTO;
  selectedOptionId: string | null;
  isSubmitting: boolean;
  onSelectOption: (optionId: string) => void;
}

export function ScenarioCard({
  scenario,
  selectedOptionId,
  isSubmitting,
  onSelectOption,
}: ScenarioCardProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={scenario.id}
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: 'easeOut' }}
        className="space-y-5"
      >
        <div className="space-y-3">
          <h2 className="text-lg font-bold leading-relaxed text-ink sm:text-xl sm:leading-8">
            {scenario.promptFa}
          </h2>

          {scenario.contextHintFa && (
            <p className="border-r-2 border-wax/60 pr-3 text-xs leading-6 text-ink-muted">
              {scenario.contextHintFa}
            </p>
          )}
        </div>

        <InkDivider />

        <div className="space-y-2.5" role="group" aria-label="گزینه‌های پاسخ">
          {scenario.options.map((option, idx) => (
            <OptionButton
              key={option.id}
              index={idx}
              label={option.labelFa}
              isSelected={selectedOptionId === option.id}
              isSubmitting={isSubmitting}
              onSelect={() => onSelectOption(option.id)}
            />
          ))}
        </div>

        <p className="hidden text-center text-[11px] text-ink-muted/80 sm:block">
          می‌توانی با کلیدهای ۱ تا ۴ روی کیبورد هم انتخاب کنی.
        </p>
      </motion.div>
    </AnimatePresence>
  );
}
