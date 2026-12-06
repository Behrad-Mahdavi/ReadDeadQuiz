import {
  evaluateAssessment,
  selectNextTieBreakerScenario,
  type AdaptiveScenario,
  type AnswerDelta,
} from '@/lib/psychometricEngine';
import type {
  AnswerAssessmentRequest,
  AnswerAssessmentResponse,
  CompleteAssessmentResponse,
  PublicScenarioDTO,
  SessionStatusResponse,
  StartAssessmentResponse,
} from '@/types/assessment';
import { formatPgVector, parsePgVector, toPublicScenarioDTO } from './serializers';
import { seededShuffle } from './shuffle';
import {
  AssessmentError,
  type AssessmentAnalytics,
  type AssessmentAnswerRecord,
  type AssessmentRepository,
  type ServerCharacterRow,
  type ServerScenarioWithOptions,
} from './types';

export const TOTAL_STEPS = 18;
export const CORE_STEPS = 14;
export const FAST_CLICKER_THRESHOLD_MS = 1800;

function getShuffledCoreScenarios(
  scenarios: readonly ServerScenarioWithOptions[],
  sessionId: string
): ServerScenarioWithOptions[] {
  const coreSorted = scenarios
    .filter((s) => s.phase === 'core')
    .sort((a, b) => a.display_order - b.display_order);
  return seededShuffle(coreSorted, sessionId);
}

function serializeWithShuffledOptions(
  sessionId: string,
  scenario: ServerScenarioWithOptions
): PublicScenarioDTO {
  const sortedOptions = [...scenario.options].sort((a, b) =>
    a.option_key.localeCompare(b.option_key)
  );
  const shuffledOptions = seededShuffle(sortedOptions, `${sessionId}:${scenario.id}`);
  return toPublicScenarioDTO(scenario, shuffledOptions);
}

function buildAnswerDeltas(
  answers: readonly AssessmentAnswerRecord[],
  scenarios: readonly ServerScenarioWithOptions[]
): AnswerDelta[] {
  const scenarioMap = new Map(scenarios.map((s) => [s.id, s]));
  const deltas: AnswerDelta[] = [];

  for (const ans of answers) {
    const scenario = scenarioMap.get(ans.scenario_id);
    if (!scenario) continue;
    const option = scenario.options.find((o) => o.id === ans.option_id);
    if (!option) continue;

    deltas.push({
      scenarioCode: scenario.code,
      delta: parsePgVector(option.delta_vector),
      axisSignals: option.axis_signals ?? {},
    });
  }

  return deltas;
}

function resolveNextScenario(
  sessionId: string,
  existingAnswers: readonly AssessmentAnswerRecord[],
  scenarios: readonly ServerScenarioWithOptions[],
  characters: readonly ServerCharacterRow[]
): ServerScenarioWithOptions | null {
  if (existingAnswers.length >= TOTAL_STEPS) {
    return null;
  }

  const answeredIds = new Set(existingAnswers.map((a) => a.scenario_id));

  if (existingAnswers.length < CORE_STEPS) {
    const shuffledCore = getShuffledCoreScenarios(scenarios, sessionId);
    const candidate = shuffledCore[existingAnswers.length];
    if (candidate && !answeredIds.has(candidate.id)) {
      return candidate;
    }
    return shuffledCore.find((s) => !answeredIds.has(s.id)) ?? null;
  }

  const remainingTieBreakers = scenarios
    .filter((s) => s.phase === 'tie_breaker' && !answeredIds.has(s.id))
    .sort((a, b) => a.display_order - b.display_order);

  if (remainingTieBreakers.length === 0) {
    return null;
  }

  const adaptivePool: AdaptiveScenario[] = remainingTieBreakers.map((s) => ({
    code: s.code,
    phase: s.phase,
    targetDimensions: s.target_dimensions,
    targetTieBreaker: s.target_tie_breaker ?? undefined,
  }));

  const currentDeltas = buildAnswerDeltas(existingAnswers, scenarios);
  const nextMeta = selectNextTieBreakerScenario(
    currentDeltas,
    [...characters],
    adaptivePool
  );

  if (!nextMeta) return null;
  return remainingTieBreakers.find((s) => s.code === nextMeta.code) ?? null;
}

