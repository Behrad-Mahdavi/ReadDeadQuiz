'use client';

import { motion } from 'framer-motion';
import { toFa } from '@/lib/fa';
import { cn } from '@/lib/utils';

interface OptionButtonProps {
  index: number;
  label: string;
  isSelected: boolean;
  isSubmitting: boolean;
  onSelect: () => void;
}

export function OptionButton({
  index,
  label,
  isSelected,
  isSubmitting,
  onSelect,
}: OptionButtonProps) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      disabled={isSubmitting}
      aria-pressed={isSelected}
      aria-busy={isSelected && isSubmitting}
      whileHover={isSubmitting ? undefined : { x: -4 }}
      whileTap={isSubmitting ? undefined : { scale: 0.99 }}
      className={cn(
        'group relative flex min-h-[60px] w-full items-start gap-4 border-[1.5px] px-4 py-4 text-right transition-colors duration-150',
        'disabled:cursor-not-allowed',
        isSelected
          ? 'border-ink bg-ink text-paper shadow-[-4px_4px_0_0_#8B2621]'
          : 'border-ink/25 bg-paper-card text-ink hover:border-ink hover:bg-paper-card hover:shadow-[-4px_4px_0_0_#141413]',
        isSubmitting && !isSelected && 'opacity-50'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border-[1.5px] text-sm font-black transition-colors',
          isSelected
            ? 'border-paper bg-wax text-paper'
            : 'border-ink bg-paper text-ink group-hover:bg-ink group-hover:text-paper'
        )}
      >
        {toFa(index + 1)}
      </span>

      <span className="flex-1 text-[15px] font-medium leading-8 sm:text-base">{label}</span>
    </motion.button>
  );
}
