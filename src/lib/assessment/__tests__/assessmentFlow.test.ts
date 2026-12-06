import { describe, expect, it } from 'vitest';
import charactersSeed from '../../../../characters.seed.json';
import {
  completeAssessment,
  getAssessmentSession,
  startAssessment,
  submitAnswer,
} from '../service';
import { seededShuffle } from '../shuffle';
import {
  AssessmentError,
  type AssessmentAnalytics,
  type AssessmentAnswerRecord,
  type AssessmentRepository,
  type AssessmentSessionRecord,
  type CompleteSessionPayload,
  type ServerCharacterRow,
  type ServerScenarioWithOptions,
} from '../types';
import type { OptionKey } from '@/types/assessment';

const UNIVERSE_ID = '11111111-1111-4111-8111-111111111111';

function makeUuid(n: number): string {
  const hex = n.toString(16).padStart(12, '0');
  return `00000000-0000-4000-8000-${hex}`;
}

function buildTestCharacters(): ServerCharacterRow[] {
  return charactersSeed.characters.map((c, idx) => ({
    id: makeUuid(1000 + idx),
    slug: c.slug,
    name_en: c.name_en,
    name_fa: c.name_fa,
    mbti: c.mbti,
    enneagram: c.enneagram,
    vector: c.vector,
    tie_breakers: c.tie_breakers,
    dark_triad_risk: c.dark_triad_risk as 'none' | 'moderate' | 'high',
    habit_focus: c.habit_focus,
  }));
}

function buildTestScenarios(): ServerScenarioWithOptions[] {
  const scenarios: ServerScenarioWithOptions[] = [];

  for (let i = 1; i <= 14; i++) {
    const scenId = makeUuid(2000 + i);
    const code = `CORE_${String(i).padStart(2, '0')}`;
    const keys: OptionKey[] = ['A', 'B', 'C', 'D'];
    scenarios.push({
      id: scenId,
      universe_id: UNIVERSE_ID,
      code,
      phase: 'core',
      display_order: i,
      target_dimensions: ['O', 'C', 'E', 'A', 'N', 'HH'],
      target_tie_breaker: null,
      prompt_fa: `متن سناریوی پایه شماره ${i}`,
      context_hint_fa: i === 1 ? 'راهنمای اول' : null,
      is_active: true,
      options: keys.map((key, kIdx) => ({
        id: makeUuid(3000 + i * 10 + kIdx),
        scenario_id: scenId,
        option_key: key,
        label_fa: `گزینه ${key} برای ${i}`,
        delta_vector:
          key === 'A'
            ? '[1,1,1,1,-1,1]'
            : key === 'B'
              ? '[-1,1,-1,0,0,1]'
              : key === 'C'
                ? '[1,-1,1,-1,1,-1]'
                : '[0,0,0,1,1,0]',
        axis_signals: key === 'A' ? { fi_over_ti: 0.3 } : { hostility_vs_anxiety: -0.2 },
      })),
    });
  }

  const tieDefs: Array<{
    code: string;
    tb: 'fi_over_ti' | 'hostility_vs_anxiety' | null;
  }> = [
    { code: 'TIE_FI_TI', tb: 'fi_over_ti' },
    { code: 'TIE_HOST_ANX', tb: 'hostility_vs_anxiety' },
    { code: 'TIE_POWER_STYLE', tb: null },
    { code: 'TIE_WISDOM_HH', tb: null },
    { code: 'TIE_CHAOS_RECOVERY', tb: 'hostility_vs_anxiety' },
    { code: 'TIE_PAST_GRIEF', tb: 'fi_over_ti' },
  ];

  tieDefs.forEach((def, idx) => {
    const order = 15 + idx;
    const scenId = makeUuid(2000 + order);
    const keys: OptionKey[] = ['A', 'B', 'C', 'D'];
    scenarios.push({
      id: scenId,
      universe_id: UNIVERSE_ID,
      code: def.code,
      phase: 'tie_breaker',
      display_order: order,
      target_dimensions: ['N', 'HH', 'C'],
      target_tie_breaker: def.tb,
      prompt_fa: `متن سناریوی تفکیک‌کننده ${order}`,
      context_hint_fa: null,
      is_active: true,
      options: keys.map((key, kIdx) => ({
        id: makeUuid(3000 + order * 10 + kIdx),
        scenario_id: scenId,
        option_key: key,
        label_fa: `گزینه ${key} برای تفکیک ${order}`,
        delta_vector: '[0.5,0.5,0,0.5,-0.5,1]',
        axis_signals: { fi_over_ti: 0.5, hostility_vs_anxiety: -0.4 },
      })),
    });
  });

  return scenarios;
}

