export type TraitKey = 'O' | 'C' | 'E' | 'A' | 'N' | 'HH';

export interface TraitVector {
  O: number;  // Openness (1..10)
  C: number;  // Conscientiousness (1..10)
  E: number;  // Extraversion (1..10)
  A: number;  // Agreeableness (1..10)
  N: number;  // Neuroticism (1..10)
  HH: number; // HEXACO Honesty-Humility (1..10)
}

export interface TieBreakers {
  fi_over_ti: number;           // -1 (Ti-heavy) to +1 (Fi-heavy)
  hostility_vs_anxiety: number; // -1 (Anxious/Internalizing) to +1 (Hostile/Externalizing)
}

export interface CharacterProfile {
  slug: string;
  name_en: string;
  name_fa: string;
  mbti: string;
  enneagram: string;
  vector: TraitVector;
  tie_breakers: TieBreakers;
  dark_triad_risk: 'none' | 'moderate' | 'high';
  habit_focus: string;
}

export interface AnswerDelta {
  scenarioCode: string;
  delta: Partial<TraitVector>;
  axisSignals?: Partial<TieBreakers>;
}

export interface ScoredCharacter {
  character: CharacterProfile;
  matchPercentage: number; // 0..100
  euclideanSim: number;
  shapeSim: number;
  tieBreakerBonus: number;
}

export interface AssessmentResult {
  userVector: TraitVector;
  userTieBreakers: TieBreakers;
  primary: ScoredCharacter;
  secondary: ScoredCharacter;
  shadow: ScoredCharacter;
  rankedAll: ScoredCharacter[];
}

export interface AdaptiveScenario {
  code: string;
  phase: 'core' | 'tie_breaker';
  targetDimensions: TraitKey[];
  targetTieBreaker?: keyof TieBreakers;
}

const TRAIT_KEYS: TraitKey[] = ['O', 'C', 'E', 'A', 'N', 'HH'];

// Domain-specific psychometric weights: C and HH best separate redemption vs downfall
const TRAIT_WEIGHTS: Record<TraitKey, number> = {
  O: 1.0,
  C: 1.35,
  E: 1.0,
  A: 1.15,
  N: 1.1,
  HH: 1.4,
};

const SCALE_MIDPOINT = 5.5;
const SCALE_HALF_RANGE = 4.5; // Maps tanh(-inf..inf) smoothly into [1..10]

/**
 * 1. Aggregate user answers into a normalized [1..10] TraitVector + TieBreakers.
 * Uses soft tanh saturation to prevent early clipping on 18-24 question quizzes.
 */
export function computeUserProfile(
  answers: AnswerDelta[],
  saturationDivisor = 6.0
): { userVector: TraitVector; userTieBreakers: TieBreakers } {
  const rawSums: Record<TraitKey, number> = { O: 0, C: 0, E: 0, A: 0, N: 0, HH: 0 };
  let fiTiSum = 0;
  let hostAnxSum = 0;

  for (const ans of answers) {
    for (const key of TRAIT_KEYS) {
      rawSums[key] += ans.delta[key] ?? 0;
    }
    fiTiSum += ans.axisSignals?.fi_over_ti ?? 0;
    hostAnxSum += ans.axisSignals?.hostility_vs_anxiety ?? 0;
  }

  const userVector = {} as TraitVector;
  for (const key of TRAIT_KEYS) {
    const scaled = SCALE_MIDPOINT + SCALE_HALF_RANGE * Math.tanh(rawSums[key] / saturationDivisor);
    userVector[key] = Number(Math.min(10, Math.max(1, scaled)).toFixed(2));
  }

  const userTieBreakers: TieBreakers = {
    fi_over_ti: Number(Math.tanh(fiTiSum / 2.5).toFixed(2)),
    hostility_vs_anxiety: Number(Math.tanh(hostAnxSum / 2.5).toFixed(2)),
  };

  return { userVector, userTieBreakers };
}

/**
 * 2. Weighted Euclidean Similarity normalized to [0..1]
 */
function weightedEuclideanSimilarity(u: TraitVector, c: TraitVector): number {
  let weightedSqSum = 0;
  let maxWeightedSqSum = 0;

  for (const k of TRAIT_KEYS) {
    const w = TRAIT_WEIGHTS[k];
    const diff = u[k] - c[k];
    weightedSqSum += w * diff * diff;
    maxWeightedSqSum += w * 81; // Max diff on 1..10 scale is 9 (9^2 = 81)
  }

  const distance = Math.sqrt(weightedSqSum);
  const maxDistance = Math.sqrt(maxWeightedSqSum);
  return Math.max(0, 1 - distance / maxDistance);
}

/**
 * 3. Mean-Centered Cosine Similarity (Profile Shape Correlation) mapped to [0..1]
 */
function centeredCosineSimilarity(u: TraitVector, c: TraitVector): number {
  let dot = 0;
  let normU = 0;
  let normC = 0;

  for (const k of TRAIT_KEYS) {
    const w = TRAIT_WEIGHTS[k];
    const cu = (u[k] - SCALE_MIDPOINT) * Math.sqrt(w);
    const cc = (c[k] - SCALE_MIDPOINT) * Math.sqrt(w);
    dot += cu * cc;
    normU += cu * cu;
    normC += cc * cc;
  }

  if (normU < 1e-6 || normC < 1e-6) return 0.5; // Neutral flat profile fallback
  const cos = dot / (Math.sqrt(normU) * Math.sqrt(normC)); // [-1..1]
  return (cos + 1) / 2; // Normalize to [0..1]
}