export async function startAssessment(
  repo: AssessmentRepository,
  analytics: AssessmentAnalytics,
  options: {
    universeSlug?: string;
    forceNew?: boolean;
    existingToken?: string | null;
  }
): Promise<{
  response: StartAssessmentResponse;
  anonymousToken: string;
  isNewSession: boolean;
}> {
  const universeSlug = options.universeSlug ?? 'red-dead';

  if (options.existingToken && !options.forceNew) {
    const existingSession = await repo.getSessionByToken(options.existingToken);
    if (existingSession && existingSession.status === 'in_progress') {
      const [scenarios, characters, answers] = await Promise.all([
        repo.getActiveScenariosWithOptions(existingSession.universe_id),
        repo.getCharactersByUniverse(existingSession.universe_id),
        repo.getSessionAnswers(existingSession.id),
      ]);

      const nextScenario = resolveNextScenario(
        existingSession.id,
        answers,
        scenarios,
        characters
      );

      if (nextScenario) {
        return {
          response: {
            sessionId: existingSession.id,
            stepIndex: answers.length + 1,
            totalSteps: TOTAL_STEPS,
            scenario: serializeWithShuffledOptions(existingSession.id, nextScenario),
          },
          anonymousToken: existingSession.anonymous_token,
          isNewSession: false,
        };
      }
    }
  }

  const universe = await repo.getUniverseBySlug(universeSlug);
  if (!universe) {
    throw new AssessmentError(404, `Universe '${universeSlug}' not found`);
  }

  const session = await repo.createSession(universe.id);
  const scenarios = await repo.getActiveScenariosWithOptions(universe.id);
  const shuffledCore = getShuffledCoreScenarios(scenarios, session.id);

  if (shuffledCore.length < CORE_STEPS) {
    throw new AssessmentError(500, 'Insufficient core scenarios configured for universe');
  }

  const firstScenario = shuffledCore[0];

  await analytics.trackQuizStarted({
    distinctId: session.id,
    universe_slug: universe.slug,
  });

  return {
    response: {
      sessionId: session.id,
      stepIndex: 1,
      totalSteps: TOTAL_STEPS,
      scenario: serializeWithShuffledOptions(session.id, firstScenario),
    },
    anonymousToken: session.anonymous_token,
    isNewSession: true,
  };
}

export async function getAssessmentSession(
  repo: AssessmentRepository,
  anonymousToken: string | null | undefined
): Promise<SessionStatusResponse> {
  if (!anonymousToken) {
    throw new AssessmentError(404, 'No active assessment session');
  }

  const session = await repo.getSessionByToken(anonymousToken);
  if (!session) {
    throw new AssessmentError(404, 'Assessment session not found');
  }

  if (session.status === 'completed') {
    return {
      status: 'completed',
      sessionId: session.id,
    };
  }

  const [scenarios, characters, answers] = await Promise.all([
    repo.getActiveScenariosWithOptions(session.universe_id),
    repo.getCharactersByUniverse(session.universe_id),
    repo.getSessionAnswers(session.id),
  ]);

  if (answers.length >= TOTAL_STEPS) {
    return {
      status: 'ready_to_complete',
      sessionId: session.id,
      stepIndex: TOTAL_STEPS,
      totalSteps: TOTAL_STEPS,
    };
  }

  const nextScenario = resolveNextScenario(session.id, answers, scenarios, characters);
  if (!nextScenario) {
    return {
      status: 'ready_to_complete',
      sessionId: session.id,
      stepIndex: TOTAL_STEPS,
      totalSteps: TOTAL_STEPS,
    };
  }

  return {
    status: 'in_progress',
    sessionId: session.id,
    stepIndex: answers.length + 1,
    totalSteps: TOTAL_STEPS,
    scenario: serializeWithShuffledOptions(session.id, nextScenario),
  };
}