function createInMemoryHarness() {
  const characters = buildTestCharacters();
  const scenarios = buildTestScenarios();
  const sessions = new Map<string, AssessmentSessionRecord>();
  const answersBySession = new Map<string, AssessmentAnswerRecord[]>();
  const completedPayloads = new Map<string, CompleteSessionPayload>();

  let sessionSeq = 1;
  let answerSeq = 1;

  const events: Array<{ event: string; props: Record<string, unknown> }> = [];

  const repo: AssessmentRepository = {
    async getUniverseBySlug(slug: string) {
      if (slug !== 'red-dead') return null;
      return { id: UNIVERSE_ID, slug: 'red-dead' };
    },
    async createSession(universeId: string) {
      const id = makeUuid(9000 + sessionSeq);
      const token = makeUuid(9500 + sessionSeq);
      sessionSeq++;
      const record: AssessmentSessionRecord = {
        id,
        universe_id: universeId,
        anonymous_token: token,
        status: 'in_progress',
      };
      sessions.set(token, record);
      answersBySession.set(id, []);
      return record;
    },
    async getSessionByToken(token: string) {
      return sessions.get(token) ?? null;
    },
    async getActiveScenariosWithOptions() {
      return scenarios;
    },
    async getCharactersByUniverse() {
      return characters;
    },
    async getSessionAnswers(sessionId: string) {
      return [...(answersBySession.get(sessionId) ?? [])];
    },
    async insertAnswer(input) {
      const list = answersBySession.get(input.sessionId) ?? [];
      if (list.some((a) => a.scenario_id === input.scenarioId)) {
        return { inserted: false };
      }
      list.push({
        id: makeUuid(8000 + answerSeq++),
        session_id: input.sessionId,
        scenario_id: input.scenarioId,
        option_id: input.optionId,
        response_ms: input.responseMs,
        answered_at: new Date().toISOString(),
      });
      answersBySession.set(input.sessionId, list);
      return { inserted: true };
    },
    async completeSession(sessionId: string, payload: CompleteSessionPayload) {
      completedPayloads.set(sessionId, payload);
      for (const s of sessions.values()) {
        if (s.id === sessionId) {
          s.status = 'completed';
        }
      }
    },
  };

  const analytics: AssessmentAnalytics = {
    async trackQuizStarted(props) {
      events.push({ event: 'quiz_started', props });
    },
    async trackScenarioAnswered(props) {
      events.push({ event: 'scenario_answered', props });
    },
    async trackQuizCompleted(props) {
      events.push({ event: 'quiz_completed', props });
    },
  };

  return {
    repo,
    analytics,
    scenarios,
    characters,
    events,
    completedPayloads,
  };
}

const FORBIDDEN_LEAK_TOKENS = [
  'delta_vector',
  'axis_signals',
  'target_dimensions',
  'target_tie_breaker',
  'TIE_FI_TI',
  'CORE_01',
  'trait_vector',
  'option_key',
];

function assertZeroLeaks(payload: unknown) {
  const json = JSON.stringify(payload);
  for (const token of FORBIDDEN_LEAK_TOKENS) {
    expect(json).not.toContain(token);
  }
}

