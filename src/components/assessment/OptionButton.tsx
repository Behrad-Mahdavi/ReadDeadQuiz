'use client';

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
    <button
      type="button"
      onClick={onSelect}
      disabled={isSubmitting}
      aria-pressed={isSelected}
      aria-busy={isSelected && isSubmitting}
      className={cn(
        'group relative flex min-h-[52px] w-full items-start gap-3 border px-4 py-3.5 text-right transition-all duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        'disabled:cursor-not-allowed disabled:opacity-70',
        isSelected
          ? 'border-ink bg-ink/[0.06] text-ink shadow-[inset_0_0_0_1px_#141413]'
          : 'border-ink-border bg-paper hover:border-ink/60 hover:bg-paper-card text-ink'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-semibold transition-colors',
          isSelected
            ? 'border-ink bg-ink text-paper'
            : 'border-ink-border bg-paper-card text-ink-muted group-hover:border-ink/60 group-hover:text-ink'
        )}
      >
        {index + 1}
      </span>

      <span className="flex-1 text-sm leading-7 sm:text-[15px]">{label}</span>
    </button>
  );
}
