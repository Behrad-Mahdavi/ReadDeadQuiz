import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PaperFrameProps {
  children: ReactNode;
  className?: string;
  /** Show ring-binder spine on the right edge */
  binder?: boolean;
  /** Ruled notebook lines in the background */
  lined?: boolean;
}

export function InkDivider({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-2', className)} aria-hidden="true">
      <span className="h-px flex-1 bg-ink/20" />
      <svg viewBox="0 0 40 14" className="h-3.5 w-10 text-ink" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M2 7h10l4-5 4 10 4-5h14" />
      </svg>
      <span className="h-px flex-1 bg-ink/20" />
    </div>
  );
}

export function PaperFrame({ children, className, binder = true, lined = false }: PaperFrameProps) {
  return (
    <div
      className={cn(
        'ink-card relative p-5 sm:p-8',
        binder && 'binder pr-10 sm:pr-14',
        lined && 'paper-lines',
        className
      )}
    >
      {children}
    </div>
  );
}
