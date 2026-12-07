'use client';

import { motion } from 'framer-motion';
import { InkCompass } from '@/components/ink/Illustrations';
import { WaxSeal } from '@/components/ink/WaxSeal';
import {
  computeRadarPolygonPoints,
  computeRadarRingPoints,
  computeRadarLabelPoints,
  pointsToSvgString,
} from '@/lib/radarGeometry';

const SAMPLE_USER = { O: 7.2, C: 6.4, E: 4.1, A: 6.8, N: 5.3, HH: 8.1 };
const SAMPLE_CHAR = { O: 6, C: 7.6, E: 5, A: 5.2, N: 6.4, HH: 6.8 };

function MiniRadar() {
  const cx = 130;
  const cy = 115;
  const R = 62;
  const user = computeRadarPolygonPoints(SAMPLE_USER, cx, cy, R);
  const chr = computeRadarPolygonPoints(SAMPLE_CHAR, cx, cy, R);
  const labels = computeRadarLabelPoints(cx, cy, R + 22);

  return (
    <svg viewBox="0 0 260 230" className="h-auto w-full" aria-hidden="true">
      {[2, 4, 6, 8, 10].map((lvl) => (
        <polygon
          key={lvl}
          points={pointsToSvgString(computeRadarRingPoints(lvl, cx, cy, R))}
          fill="none"
          stroke="#D6CFC2"
          strokeWidth={lvl === 10 ? 1.3 : 0.8}
        />
      ))}
      {computeRadarRingPoints(10, cx, cy, R).map((p, i) => (
        <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#D6CFC2" strokeWidth="0.8" />
      ))}
      <motion.polygon
        points={pointsToSvgString(chr)}
        fill="rgba(139,38,33,0.1)"
        stroke="#8B2621"
        strokeWidth="1.8"
        strokeDasharray="5 4"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />
      <motion.polygon
        points={pointsToSvgString(user)}
        fill="rgba(20,20,19,0.16)"
        stroke="#141413"
        strokeWidth="2.2"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.7, duration: 0.9, ease: 'backOut' }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />
      {labels.map((l) => (
        <text
          key={l.key}
          x={l.x}
          y={l.y}
          textAnchor={l.textAnchor}
          dominantBaseline="central"
          fontSize="9.5"
          fontWeight="700"
          fill="#4A463F"
          style={{ fontFamily: 'var(--font-estedad)' }}
        >
          {l.labelFa}
        </text>
      ))}
    </svg>
  );
}

export function DossierPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[390px]">
      <InkCompass className="absolute -right-24 -top-16 -z-10 h-[360px] w-[360px] animate-spin-slow text-ink/15" />

      {/* back card */}
      <div
        className="ink-card-soft absolute inset-0 translate-x-4 translate-y-5 rotate-[5deg] bg-paper-deep"
        aria-hidden="true"
      />

      {/* main card */}
      <motion.div
        initial={{ opacity: 0, y: 30, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: -2.5 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="ink-card relative p-5"
      >
        <span className="tape -top-3 right-8 rotate-[-6deg]" />
        <span className="tape -top-3 left-8 rotate-[7deg]" />

        <div className="flex items-start justify-between border-b border-ink-border pb-3">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-ink-muted">پرونده شماره ۰۰۷</p>
            <p className="mt-1 text-2xl font-black leading-none text-ink">کاراکتر اصلی تو</p>
            <p className="mt-1 font-mono text-[10px] tracking-widest text-ink-muted">XXXX · 0w0</p>
          </div>
          <div className="text-left">
            <p className="font-display text-4xl text-ink">۸۷٪</p>
            <p className="text-[10px] font-bold text-wax">تطابق</p>
          </div>
        </div>

        <MiniRadar />

        <div className="mt-1 grid grid-cols-2 gap-2 border-t border-ink-border pt-3 text-[11px]">
          <div className="border border-ink-border bg-paper p-2">
            <p className="font-bold text-ink-muted">رگه ثانویه</p>
            <div className="mt-1.5 h-2 w-4/5 bg-ink/80" />
            <div className="mt-1 h-2 w-1/2 bg-ink/20" />
          </div>
          <div className="relative overflow-hidden border border-wax/40 bg-wax/5 p-2">
            <p className="font-bold text-wax">سایه استرس</p>
            <div className="mt-1.5 h-2 w-3/5 bg-wax/70 blur-[2px]" />
            <div className="mt-1 h-2 w-4/5 bg-wax/30 blur-[2px]" />
          </div>
        </div>
      </motion.div>

      <div className="absolute -bottom-7 -left-5">
        <WaxSeal size={86} glyph="سایه" seed={5} />
      </div>
      <div className="absolute -right-4 top-24 hidden sm:block" style={{ ['--r' as string]: '-8deg' }}>
        <span className="stamp animate-float bg-paper-card/80 text-sm">تأیید شد</span>
      </div>
    </div>
  );
}
