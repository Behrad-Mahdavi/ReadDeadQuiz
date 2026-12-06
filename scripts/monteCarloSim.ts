/**
 * Monte Carlo Psychometric Calibration Simulator (CTO Audit Tool)
 * Run: npx tsx scripts/monteCarloSim.ts --users=10000 --divisor=7.0 --alpha=0.35 --beta=0.65
 *
 * Required ENV:
 *   NEXT_PUBLIC_SUPABASE_URL=...
 *   SUPABASE_SERVICE_ROLE_KEY=...
 */

import { createClient } from '@supabase/supabase-js';
import {
  AdaptiveScenario,
  AnswerDelta,
  CharacterProfile,
  TieBreakers,
  TraitKey,
  TraitVector,
  computeUserProfile,
  evaluateAssessment,
  selectNextTieBreakerScenario,
} from '../src/lib/psychometricEngine';

const TRAIT_KEYS: TraitKey[] = ['O', 'C', 'E', 'A', 'N', 'HH'];

interface LoadedOption {
  option_key: 'A' | 'B' | 'C' | 'D';
  delta: TraitVector;
  axisSignals: Partial<TieBreakers>;
}

interface LoadedScenario extends AdaptiveScenario {
  options: LoadedOption[];
}

interface LatentHuman {
  trueVector: TraitVector;
  trueTieBreakers: TieBreakers;
}

