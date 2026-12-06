-- ============================================================================
-- PHASE 2 MIGRATION: Journal Constraints & Explicit RLS Policies
-- ============================================================================

-- 1. Prevent duplicate starter habits per (user, session, title)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_habits_unique_session_title
  ON public.user_habits (user_id, session_id, title_fa)
  WHERE session_id IS NOT NULL;

-- 2. Explicit RLS policies with WITH CHECK (auth.uid() = user_id)
DROP POLICY IF EXISTS "Users manage own habits" ON public.user_habits;
CREATE POLICY "Users manage own habits"
  ON public.user_habits
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own journal logs" ON public.habit_journal_logs;
CREATE POLICY "Users manage own journal logs"
  ON public.habit_journal_logs
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
