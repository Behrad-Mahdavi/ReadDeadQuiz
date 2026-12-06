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
const LABEL_R = 128;
const RING_LEVELS = [2, 4, 6, 8, 10];

export function RadarChart({
  userVector,
  characterVector,
  characterNameFa,
}: RadarChartProps) {
  const userPoints = computeRadarPolygonPoints(userVector, CX, CY, MAX_R);
  const charPoints = computeRadarPolygonPoints(characterVector, CX, CY, MAX_R);
  const labelPoints = computeRadarLabelPoints(CX, CY, LABEL_R);
  const outerPoints = computeRadarRingPoints(10, CX, CY, MAX_R);

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-[380px]">
        <svg
          viewBox="0 0 380 330"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`نمودار راداری ۶ بعدی مقایسه تو با ${characterNameFa}`}
        >
          {/* Concentric hexagonal rings */}
          {RING_LEVELS.map((level) => {
            const ring = computeRadarRingPoints(level, CX, CY, MAX_R);
            return (
              <polygon
                key={level}
                points={pointsToSvgString(ring)}
                fill="none"
                stroke="#D6CFC2"
                strokeWidth={level === 10 ? 1.25 : 0.8}
                strokeDasharray={level === 6 ? '3 3' : undefined}
              />
            );
          })}

          {/* Radial axes */}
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

          {/* Primary character polygon (dashed wax red) */}
          <polygon
            points={pointsToSvgString(charPoints)}
            fill="rgba(139, 38, 33, 0.08)"
            stroke="#8B2621"
            strokeWidth="1.75"
            strokeDasharray="5 4"
          />

          {/* User polygon (solid black ink) */}
          <polygon
            points={pointsToSvgString(userPoints)}
            fill="rgba(20, 20, 19, 0.14)"
            stroke="#141413"
            strokeWidth="2.2"
          />

          {/* User vertices */}
          {userPoints.map((pt) => (
            <circle
              key={pt.key}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill="#141413"
              stroke="#FAF7F0"
              strokeWidth="1.2"
            />
          ))}

          {/* Persian axis labels */}
          {labelPoints.map((lbl) => (
            <text
              key={lbl.key}
              x={lbl.x}
              y={lbl.y}
              textAnchor={lbl.textAnchor}
              dominantBaseline="central"
              className="fill-ink text-[11px] font-semibold"
            >
              {lbl.labelFa}
            </text>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-ink-muted">
        <div className="flex items-center gap-2">
          <span className="inline-block h-0.5 w-5 bg-ink" />
          <span>بردار تو</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-wax" />
          <span>الگوی {characterNameFa}</span>
        </div>
      </div>
    </div>
  );
}
