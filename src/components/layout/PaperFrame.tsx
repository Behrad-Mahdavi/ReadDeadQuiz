import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PaperFrameProps {
  children: ReactNode;
  className?: string;
}

function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn('pointer-events-none h-5 w-5 text-ink/40', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M2 14V2h12" />
      <path d="M5 9V5h4" />
    </svg>
  );
}

export function InkDivider({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-2', className)} aria-hidden="true">
      <span className="h-px flex-1 bg-ink-border" />
      <svg
        viewBox="0 0 24 12"
        className="h-3 w-6 text-ink-muted/60"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <path d="M2 6h6l4-4 4 4h6" />
        <circle cx="12" cy="8" r="1.2" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-ink-border" />
    </div>
  );
}

export function PaperFrame({ children, className }: PaperFrameProps) {
  return (
    <div
      className={cn(
        'relative border border-ink-border bg-paper-card p-6 sm:p-8 shadow-[0_2px_18px_rgba(20,20,19,0.04)]',
        className
      )}
    >
      <CornerOrnament className="absolute top-2.5 right-2.5 rotate-90" />
      <CornerOrnament className="absolute top-2.5 left-2.5" />
      <CornerOrnament className="absolute bottom-2.5 right-2.5 rotate-180" />
      <CornerOrnament className="absolute bottom-2.5 left-2.5 -rotate-90" />
      {children}
    </div>
  );
}