describe('Blind Assessment Backend Engine', () => {
  it('performs deterministic seeded shuffle for scenarios and options', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    const first = seededShuffle(items, 'session-seed-1');
    const second = seededShuffle(items, 'session-seed-1');
    const other = seededShuffle(items, 'session-seed-2');

    expect(first).toEqual(second);
    expect(first).not.toEqual(other);
    expect(items).toEqual(['a', 'b', 'c', 'd', 'e', 'f']); // does not mutate original
  });

  it('leaks zero psychometric metadata in start, session, and answer responses', async () => {
    const { repo, analytics } = createInMemoryHarness();

    const startRes = await startAssessment(repo, analytics, { universeSlug: 'red-dead' });
    assertZeroLeaks(startRes.response);
    expect(Object.keys(startRes.response.scenario).sort()).toEqual([
      'contextHintFa',
      'id',
      'options',
      'promptFa',
    ]);
    expect(Object.keys(startRes.response.scenario.options[0]).sort()).toEqual([
      'id',
      'labelFa',
    ]);

    const sessionRes = await getAssessmentSession(repo, startRes.anonymousToken);
    assertZeroLeaks(sessionRes);

    const ansRes = await submitAnswer(repo, analytics, startRes.anonymousToken, {
      scenarioId: startRes.response.scenario.id,
      optionId: startRes.response.scenario.options[0].id,
      responseMs: 3200,
    });
    assertZeroLeaks(ansRes);
  });

  it('completes full 18-step adaptive flow (14 core + 4 tie-breakers) and computes matches + fast clicker', async () => {
    const { repo, analytics, events, completedPayloads } = createInMemoryHarness();

    const started = await startAssessment(repo, analytics, { universeSlug: 'red-dead' });
    let currentScenario = started.response.scenario;
    const seenScenarioIds = new Set<string>();

    for (let step = 1; step <= 18; step++) {
      expect(seenScenarioIds.has(currentScenario.id)).toBe(false);
      seenScenarioIds.add(currentScenario.id);

      // 12 out of 18 answers < 1800ms -> is_fast_clicker = true
      const responseMs = step <= 12 ? 900 : 2500;
      const ans = await submitAnswer(repo, analytics, started.anonymousToken, {
        scenarioId: currentScenario.id,
        optionId: currentScenario.options[0].id,
        responseMs,
      });
      assertZeroLeaks(ans);

      if (step < 18) {
        expect(ans.status).toBe('in_progress');
        if (ans.status === 'in_progress') {
          expect(ans.stepIndex).toBe(step + 1);
          currentScenario = ans.scenario;
        }
      } else {
        expect(ans.status).toBe('ready_to_complete');
      }
    }

    const completed = await completeAssessment(repo, analytics, started.anonymousToken);
    expect(completed.status).toBe('completed');
    expect(completed.sessionId).toBe(started.response.sessionId);

    const saved = completedPayloads.get(started.response.sessionId);
    expect(saved).toBeDefined();
    expect(saved?.primary_character_id).toBeTruthy();
    expect(saved?.secondary_character_id).toBeTruthy();
    expect(saved?.shadow_character_id).toBeTruthy();
    expect(saved?.user_vector).toMatch(/^\[(\d+(\.\d+)?,){5}\d+(\.\d+)?\]$/);

    const quizCompletedEvent = events.find((e) => e.event === 'quiz_completed');
    expect(quizCompletedEvent?.props.is_fast_clicker).toBe(true);
    expect(events.filter((e) => e.event === 'scenario_answered')).toHaveLength(18);
  });

  it('handles auth errors (401/404), validation errors (400), premature completion, and double-submit idempotency', async () => {
    const { repo, analytics, scenarios, events } = createInMemoryHarness();

    // 404 on missing session cookie
    await expect(getAssessmentSession(repo, null)).rejects.toMatchObject({
      statusCode: 404,
    });

    // 401 on invalid token for answer & complete
    await expect(
      submitAnswer(repo, analytics, 'non-existent-token', {
        scenarioId: scenarios[0].id,
        optionId: scenarios[0].options[0].id,
        responseMs: 2000,
      })
    ).rejects.toMatchObject({ statusCode: 401 });

    await expect(completeAssessment(repo, analytics, null)).rejects.toMatchObject({
      statusCode: 401,
    });

    const started = await startAssessment(repo, analytics, { universeSlug: 'red-dead' });
    const firstScenario = started.response.scenario;

    // 400 when optionId does not belong to scenarioId
    const unrelatedOptionId = scenarios
      .find((s) => s.id !== firstScenario.id)!
      .options[0].id;
    await expect(
      submitAnswer(repo, analytics, started.anonymousToken, {
        scenarioId: firstScenario.id,
        optionId: unrelatedOptionId,
        responseMs: 2000,
      })
    ).rejects.toBeInstanceOf(AssessmentError);

    // 400 when calling complete before 18 answers
    await expect(
      completeAssessment(repo, analytics, started.anonymousToken)
    ).rejects.toMatchObject({ statusCode: 400 });

    // Double-submit idempotency on same scenario
    const firstSubmit = await submitAnswer(repo, analytics, started.anonymousToken, {
      scenarioId: firstScenario.id,
      optionId: firstScenario.options[0].id,
      responseMs: 2100,
    });
    const duplicateSubmit = await submitAnswer(repo, analytics, started.anonymousToken, {
      scenarioId: firstScenario.id,
      optionId: firstScenario.options[0].id,
      responseMs: 2100,
    });

    expect(duplicateSubmit).toEqual(firstSubmit);
    expect(events.filter((e) => e.event === 'scenario_answered')).toHaveLength(1);
  });
});
