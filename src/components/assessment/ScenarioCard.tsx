'use client';

import { AnimatePresence, motion } from 'framer-motion';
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
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={scenario.id}
        initial={{ opacity: 0, rotateY: -14, x: 24 }}
        animate={{ opacity: 1, rotateY: 0, x: 0 }}
        exit={{ opacity: 0, rotateY: 14, x: -24 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1200, transformOrigin: 'right center' }}
        className="space-y-7"
      >
        <div className="relative space-y-4">
          <span
            aria-hidden="true"
            className="font-display absolute -right-1 -top-7 select-none text-7xl leading-none text-wax/20"
          >
            ”
          </span>
          <h2 className="font-display relative text-xl leading-[2.1rem] text-ink sm:text-[1.7rem] sm:leading-[2.6rem]">
            {scenario.promptFa}
          </h2>

          {scenario.contextHintFa && (
            <p className="border-r-[3px] border-wax bg-wax/5 py-2 pr-3 text-xs font-bold leading-7 text-ink-muted">
              {scenario.contextHintFa}
            </p>
          )}
        </div>

        <div className="space-y-3" role="group" aria-label="گزینه‌های پاسخ">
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

        <p className="hidden text-center text-[11px] font-bold text-ink-muted sm:block">
          با کلیدهای <kbd className="border border-ink/40 bg-paper px-1.5">۱</kbd> تا{' '}
          <kbd className="border border-ink/40 bg-paper px-1.5">۴</kbd> هم می‌توانی انتخاب کنی.
        </p>
      </motion.div>
    </AnimatePresence>
  );
}
