'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Fade-up reveal on scroll */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 22,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Hand-drawn wavy underline that draws itself under the wrapped text */
export function InkUnderline({
  children,
  className,
  color = '#8B2621',
  delay = 0.4,
}: {
  children: ReactNode;
  className?: string;
  color?: string;
  delay?: number;
}) {
  return (
    <span className={cn('relative inline-block', className)}>
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 14"
        preserveAspectRatio="none"
        className="ink-rough absolute -bottom-2 left-0 right-0 h-3 w-full"
      >
        <motion.path
          d="M2 9 C 20 2, 36 14, 56 7 S 92 2, 112 8 S 160 13, 198 5"
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay, ease: 'easeInOut' }}
        />
      </svg>
    </span>
  );
}

/** Infinite horizontal marquee strip */
export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const row = [...items, ...items];
  return (
    <div dir="ltr" className={cn('overflow-hidden', className)} aria-hidden="true">
      <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap py-4">
        {row.map((item, idx) => (
          <span key={`${item}-${idx}`} className="flex items-center gap-10 text-lg font-black sm:text-2xl">
            <span dir="rtl">{item}</span>
            <span className="text-wax">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