export async function submitAnswer(
  repo: AssessmentRepository,
  analytics: AssessmentAnalytics,
  anonymousToken: string | null | undefined,
  input: AnswerAssessmentRequest
): Promise<AnswerAssessmentResponse> {
  if (!anonymousToken) {
    throw new AssessmentError(401, 'Missing assessment session token');
  }

  const session = await repo.getSessionByToken(anonymousToken);
  if (!session) {
    throw new AssessmentError(401, 'Invalid assessment session token');
  }

  if (session.status === 'completed') {
    throw new AssessmentError(400, 'Assessment session is already completed');
  }

  const [scenarios, characters, existingAnswers] = await Promise.all([
    repo.getActiveScenariosWithOptions(session.universe_id),
    repo.getCharactersByUniverse(session.universe_id),
    repo.getSessionAnswers(session.id),
  ]);

  const targetScenario = scenarios.find((s) => s.id === input.scenarioId);
  if (!targetScenario) {
    throw new AssessmentError(400, 'Scenario not found in universe');
  }

  const targetOption = targetScenario.options.find((o) => o.id === input.optionId);
  if (!targetOption) {
    throw new AssessmentError(400, 'Option does not belong to the specified scenario');
  }

  const alreadyAnswered = existingAnswers.some((a) => a.scenario_id === input.scenarioId);
  if (alreadyAnswered) {
    if (existingAnswers.length >= TOTAL_STEPS) {
      return {
        status: 'ready_to_complete',
        stepIndex: TOTAL_STEPS,
        totalSteps: TOTAL_STEPS,
      };
    }

    const nextScenario = resolveNextScenario(
      session.id,
      existingAnswers,
      scenarios,
      characters
    );
    if (!nextScenario) {
      return {
        status: 'ready_to_complete',
        stepIndex: TOTAL_STEPS,
        totalSteps: TOTAL_STEPS,
      };
    }

    return {
      status: 'in_progress',
      stepIndex: existingAnswers.length + 1,
      totalSteps: TOTAL_STEPS,
      scenario: serializeWithShuffledOptions(session.id, nextScenario),
    };
  }

  const expectedScenario = resolveNextScenario(
    session.id,
    existingAnswers,
    scenarios,
    characters
  );

  if (!expectedScenario || expectedScenario.id !== input.scenarioId) {
    throw new AssessmentError(400, 'Scenario does not match the expected step');
  }

  const { inserted } = await repo.insertAnswer({
    sessionId: session.id,
    scenarioId: input.scenarioId,
    optionId: input.optionId,
    responseMs: input.responseMs,
  });

  if (!inserted) {
    const refreshedAnswers = await repo.getSessionAnswers(session.id);
    if (refreshedAnswers.length >= TOTAL_STEPS) {
      return {
        status: 'ready_to_complete',
        stepIndex: TOTAL_STEPS,
        totalSteps: TOTAL_STEPS,
      };
    }
    const nextScenario = resolveNextScenario(
      session.id,
      refreshedAnswers,
      scenarios,
      characters
    );
    if (!nextScenario) {
      return {
        status: 'ready_to_complete',
        stepIndex: TOTAL_STEPS,
        totalSteps: TOTAL_STEPS,
      };
    }
    return {
      status: 'in_progress',
      stepIndex: refreshedAnswers.length + 1,
      totalSteps: TOTAL_STEPS,
      scenario: serializeWithShuffledOptions(session.id, nextScenario),
    };
  }

  const answeredStepIndex = existingAnswers.length + 1;

  await analytics.trackScenarioAnswered({
    distinctId: session.id,
    scenario_code: expectedScenario.code,
    phase: expectedScenario.phase,
    step_index: answeredStepIndex,
    response_ms: input.responseMs,
  });

  const updatedAnswers: AssessmentAnswerRecord[] = [
    ...existingAnswers,
    {
      id: 'pending',
      session_id: session.id,
      scenario_id: input.scenarioId,
      option_id: input.optionId,
      response_ms: input.responseMs,
      answered_at: new Date().toISOString(),
    },
  ];

  if (updatedAnswers.length >= TOTAL_STEPS) {
    return {
      status: 'ready_to_complete',
      stepIndex: TOTAL_STEPS,
      totalSteps: TOTAL_STEPS,
    };
  }

  const nextScenario = resolveNextScenario(
    session.id,
    updatedAnswers,
    scenarios,
    characters
  );

  if (!nextScenario) {
    return {
      status: 'ready_to_complete',
      stepIndex: TOTAL_STEPS,
      totalSteps: TOTAL_STEPS,
    };
  }

  return {
    status: 'in_progress',
    stepIndex: updatedAnswers.length + 1,
    totalSteps: TOTAL_STEPS,
    scenario: serializeWithShuffledOptions(session.id, nextScenario),
  };
}

