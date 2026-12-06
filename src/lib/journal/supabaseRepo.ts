import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { TraitKey } from '@/lib/psychometricEngine';
import type { StarterHabitDTO } from '@/types/assessment';
import type {
  ClaimableSessionRecord,
  ClaimedSessionSummaryDTO,
  HabitLogDTO,
  JournalRepository,
  UserHabitDTO,
} from './types';

function mapClaimableSession(row: {
  id: string;
  user_id: string | null;
  anonymous_token: string;
  status: 'in_progress' | 'completed';
  primary_character_id: string | null;
  primary_char?: { slug: string; starter_habits: StarterHabitDTO[] | null } | null;
}): ClaimableSessionRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    anonymous_token: row.anonymous_token,
    status: row.status,
    primary_character_slug: row.primary_char?.slug ?? null,
    starter_habits: Array.isArray(row.primary_char?.starter_habits)
      ? row.primary_char!.starter_habits
      : [],
  };
}

export function createSupabaseJournalRepo(): JournalRepository {
  const supabase = createAdminClient();

  async function loadPrimaryChar(characterId: string | null) {
    if (!characterId) return null;
    const { data } = await supabase
      .from('characters')
      .select('slug, starter_habits')
      .eq('id', characterId)
      .maybeSingle();
    return data as { slug: string; starter_habits: StarterHabitDTO[] | null } | null;
  }

  return {
    async getSessionByIdForClaim(sessionId: string) {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .select('id, user_id, anonymous_token, status, primary_character_id')
        .eq('id', sessionId)
        .maybeSingle();

      if (error) throw new Error(`Failed loading session: ${error.message}`);
      if (!data) return null;

      const primary_char = await loadPrimaryChar(data.primary_character_id);
      return mapClaimableSession({ ...data, primary_char });
    },

    async getLatestCompletedSessionByToken(token: string) {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .select('id, user_id, anonymous_token, status, primary_character_id')
        .eq('anonymous_token', token)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw new Error(`Failed loading session by token: ${error.message}`);
      if (!data) return null;

      const primary_char = await loadPrimaryChar(data.primary_character_id);
      return mapClaimableSession({ ...data, primary_char });
    },

    async attachUserToSession(sessionId: string, userId: string) {
      const { error } = await supabase
        .from('assessment_sessions')
        .update({ user_id: userId })
        .eq('id', sessionId);

      if (error) throw new Error(`Failed attaching user to session: ${error.message}`);
    },

    async getHabitsForSession(userId: string, sessionId: string) {
      const { data, error } = await supabase
        .from('user_habits')
        .select('id, session_id, target_trait, title_fa, honor_weight, is_active, created_at')
        .eq('user_id', userId)
        .eq('session_id', sessionId);

      if (error) throw new Error(`Failed loading session habits: ${error.message}`);
      return (data ?? []) as UserHabitDTO[];
    },

    async insertStarterHabits(
      userId: string,
      sessionId: string,
      habits: StarterHabitDTO[]
    ) {
      const rows = habits.map((h) => ({
        user_id: userId,
        session_id: sessionId,
        target_trait: h.target_trait,
        title_fa: h.title_fa,
        honor_weight: 5,
        is_active: true,
      }));

      const { error } = await supabase
        .from('user_habits')
        .upsert(rows, { onConflict: 'user_id,session_id,title_fa', ignoreDuplicates: true });

      if (error) throw new Error(`Failed inserting starter habits: ${error.message}`);
    },

    async getLatestClaimedSessionSummary(
      userId: string
    ): Promise<ClaimedSessionSummaryDTO | null> {
      const { data, error } = await supabase
        .from('assessment_sessions')
        .select('id, primary_character_id, shadow_character_id')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw new Error(`Failed loading claimed session: ${error.message}`);
      if (!data || !data.primary_character_id || !data.shadow_character_id) return null;

      const { data: chars } = await supabase
        .from('characters')
        .select('id, slug, name_fa')
        .in('id', [data.primary_character_id, data.shadow_character_id]);

      const primary = chars?.find((c) => c.id === data.primary_character_id);
      const shadow = chars?.find((c) => c.id === data.shadow_character_id);
      if (!primary || !shadow) return null;

      return {
        sessionId: data.id,
        primarySlug: primary.slug,
        primaryNameFa: primary.name_fa,
        shadowNameFa: shadow.name_fa,
      };
    },

    async getActiveHabits(userId: string) {
      const { data, error } = await supabase
        .from('user_habits')
        .select('id, session_id, target_trait, title_fa, honor_weight, is_active, created_at')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: true });

      if (error) throw new Error(`Failed loading habits: ${error.message}`);
      return (data ?? []) as UserHabitDTO[];
    },

    async getHabitById(habitId: string) {
      const { data, error } = await supabase
        .from('user_habits')
        .select('id, user_id, session_id, target_trait, title_fa, honor_weight, is_active, created_at')
        .eq('id', habitId)
        .maybeSingle();

      if (error) throw new Error(`Failed loading habit: ${error.message}`);
      return (data as (UserHabitDTO & { user_id: string }) | null) ?? null;
    },

    async createHabit(input: {
      userId: string;
      sessionId: string | null;
      targetTrait: TraitKey;
      titleFa: string;
    }) {
      const { data, error } = await supabase
        .from('user_habits')
        .insert({
          user_id: input.userId,
          session_id: input.sessionId,
          target_trait: input.targetTrait,
          title_fa: input.titleFa,
          honor_weight: 5,
          is_active: true,
        })
        .select('id, session_id, target_trait, title_fa, honor_weight, is_active, created_at')
        .single();

      if (error || !data) throw new Error(`Failed creating habit: ${error?.message}`);
      return data as UserHabitDTO;
    },

    async archiveHabit(habitId: string, userId: string) {
      const { error } = await supabase
        .from('user_habits')
        .update({ is_active: false })
        .eq('id', habitId)
        .eq('user_id', userId);

      if (error) throw new Error(`Failed archiving habit: ${error.message}`);
    },

    async getRecentLogs(userId: string, sinceDate: string) {
      const { data, error } = await supabase
        .from('habit_journal_logs')
        .select('id, habit_id, log_date, completed, journal_note, honor_delta')
        .eq('user_id', userId)
        .gte('log_date', sinceDate)
        .order('log_date', { ascending: false });

      if (error) throw new Error(`Failed loading journal logs: ${error.message}`);
      return (data ?? []) as HabitLogDTO[];
    },

    async upsertHabitLog(input) {
      const { data, error } = await supabase
        .from('habit_journal_logs')
        .upsert(
          {
            habit_id: input.habitId,
            user_id: input.userId,
            log_date: input.logDate,
            completed: input.completed,
            journal_note: input.journalNote,
            honor_delta: input.honorDelta,
          },
          { onConflict: 'habit_id,log_date' }
        )
        .select('id, habit_id, log_date, completed, journal_note, honor_delta')
        .single();

      if (error || !data) throw new Error(`Failed upserting log: ${error?.message}`);
      return data as HabitLogDTO;
    },
  };
}