/**
 * 4. Tie-breaker refinement for cognitive functions & bimodal N (e.g. Micah vs stable N=5)
 */
function computeTieBreakerAdjustment(
  uTie: TieBreakers,
  c: CharacterProfile,
  uVec: TraitVector
): number {
  const fiAlignment = 1 - Math.abs(uTie.fi_over_ti - c.tie_breakers.fi_over_ti) / 2; // [0..1]
  const hostAlignment = 1 - Math.abs(uTie.hostility_vs_anxiety - c.tie_breakers.hostility_vs_anxiety) / 2;

  let adjustment = (fiAlignment - 0.5) * 0.06 + (hostAlignment - 0.5) * 0.06;

  // Psychopathy/Dark-Triad safety gate: prevent high-HH users from matching high dark-triad villains
  if (c.dark_triad_risk === 'high' && uVec.HH >= 6.0 && uVec.A >= 5.5) {
    adjustment -= 0.15;
  }

  return adjustment;
}

/**
 * 5. Score and rank all characters against a given vector
 */
export function rankCharacters(
  userVector: TraitVector,
  userTieBreakers: TieBreakers,
  characters: CharacterProfile[],
  alphaShapeWeight = 0.35
): ScoredCharacter[] {
  return characters
    .map((character) => {
      const euclideanSim = weightedEuclideanSimilarity(userVector, character.vector);
      const shapeSim = centeredCosineSimilarity(userVector, character.vector);
      const tieBreakerBonus = computeTieBreakerAdjustment(userTieBreakers, character, userVector);

      const rawCombined =
        alphaShapeWeight * shapeSim + (1 - alphaShapeWeight) * euclideanSim + tieBreakerBonus;

      const clamped = Math.min(0.99, Math.max(0.01, rawCombined));

      return {
        character,
        matchPercentage: Math.round(clamped * 100),
        euclideanSim: Number(euclideanSim.toFixed(3)),
        shapeSim: Number(shapeSim.toFixed(3)),
        tieBreakerBonus: Number(tieBreakerBonus.toFixed(3)),
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage || b.euclideanSim - a.euclideanSim);
}

/**
 * 6. Full Assessment Pipeline: Primary, Secondary, and Stress Shadow Match
 */
export function evaluateAssessment(
  answers: AnswerDelta[],
  characters: CharacterProfile[],
  options: { saturationDivisor?: number; alphaShapeWeight?: number } = {}
): AssessmentResult {
  const { saturationDivisor = 7.0, alphaShapeWeight = 0.35 } = options;
  const { userVector, userTieBreakers } = computeUserProfile(answers, saturationDivisor);
  const rankedAll = rankCharacters(userVector, userTieBreakers, characters, alphaShapeWeight);
  // باقی بدنه تابع دقیقاً مثل قبل...

  const primary = rankedAll[0];
  const secondary = rankedAll[1];

  // Stress transformation: acute pressure spikes N & hostility, erodes C, A, and HH
  const stressedVector: TraitVector = {
    O: userVector.O,
    C: Math.max(1, Number((userVector.C - 1.8).toFixed(2))),
    E: userVector.E,
    A: Math.max(1, Number((userVector.A - 1.4).toFixed(2))),
    N: Math.min(10, Number((userVector.N + 2.2).toFixed(2))),
    HH: Math.max(1, Number((userVector.HH - 1.2).toFixed(2))),
  };

  const stressedTieBreakers: TieBreakers = {
    fi_over_ti: userTieBreakers.fi_over_ti,
    hostility_vs_anxiety: Math.min(1, userTieBreakers.hostility_vs_anxiety + 0.35),
  };

  const shadowPool = characters.filter((c) => c.slug !== primary.character.slug);
  const shadow = rankCharacters(stressedVector, stressedTieBreakers, shadowPool)[0];

  return {
    userVector,
    userTieBreakers,
    primary,
    secondary,
    shadow,
    rankedAll,
  };
}

/**
 * 7. CAT-Lite Adaptive Tie-Breaker Selector (runs after Q12)
 * Picks the unused tie-breaker question that maximizes separation between current Top-2 candidates.
 */
export function selectNextTieBreakerScenario(
  currentAnswers: AnswerDelta[],
  characters: CharacterProfile[],
  remainingTieBreakers: AdaptiveScenario[]
): AdaptiveScenario | null {
  if (remainingTieBreakers.length === 0) return null;

  const { userVector, userTieBreakers } = computeUserProfile(currentAnswers);
  const [top1, top2] = rankCharacters(userVector, userTieBreakers, characters);

  let bestScenario: AdaptiveScenario | null = null;
  let bestDiscriminationScore = -1;

  for (const scenario of remainingTieBreakers) {
    let score = 0;

    for (const dim of scenario.targetDimensions) {
      const gap = Math.abs(top1.character.vector[dim] - top2.character.vector[dim]);
      score += gap * TRAIT_WEIGHTS[dim];
    }

    if (scenario.targetTieBreaker) {
      const tbKey = scenario.targetTieBreaker;
      const tbGap = Math.abs(
        top1.character.tie_breakers[tbKey] - top2.character.tie_breakers[tbKey]
      );
      score += tbGap * 6.0; // Strong boost when Top-2 share similar OCEAN (e.g., Arthur vs John)
    }

    if (score > bestDiscriminationScore) {
      bestDiscriminationScore = score;
      bestScenario = scenario;
    }
  }

  return bestScenario;
}