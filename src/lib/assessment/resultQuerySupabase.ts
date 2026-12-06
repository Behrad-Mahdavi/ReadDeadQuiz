import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type {
  RawCharacterRecord,
  RawCompletedSessionRecord,
  ResultQueryRepository,
} from './resultQuery';

export function createSupabaseResultQueryRepo(): ResultQueryRepository {
  const supabase = createAdminClient();

  return {
    async getSessionForResult(sessionId: string) {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .select(
          `
          id,
          status,
          anonymous_token,
          user_vector,
          primary_character_id,
          secondary_character_id,
          shadow_character_id,
          match_breakdown,
          completed_at,
          universes!inner(slug)
        `
        )
        .eq('id', sessionId)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed loading result session: ${error.message}`);
      }
      if (!data) return null;

      const universeRel = data.universes as unknown as { slug: string } | { slug: string }[];
      const universeSlug = Array.isArray(universeRel)
        ? (universeRel[0]?.slug ?? 'red-dead')
        : (universeRel?.slug ?? 'red-dead');

      return {
        id: data.id,
        status: data.status,
        anonymous_token: data.anonymous_token,
        user_vector: data.user_vector,
        primary_character_id: data.primary_character_id,
        secondary_character_id: data.secondary_character_id,
        shadow_character_id: data.shadow_character_id,
        match_breakdown: data.match_breakdown as RawCompletedSessionRecord['match_breakdown'],
        completed_at: data.completed_at,
        universe_slug: universeSlug,
      };
    },

    async getCharactersByIds(ids: string[]) {
      const { data, error } = await supabase
        .from('characters')
        .select(
          'id, slug, name_en, name_fa, mbti, enneagram, trait_vector, dark_triad_risk, archetype_summary_fa, starter_habits'
        )
        .in('id', ids);

      if (error) {
        throw new Error(`Failed loading result characters: ${error.message}`);
      }
      return (data ?? []) as RawCharacterRecord[];
    },
  };
}
