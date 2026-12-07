'use client';

import { motion } from 'framer-motion';
import { useId } from 'react';
import { cn } from '@/lib/utils';

function roughCircle(r: number, seed: number, points = 56): string {
  const coords: string[] = [];
  for (let k = 0; k < points; k++) {
    const a = (k / points) * Math.PI * 2;
    const jitter =
      1 + 0.045 * Math.sin(k * 0.9 + seed) + 0.03 * Math.sin(k * 2.3 + seed * 2) + 0.02 * Math.sin(k * 5.1);
    const x = 50 + r * jitter * Math.cos(a);
    const y = 50 + r * jitter * Math.sin(a);
    coords.push(`${k === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${coords.join(' ')} Z`;
}

interface WaxSealProps {
  size?: number;
  glyph?: string;
  className?: string;
  animate?: boolean;
  seed?: number;
  broken?: boolean;
}

export function WaxSeal({
  size = 72,
  glyph = 'ر',
  className,
  animate = true,
  seed = 2,
  broken = false,
}: WaxSealProps) {
  const uid = useId().replace(/:/g, '');
  const outer = roughCircle(44, seed);
  const inner = roughCircle(31, seed + 3);

  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn('ink-rough drop-shadow-[0_6px_8px_rgba(102,26,22,0.35)]', className)}
      initial={animate ? { scale: 1.6, rotate: -18, opacity: 0 } : false}
      animate={{ scale: 1, rotate: broken ? 8 : -6, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 14 }}
      role="img"
      aria-label="مهر موم"
    >
      <defs>
        <radialGradient id={`wax-${uid}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#B5352C" />
          <stop offset="55%" stopColor="#8B2621" />
          <stop offset="100%" stopColor="#5E1713" />
        </radialGradient>
      </defs>
      <path d={outer} fill={`url(#wax-${uid})`} />
      <path d={inner} fill="none" stroke="rgba(245,241,232,0.55)" strokeWidth="1.6" />
      <path d={inner} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" transform="translate(0.8 0.8)" />
      <ellipse cx="34" cy="28" rx="10" ry="5" fill="rgba(255,255,255,0.18)" transform="rotate(-30 34 28)" />
      <text
        x="50"
        y="64"
        textAnchor="middle"
        fontSize="40"
        fontWeight="900"
        fill="rgba(245,241,232,0.92)"
        style={{ fontFamily: 'var(--font-estedad)' }}
      >
        {glyph}
      </text>
      {broken && (
        <path
          d="M50 8 L44 30 L56 44 L46 62 L54 92"
          fill="none"
          stroke="#F5F1E8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </motion.svg>
  );
}
