'use client';

import { motion } from 'framer-motion';
import type { TraitVector } from '@/lib/psychometricEngine';
import {
  computeRadarLabelPoints,
  computeRadarPolygonPoints,
  computeRadarRingPoints,
  pointsToSvgString,
  RADAR_TRAIT_ORDER,
} from '@/lib/radarGeometry';

interface RadarChartProps {
  userVector: TraitVector;
  characterVector: TraitVector;
  characterNameFa: string;
}

const CX = 190;
const CY = 165;
const MAX_R = 104;
const LABEL_R = 132;
const RING_LEVELS = [2, 4, 6, 8, 10];

export function RadarChart({ userVector, characterVector, characterNameFa }: RadarChartProps) {
  const userPoints = computeRadarPolygonPoints(userVector, CX, CY, MAX_R);
  const charPoints = computeRadarPolygonPoints(characterVector, CX, CY, MAX_R);
  const labelPoints = computeRadarLabelPoints(CX, CY, LABEL_R);
  const outerPoints = computeRadarRingPoints(10, CX, CY, MAX_R);

  return (
    <div className="space-y-5">
      <div className="mx-auto max-w-[420px]">
        <svg
          viewBox="0 0 380 330"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`نمودار راداری ۶ بعدی مقایسه تو با ${characterNameFa}`}
        >
          {RING_LEVELS.map((level) => (
            <polygon
              key={level}
              points={pointsToSvgString(computeRadarRingPoints(level, CX, CY, MAX_R))}
              fill={level === 10 ? 'rgba(236,229,212,0.35)' : 'none'}
              stroke={level === 10 ? '#141413' : '#D6CFC2'}
              strokeWidth={level === 10 ? 1.4 : 0.9}
              strokeDasharray={level === 6 ? '3 3' : undefined}
            />
          ))}

          {outerPoints.map((pt, idx) => (
            <line
              key={RADAR_TRAIT_ORDER[idx]}
              x1={CX}
              y1={CY}
              x2={pt.x}
              y2={pt.y}
              stroke="#D6CFC2"
              strokeWidth="0.9"
            />
          ))}

          <motion.polygon
            points={pointsToSvgString(charPoints)}
            fill="rgba(139, 38, 33, 0.09)"
            stroke="#8B2621"
            strokeWidth="2"
            strokeDasharray="6 4"
            initial={{ opacity: 0, scale: 0.5 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          />

          <motion.polygon
            points={pointsToSvgString(userPoints)}
            fill="rgba(20, 20, 19, 0.16)"
            stroke="#141413"
            strokeWidth="2.6"
            initial={{ opacity: 0, scale: 0.3 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: 'backOut' }}
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          />

          {userPoints.map((pt) => (
            <circle key={pt.key} cx={pt.x} cy={pt.y} r="4" fill="#141413" stroke="#FAF7F0" strokeWidth="1.5" />
          ))}

          {labelPoints.map((lbl) => (
            <text
              key={lbl.key}
              x={lbl.x}
              y={lbl.y}
              textAnchor={lbl.textAnchor}
              dominantBaseline="central"
              fontSize="12"
              fontWeight="800"
              fill="#141413"
              style={{ fontFamily: 'var(--font-estedad)' }}
            >
              {lbl.labelFa}
            </text>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-bold text-ink-muted">
        <div className="flex items-center gap-2">
          <span className="inline-block h-[3px] w-7 bg-ink" />
          <span>بردار تو</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-7 border-t-[3px] border-dashed border-wax" />
          <span>الگوی {characterNameFa}</span>
        </div>
      </div>
    </div>
  );
}
