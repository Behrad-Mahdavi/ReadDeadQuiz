import type { TraitKey, TraitVector } from '@/lib/psychometricEngine';

export const RADAR_TRAIT_ORDER: TraitKey[] = ['O', 'C', 'E', 'A', 'N', 'HH'];

export const TRAIT_LABELS_FA: Record<TraitKey, string> = {
  O: 'گشودگی',
  C: 'وظیفه‌شناسی',
  E: 'برون‌گرایی',
  A: 'سازگاری',
  N: 'حساسیت هیجانی',
  HH: 'صداقت و تواضع',
};

export interface RadarPoint {
  x: number;
  y: number;
  key: TraitKey;
  labelFa: string;
  value: number;
}

export interface RadarLabelPoint {
  x: number;
  y: number;
  key: TraitKey;
  labelFa: string;
  textAnchor: 'start' | 'middle' | 'end';
}

export function clampTraitValue(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(10, Math.max(1, value));
}

export function normalizeTraitToRadius(value: number, maxRadius: number): number {
  const clamped = clampTraitValue(value);
  // Scale [1..10] -> [0.15..1.0] * maxRadius so minimum values remain visible around center
  const ratio = 0.15 + ((clamped - 1) / 9) * 0.85;
  return ratio * maxRadius;
}

export function computeAxisAngle(index: number, total = 6): number {
  return -Math.PI / 2 + (index * 2 * Math.PI) / total;
}

export function computeRadarPolygonPoints(
  vector: TraitVector,
  cx: number,
  cy: number,
  maxRadius: number
): RadarPoint[] {
  return RADAR_TRAIT_ORDER.map((key, index) => {
    const value = clampTraitValue(vector[key]);
    const r = normalizeTraitToRadius(value, maxRadius);
    const angle = computeAxisAngle(index, RADAR_TRAIT_ORDER.length);
    return {
      key,
      labelFa: TRAIT_LABELS_FA[key],
      value,
      x: Number((cx + r * Math.cos(angle)).toFixed(2)),
      y: Number((cy + r * Math.sin(angle)).toFixed(2)),
    };
  });
}

export function computeRadarRingPoints(
  levelValue: number,
  cx: number,
  cy: number,
  maxRadius: number
): { x: number; y: number }[] {
  const r = normalizeTraitToRadius(levelValue, maxRadius);
  return RADAR_TRAIT_ORDER.map((_, index) => {
    const angle = computeAxisAngle(index, RADAR_TRAIT_ORDER.length);
    return {
      x: Number((cx + r * Math.cos(angle)).toFixed(2)),
      y: Number((cy + r * Math.sin(angle)).toFixed(2)),
    };
  });
}

export function computeRadarLabelPoints(
  cx: number,
  cy: number,
  labelRadius: number
): RadarLabelPoint[] {
  return RADAR_TRAIT_ORDER.map((key, index) => {
    const angle = computeAxisAngle(index, RADAR_TRAIT_ORDER.length);
    const cos = Math.cos(angle);
    const x = Number((cx + labelRadius * cos).toFixed(2));
    const y = Number((cy + labelRadius * Math.sin(angle)).toFixed(2));

    let textAnchor: 'start' | 'middle' | 'end' = 'middle';
    if (cos > 0.25) textAnchor = 'start';
    else if (cos < -0.25) textAnchor = 'end';

    return {
      key,
      labelFa: TRAIT_LABELS_FA[key],
      x,
      y,
      textAnchor,
    };
  });
}

export function pointsToSvgString(points: readonly { x: number; y: number }[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}