export async function completeAssessment(
  repo: AssessmentRepository,
  analytics: AssessmentAnalytics,
  anonymousToken: string | null | undefined
): Promise<CompleteAssessmentResponse> {
  if (!anonymousToken) {
    throw new AssessmentError(401, 'Missing assessment session token');
  }

  const session = await repo.getSessionByToken(anonymousToken);
  if (!session) {
    throw new AssessmentError(401, 'Invalid assessment session token');
  }

  if (session.status === 'completed') {
    return {
      sessionId: session.id,
      status: 'completed',
    };
  }

  const [answers, scenarios, characters] = await Promise.all([
    repo.getSessionAnswers(session.id),
    repo.getActiveScenariosWithOptions(session.universe_id),
    repo.getCharactersByUniverse(session.universe_id),
  ]);

  if (answers.length !== TOTAL_STEPS) {
    throw new AssessmentError(
      400,
      `Expected ${TOTAL_STEPS} answers before completion, got ${answers.length}`
    );
  }

  const answerDeltas = buildAnswerDeltas(answers, scenarios);
  const result = evaluateAssessment(answerDeltas, characters, {
    saturationDivisor: 7.0,
    alphaShapeWeight: 0.35,
  });

  const charIdBySlug = new Map(characters.map((c) => [c.slug, c.id]));
  const primaryId = charIdBySlug.get(result.primary.character.slug);
  const secondaryId = charIdBySlug.get(result.secondary.character.slug);
  const shadowId = charIdBySlug.get(result.shadow.character.slug);

  if (!primaryId || !secondaryId || !shadowId) {
    throw new AssessmentError(500, 'Failed to resolve matched character IDs');
  }

  await repo.completeSession(session.id, {
    user_vector: formatPgVector(result.userVector),
    user_tie_breakers: result.userTieBreakers,
    primary_character_id: primaryId,
    secondary_character_id: secondaryId,
    shadow_character_id: shadowId,
    match_breakdown: {
      userVector: result.userVector,
      userTieBreakers: result.userTieBreakers,
      primary: {
        slug: result.primary.character.slug,
        matchPercentage: result.primary.matchPercentage,
      },
      secondary: {
        slug: result.secondary.character.slug,
        matchPercentage: result.secondary.matchPercentage,
      },
      shadow: {
        slug: result.shadow.character.slug,
        matchPercentage: result.shadow.matchPercentage,
      },
      rankedSlugs: result.rankedAll.map((r) => ({
        slug: r.character.slug,
        matchPercentage: r.matchPercentage,
      })),
    },
    completed_at: new Date().toISOString(),
    status: 'completed',
  });

  const fastAnswers = answers.filter(
    (a) => (a.response_ms ?? Infinity) < FAST_CLICKER_THRESHOLD_MS
  ).length;
  const isFastClicker = fastAnswers > TOTAL_STEPS / 2;
  const totalDurationMs = answers.reduce((sum, a) => sum + (a.response_ms ?? 0), 0);

  await analytics.trackQuizCompleted({
    distinctId: session.id,
    primary_slug: result.primary.character.slug,
    secondary_slug: result.secondary.character.slug,
    shadow_slug: result.shadow.character.slug,
    total_duration_ms: totalDurationMs,
    is_fast_clicker: isFastClicker,
  });

  return {
    sessionId: session.id,
    status: 'completed',
  };
}