// ============================================================================
// 1. CLI ARGS & VECTOR PARSING HELPERS
// ============================================================================
function getArgNumber(name: string, fallback: number): number {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  if (!found) return fallback;
  const parsed = Number(found.slice(prefix.length));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parsePgVector(raw: string | number[]): TraitVector {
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

// Box-Muller transform for standard normal N(0, 1)
function randNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

// ============================================================================
// 2. LOAD LIVE SEED DATA FROM SUPABASE
// ============================================================================
async function loadUniverseFromSupabase(universeSlug = 'red-dead'): Promise<{
  characters: CharacterProfile[];
  coreScenarios: LoadedScenario[];
  tieBreakerScenarios: LoadedScenario[];
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const { data: universe, error: uErr } = await supabase
    .from('universes')
    .select('id')
    .eq('slug', universeSlug)
    .single();

  if (uErr || !universe) throw new Error(`Universe '${universeSlug}' not found: ${uErr?.message}`);

  const { data: charRows, error: cErr } = await supabase
    .from('characters')
    .select('*')
    .eq('universe_id', universe.id);

  if (cErr || !charRows) throw new Error(`Failed loading characters: ${cErr?.message}`);

  const characters: CharacterProfile[] = charRows.map((row) => ({
    slug: row.slug,
    name_en: row.name_en,
    name_fa: row.name_fa,
    mbti: row.mbti,
    enneagram: row.enneagram,
    vector: parsePgVector(row.trait_vector),
    tie_breakers: {
      fi_over_ti: Number(row.tie_breakers?.fi_over_ti ?? 0),
      hostility_vs_anxiety: Number(row.tie_breakers?.hostility_vs_anxiety ?? 0),
    },
    dark_triad_risk: row.dark_triad_risk,
    habit_focus: row.archetype_summary_fa,
  }));

  const { data: scenRows, error: sErr } = await supabase
    .from('scenarios')
    .select('*, scenario_options(*)')
    .eq('universe_id', universe.id)
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (sErr || !scenRows) throw new Error(`Failed loading scenarios: ${sErr?.message}`);

  const scenarios: LoadedScenario[] = scenRows.map((row) => ({
    code: row.code,
    phase: row.phase,
    targetDimensions: row.target_dimensions as TraitKey[],
    targetTieBreaker: row.target_tie_breaker ?? undefined,
    options: (row.scenario_options as any[])
      .sort((a, b) => a.option_key.localeCompare(b.option_key))
      .map((o) => ({
        option_key: o.option_key,
        delta: parsePgVector(o.delta_vector),
        axisSignals: o.axis_signals ?? {},
      })),
  }));

  return {
    characters,
    coreScenarios: scenarios.filter((s) => s.phase === 'core'),
    tieBreakerScenarios: scenarios.filter((s) => s.phase === 'tie_breaker'),
  };
}

// ============================================================================
// 3. SYNTHETIC HUMAN GENERATOR (Correlated Big Five + HEXACO)
// ============================================================================
function generateLatentHuman(): LatentHuman {
  // Independent latent factors
  const zO = randNormal();
  const zC = randNormal();
  const zE = randNormal();
  const zA = randNormal();
  const zN = randNormal();
  const zHH = randNormal();

  // Introduce realistic psychological correlations (approx: A~HH r=0.35, C~N r=-0.25, A~C r=0.20)
  const std = 2.25;
  const mean = 5.5;

  const O = clamp(mean + std * zO, 1, 10);
  const C = clamp(mean + std * (0.95 * zC - 0.25 * zN), 1, 10);
  const E = clamp(mean + std * zE, 1, 10);
  const A = clamp(mean + std * (0.92 * zA + 0.20 * zC), 1, 10);
  const N = clamp(mean + std * zN, 1, 10);
  const HH = clamp(mean + std * (0.88 * zHH + 0.35 * zA), 1, 10);

  return {
    trueVector: { O, C, E, A, N, HH },
    trueTieBreakers: {
      fi_over_ti: clamp(randNormal() * 0.6, -1, 1),
      hostility_vs_anxiety: clamp(randNormal() * 0.6 + (5.5 - A) * 0.12, -1, 1),
    },
  };
}

/**
 * Simulates a human choosing among 4 options via Softmax utility alignment.
 * Higher beta = more deterministic alignment with true latent traits;
 * Moderate beta (0.55..0.75) mirrors real-world human response noise.
 */
function pickOptionForHuman(
  human: LatentHuman,
  scenario: LoadedScenario,
  beta: number
): LoadedOption {
  const utilities = scenario.options.map((opt) => {
    let alignment = 0;
    for (const k of TRAIT_KEYS) {
      const centeredTrue = (human.trueVector[k] - 5.5) / 4.5; // [-1..1]
      alignment += centeredTrue * opt.delta[k];
    }
    if (opt.axisSignals.fi_over_ti) {
      alignment += human.trueTieBreakers.fi_over_ti * opt.axisSignals.fi_over_ti * 1.2;
    }
    if (opt.axisSignals.hostility_vs_anxiety) {
      alignment +=
        human.trueTieBreakers.hostility_vs_anxiety * opt.axisSignals.hostility_vs_anxiety * 1.2;
    }
    return alignment;
  });

  const maxU = Math.max(...utilities);
  const expScores = utilities.map((u) => Math.exp(beta * (u - maxU)));
  const sumExp = expScores.reduce((acc, v) => acc + v, 0);

  let r = Math.random() * sumExp;
  for (let i = 0; i < scenario.options.length; i++) {
    r -= expScores[i];
    if (r <= 0) return scenario.options[i];
  }
  return scenario.options[scenario.options.length - 1];
}

// ============================================================================
// 4. STATISTICAL HELPERS (Pearson r)
// ============================================================================
function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom < 1e-9 ? 0 : num / denom;
}

// ============================================================================
// 5. MAIN SIMULATION ENGINE
// ============================================================================
async function runSimulation() {
  const numUsers = getArgNumber('users', 10000);
  const saturationDivisor = getArgNumber('divisor', 7.0);
  const alphaShapeWeight = getArgNumber('alpha', 0.35);
  const beta = getArgNumber('beta', 0.65);
  const tieBreakerCount = 4;

  console.log('\n====================================================================');
  console.log(` RED DEAD PSYCHOMETRIC MONTE CARLO AUDIT`);
  console.log(
    ` Users: ${numUsers.toLocaleString()} | Divisor: ${saturationDivisor} | Alpha: ${alphaShapeWeight} | Beta: ${beta}`
  );
  console.log('====================================================================\n');

  const { characters, coreScenarios, tieBreakerScenarios } = await loadUniverseFromSupabase();
  console.log(
    `Loaded ${characters.length} characters, ${coreScenarios.length} core scenarios, ${tieBreakerScenarios.length} tie-breakers.\n`
  );

  // Counters
  const primaryCounts: Record<string, number> = {};
  const shadowCounts: Record<string, number> = {};
  const randomBaselineCounts: Record<string, number> = {};
  const optionCounts: Record<string, Record<string, number>> = {};

  for (const c of characters) {
    primaryCounts[c.slug] = 0;
    shadowCounts[c.slug] = 0;
    randomBaselineCounts[c.slug] = 0;
  }
  for (const s of [...coreScenarios, ...tieBreakerScenarios]) {
    optionCounts[s.code] = { A: 0, B: 0, C: 0, D: 0 };
  }

  const trueTraitArrays: Record<TraitKey, number[]> = { O: [], C: [], E: [], A: [], N: [], HH: [] };
  const estTraitArrays: Record<TraitKey, number[]> = { O: [], C: [], E: [], A: [], N: [], HH: [] };

  // --- RUN MODE A: LATENT-TRAIT HUMAN POPULATION (FULL ADAPTIVE PIPELINE) ---
  for (let i = 0; i < numUsers; i++) {
    const human = generateLatentHuman();
    const answers: AnswerDelta[] = [];

    // Phase 1: 14 Core Scenarios
    for (const scen of coreScenarios) {
      const chosen = pickOptionForHuman(human, scen, beta);
      optionCounts[scen.code][chosen.option_key]++;
      answers.push({
        scenarioCode: scen.code,
        delta: chosen.delta,
        axisSignals: chosen.axisSignals,
      });
    }

    // Phase 2: 4 Adaptive Tie-Breakers selected dynamically via CAT-Lite
    const remaining = [...tieBreakerScenarios];
    for (let step = 0; step < tieBreakerCount; step++) {
      const nextMeta = selectNextTieBreakerScenario(answers, characters, remaining);
      if (!nextMeta) break;

      const idx = remaining.findIndex((s) => s.code === nextMeta.code);
      const scen = remaining.splice(idx, 1)[0];

      const chosen = pickOptionForHuman(human, scen, beta);
      optionCounts[scen.code][chosen.option_key]++;
      answers.push({
        scenarioCode: scen.code,
        delta: chosen.delta,
        axisSignals: chosen.axisSignals,
      });
    }

    // Evaluate with configured saturationDivisor & alphaShapeWeight
    const { userVector } = computeUserProfile(answers, saturationDivisor);
    const result = evaluateAssessment(answers, characters, {
      saturationDivisor,
      alphaShapeWeight,
    });

    primaryCounts[result.primary.character.slug]++;
    shadowCounts[result.shadow.character.slug]++;

    for (const k of TRAIT_KEYS) {
      trueTraitArrays[k].push(human.trueVector[k]);
      estTraitArrays[k].push(userVector[k]);
    }
  }

  // --- RUN MODE B: UNIFORM RANDOM CLICKER BASELINE ---
  for (let i = 0; i < numUsers; i++) {
    const answers: AnswerDelta[] = coreScenarios.map((scen) => {
      const chosen = scen.options[Math.floor(Math.random() * scen.options.length)];
      return {
        scenarioCode: scen.code,
        delta: chosen.delta,
        axisSignals: chosen.axisSignals,
      };
    });
    const result = evaluateAssessment(answers, characters, {
      saturationDivisor,
      alphaShapeWeight,
    });
    randomBaselineCounts[result.primary.character.slug]++;
  }

  // ============================================================================
  // 6. REPORT PRINTING
  // ============================================================================
  console.log('1) CHARACTER REACHABILITY & DISTRIBUTION (Latent Humans vs Random Baseline)');
  console.log('----------------------------------------------------------------------------------------');
  console.log(
    `${'Character'.padEnd(22)} | ${'Primary %'.padStart(9)} | ${'Shadow %'.padStart(8)} | ${'Rand %'.padStart(7)} | Status & Bar`
  );
  console.log('----------------------------------------------------------------------------------------');

  const deadNodes: string[] = [];
  const overDominant: string[] = [];

  const sortedChars = [...characters].sort(
    (a, b) => primaryCounts[b.slug] - primaryCounts[a.slug]
  );

  for (const c of sortedChars) {
    const pPct = (primaryCounts[c.slug] / numUsers) * 100;
    const sPct = (shadowCounts[c.slug] / numUsers) * 100;
    const rPct = (randomBaselineCounts[c.slug] / numUsers) * 100;

    let flag = 'OK';
    if (pPct < 1.0) {
      flag = '!! DEAD NODE';
      deadNodes.push(c.name_en);
    } else if (pPct > 12.0) {
      flag = '!! DOMINANT ';
      overDominant.push(c.name_en);
    }

    const bar = '#'.repeat(Math.round(pPct * 2));
    console.log(
      `${c.name_en.padEnd(22)} | ${pPct.toFixed(2).padStart(8)}% | ${sPct
        .toFixed(2)
        .padStart(7)}% | ${rPct.toFixed(2).padStart(6)}% | ${flag.padEnd(12)} ${bar}`
    );
  }

  console.log('\n2) LATENT TRAIT RECOVERY VALIDITY (Pearson r between True Trait & Estimated Score)');
  console.log('----------------------------------------------------------------------------------------');
  for (const k of TRAIT_KEYS) {
    const r = pearsonCorrelation(trueTraitArrays[k], estTraitArrays[k]);
    const verdict = r >= 0.78 ? 'STRONG' : r >= 0.65 ? 'ACCEPTABLE' : 'NEEDS MORE ITEMS';
    console.log(`  Dimension ${k.padEnd(3)} : r = ${r.toFixed(3)}  [${verdict}]`);
  }

  console.log('\n3) OPTION SELECTION ENTROPY AUDIT (Flagging options < 10% or > 55%)');
  console.log('----------------------------------------------------------------------------------------');
  let flaggedOptions = 0;
  for (const [code, counts] of Object.entries(optionCounts)) {
    const total = counts.A + counts.B + counts.C + counts.D;
    if (total === 0) continue;

    const pcts = (['A', 'B', 'C', 'D'] as const).map((k) => ({
      k,
      pct: (counts[k] / total) * 100,
    }));

    const bad = pcts.filter((p) => p.pct < 10 || p.pct > 55);
    if (bad.length > 0) {
      flaggedOptions++;
      const summary = pcts.map((p) => `${p.k}:${p.pct.toFixed(1)}%`).join('  ');
      console.log(`  [WARN] ${code.padEnd(18)} -> ${summary}`);
    }
  }
  if (flaggedOptions === 0) {
    console.log('  All 20 scenarios passed option balance thresholds (10%..55%).');
  }

  console.log('\n4) EXECUTIVE SUMMARY');
  console.log('----------------------------------------------------------------------------------------');
  console.log(`  Dead Nodes (< 1.0%)      : ${deadNodes.length === 0 ? 'NONE (PASS)' : deadNodes.join(', ')}`);
  console.log(`  Over-Dominant (> 12.0%)  : ${overDominant.length === 0 ? 'NONE (PASS)' : overDominant.join(', ')}`);
  console.log('========================================================================================\n');
}

runSimulation().catch((err) => {
  console.error('Simulation failed:', err);
  process.exit(1);
});