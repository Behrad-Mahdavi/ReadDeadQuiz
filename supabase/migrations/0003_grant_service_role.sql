-- ============================================================================
-- 0003: Grant schema/table/sequence/function privileges for Supabase roles
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Phase 2 client-side RLS tables for authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_habits, public.habit_journal_logs TO authenticated;
GRANT SELECT ON public.assessment_sessions TO authenticated;
