import type { TraitVector } from '@/lib/psychometricEngine';
import type { PublicScenarioDTO, ServerScenarioOptionRow, ServerScenarioRow } from '@/types/assessment';

/**
 * Strict Blind-Scoring DTO serializer.
 * Guarantees ONLY { id, promptFa, contextHintFa, options: [{ id, labelFa }] }
 * ever leaves the server during an assessment.
 */
export function toPublicScenarioDTO(
  scenario: Pick<ServerScenarioRow, 'id' | 'prompt_fa' | 'context_hint_fa'>,
  options: readonly Pick<ServerScenarioOptionRow, 'id' | 'label_fa'>[]
): PublicScenarioDTO {
  return {
    id: scenario.id,
    promptFa: scenario.prompt_fa,
    contextHintFa: scenario.context_hint_fa ?? null,
    options: options.map((opt) => ({
      id: opt.id,
      labelFa: opt.label_fa,
    })),
  };
}

export function parsePgVector(raw: string | number[]): TraitVector {
  const nums = Array.isArray(raw)
    ? raw.map(Number)
    : raw
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((v) => Number(v.trim()));

  return {
    O: nums[0] ?? 0,
    C: nums[1] ?? 0,
    E: nums[2] ?? 0,
    A: nums[3] ?? 0,
    N: nums[4] ?? 0,
    HH: nums[5] ?? 0,
  };
}

export function formatPgVector(v: TraitVector): string {
  return `[${v.O},${v.C},${v.E},${v.A},${v.N},${v.HH}]`;
}
