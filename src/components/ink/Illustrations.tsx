'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Animated hand-drawn compass emblem */
export function InkCompass({ className }: { className?: string }) {
  const draw = (delay: number) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: 1.4, delay, ease: 'easeInOut' as const },
  });

  return (
    <svg
      viewBox="0 0 320 320"
      aria-hidden="true"
      className={cn('ink-rough', className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <motion.circle cx="160" cy="160" r="148" strokeWidth="1.4" strokeDasharray="3 7" {...draw(0)} />
      <motion.circle cx="160" cy="160" r="128" strokeWidth="2.2" {...draw(0.2)} />
      <motion.circle cx="160" cy="160" r="98" strokeWidth="1.2" {...draw(0.4)} />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * 10 * Math.PI) / 180;
        const long = i % 9 === 0;
        const r1 = 128;
        const r2 = long ? 112 : 119;
        return (
          <line
            key={i}
            x1={160 + r1 * Math.cos(a)}
            y1={160 + r1 * Math.sin(a)}
            x2={160 + r2 * Math.cos(a)}
            y2={160 + r2 * Math.sin(a)}
            strokeWidth={long ? 2.4 : 1.2}
          />
        );
      })}
      <motion.path d="M160 18 V60 M160 260 V302 M18 160 H60 M260 160 H302" strokeWidth="2.6" {...draw(0.6)} />
      <motion.g
        initial={{ rotate: -40 }}
        animate={{ rotate: [-40, 18, 6, 12] }}
        transition={{ duration: 2.2, delay: 0.8, ease: 'easeOut' }}
        style={{ originX: '160px', originY: '160px', transformBox: 'fill-box' }}
      >
        <polygon points="160,64 176,160 160,256 144,160" fill="rgba(20,20,19,0.08)" strokeWidth="2" />
        <polygon points="160,64 176,160 144,160" fill="#8B2621" stroke="#8B2621" strokeWidth="1.5" />
      </motion.g>
      <circle cx="160" cy="160" r="7" fill="#141413" stroke="#F5F1E8" strokeWidth="2.5" />
    </svg>
  );
}

/** Quill feather glyph */
export function InkQuill({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M52 8C34 10 20 22 16 42l-6 14 14-6c20-4 32-18 28-42Z" fill="rgba(20,20,19,0.06)" />
      <path d="M52 8 16 42M32 24l12 4M26 32l12 4M20 40l10 2" />
    </svg>
  );
}

export function InkArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 16"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M38 8H4M12 2 4 8l8 6" />
    </svg>
  );
}
