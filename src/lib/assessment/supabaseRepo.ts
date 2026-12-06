import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { TraitKey } from '@/lib/psychometricEngine';
import { parsePgVector } from './serializers';
import type {
  AssessmentAnswerRecord,
  AssessmentRepository,
  AssessmentSessionRecord,
  CompleteSessionPayload,
  ServerCharacterRow,
  ServerScenarioWithOptions,
} from './types';

export function createSupabaseAssessmentRepo(): AssessmentRepository {
  const supabase = createAdminClient();

  return {
    async getUniverseBySlug(slug: string) {
      const { data, error } = await supabase
        .from('universes')
        .select('id, slug')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw new Error(`Failed loading universe: ${error.message}`);
      return data;
    },

    async createSession(universeId: string): Promise<AssessmentSessionRecord> {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .insert({ universe_id: universeId })
        .select('id, universe_id, anonymous_token, status')
        .single();

      if (error || !data) {
        throw new Error(`Failed creating assessment session: ${error?.message}`);
      }
      return data as AssessmentSessionRecord;
    },

    async getSessionByToken(token: string): Promise<AssessmentSessionRecord | null> {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .select('id, universe_id, anonymous_token, status')
        .eq('anonymous_token', token)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed loading session by token: ${error.message}`);
      }
      return (data as AssessmentSessionRecord | null) ?? null;
    },

    async getActiveScenariosWithOptions(
      universeId: string
    ): Promise<ServerScenarioWithOptions[]> {
      const { data, error } = await supabase
        .from('scenarios')
        .select('*, scenario_options(*)')
        .eq('universe_id', universeId)
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error || !data) {
        throw new Error(`Failed loading scenarios: ${error?.message}`);
      }

      return data.map((row) => ({
        id: row.id,
        universe_id: row.universe_id,
        code: row.code,
        phase: row.phase,
        display_order: row.display_order,
        target_dimensions: row.target_dimensions as TraitKey[],
        target_tie_breaker: row.target_tie_breaker ?? null,
        prompt_fa: row.prompt_fa,
        context_hint_fa: row.context_hint_fa ?? null,
        is_active: row.is_active,
        options: (row.scenario_options ?? []) as ServerScenarioWithOptions['options'],
      }));
    },

    async getCharactersByUniverse(universeId: string): Promise<ServerCharacterRow[]> {
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .eq('universe_id', universeId);

      if (error || !data) {
        throw new Error(`Failed loading characters: ${error?.message}`);
      }

      return data.map((row) => ({
        id: row.id,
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
    },

    async getSessionAnswers(sessionId: string): Promise<AssessmentAnswerRecord[]> {
      const { data, error } = await supabase
        .from('assessment_answers')
        .select('id, session_id, scenario_id, option_id, response_ms, answered_at')
        .eq('session_id', sessionId)
        .order('answered_at', { ascending: true });

      if (error) {
        throw new Error(`Failed loading session answers: ${error.message}`);
      }
      return (data ?? []) as AssessmentAnswerRecord[];
    },

    async insertAnswer(input) {
      const { error } = await supabase.from('assessment_answers').insert({
        session_id: input.sessionId,
        scenario_id: input.scenarioId,
        option_id: input.optionId,
        response_ms: input.responseMs,
      });

      if (error) {
        if (error.code === '23505') {
          return { inserted: false };
        }
        throw new Error(`Failed saving answer: ${error.message}`);
      }

      return { inserted: true };
    },

    async completeSession(sessionId: string, payload: CompleteSessionPayload) {
      const { error } = await supabase
        .from('assessment_sessions')
        .update(payload)
        .eq('id', sessionId);

      if (error) {
        throw new Error(`Failed completing session: ${error.message}`);
      }
    },
  };
}
