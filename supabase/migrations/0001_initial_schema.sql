-- ============================================================
-- 1. EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================================
-- 2. UNIVERSES (World-Agnostic Architecture)
-- ============================================================
CREATE TABLE public.universes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE, -- e.g. 'red-dead'
  title_fa    TEXT NOT NULL,
  title_en    TEXT NOT NULL,
  theme_key   TEXT NOT NULL DEFAULT 'vintage-ink',
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. CHARACTERS (Psychometric Vectors + Metadata)
-- Vector order: [O, C, E, A, N, HH] on scale [1.0 .. 10.0]
-- ============================================================
CREATE TABLE public.characters (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id          UUID NOT NULL REFERENCES public.universes(id) ON DELETE CASCADE,
  slug                 TEXT NOT NULL,
  name_en              TEXT NOT NULL,
  name_fa              TEXT NOT NULL,
  mbti                 CHAR(4) NOT NULL,
  enneagram            TEXT NOT NULL,
  trait_vector         vector(6) NOT NULL,
  -- tie_breakers: { fi_over_ti: -1..1, hostility_vs_anxiety: -1..1 }
  tie_breakers         JSONB NOT NULL DEFAULT '{}'::jsonb,
  dark_triad_risk      TEXT NOT NULL CHECK (dark_triad_risk IN ('none', 'moderate', 'high')),
  archetype_summary_fa TEXT NOT NULL,
  starter_habits       JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (universe_id, slug)
);

-- HNSW index for fast L2 / Cosine nearest-neighbor retrieval
CREATE INDEX idx_characters_vector_l2
  ON public.characters USING hnsw (trait_vector vector_l2_ops);

-- ============================================================
-- 4. ADAPTIVE SCENARIO BANK (Questions & Weighted Options)
-- ============================================================
CREATE TABLE public.scenarios (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id         UUID NOT NULL REFERENCES public.universes(id) ON DELETE CASCADE,
  code                TEXT NOT NULL UNIQUE, -- e.g. 'RDR_CORE_01', 'RDR_TIE_FI_TI'
  phase               TEXT NOT NULL CHECK (phase IN ('core', 'tie_breaker')),
  display_order       INT NOT NULL,
  target_dimensions   TEXT[] NOT NULL, -- e.g. ARRAY['HH','C','A']
  target_tie_breaker  TEXT CHECK (target_tie_breaker IN ('fi_over_ti', 'hostility_vs_anxiety')),
  prompt_fa           TEXT NOT NULL,
  context_hint_fa     TEXT,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.scenario_options (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id     UUID NOT NULL REFERENCES public.scenarios(id) ON DELETE CASCADE,
  option_key      CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  label_fa        TEXT NOT NULL,
  -- Deltas added to raw trait accumulators before normalization
  delta_vector    vector(6) NOT NULL,
  -- Secondary psychometric signals: { fi_over_ti?: number, hostility_vs_anxiety?: number }
  axis_signals    JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (scenario_id, option_key)
);

-- ============================================================
-- 5. ASSESSMENT SESSIONS & ANSWERS (Anonymous-First Funnel)
-- ============================================================
CREATE TABLE public.assessment_sessions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id             UUID NOT NULL REFERENCES public.universes(id),
  user_id                 UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  anonymous_token         UUID NOT NULL DEFAULT gen_random_uuid(),
  status                  TEXT NOT NULL DEFAULT 'in_progress'
                            CHECK (status IN ('in_progress', 'completed')),
  user_vector             vector(6),
  user_tie_breakers       JSONB,
  primary_character_id    UUID REFERENCES public.characters(id),
  secondary_character_id  UUID REFERENCES public.characters(id),
  shadow_character_id     UUID REFERENCES public.characters(id),
  match_breakdown         JSONB, -- Full ranked scores & narrative payload
  share_card_url          TEXT,
  completed_at            TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_anon_token ON public.assessment_sessions(anonymous_token);
CREATE INDEX idx_sessions_user_id ON public.assessment_sessions(user_id);

CREATE TABLE public.assessment_answers (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  scenario_id    UUID NOT NULL REFERENCES public.scenarios(id),
  option_id      UUID NOT NULL REFERENCES public.scenario_options(id),
  response_ms    INT, -- Useful for PostHog / carelessness detection
  answered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, scenario_id)
);

-- ============================================================
-- 6. HABIT LOOP & CAMP DYNAMICS (Phase 2/3 Hooks Ready)
-- ============================================================
CREATE TABLE public.user_habits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id      UUID REFERENCES public.assessment_sessions(id),
  target_trait    TEXT NOT NULL CHECK (target_trait IN ('O','C','E','A','N','HH')),
  title_fa        TEXT NOT NULL,
  honor_weight    INT NOT NULL DEFAULT 5,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.habit_journal_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id        UUID NOT NULL REFERENCES public.user_habits(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date        DATE NOT NULL DEFAULT CURRENT_DATE,
  completed       BOOLEAN NOT NULL DEFAULT TRUE,
  journal_note    TEXT,
  honor_delta     INT NOT NULL DEFAULT 5,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (habit_id, log_date)
);

CREATE TABLE public.camps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id     UUID NOT NULL REFERENCES public.universes(id),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name_fa         TEXT NOT NULL,
  invite_code     TEXT NOT NULL UNIQUE,
  dynamics_cache  JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.camp_members (
  camp_id         UUID NOT NULL REFERENCES public.camps(id) ON DELETE CASCADE,
  session_id      UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (camp_id, session_id)
);

-- ============================================================
-- 7. PGVECTOR RPC FOR FAST INITIAL KNN PRE-FILTERING
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_nearest_characters(
  p_universe_slug TEXT,
  p_query_vector  vector(6),
  p_limit         INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  name_fa TEXT,
  l2_distance DOUBLE PRECISION
)
LANGUAGE SQL STABLE AS $$
  SELECT
    c.id,
    c.slug,
    c.name_fa,
    (c.trait_vector <-> p_query_vector) AS l2_distance
  FROM public.characters c
  JOIN public.universes u ON u.id = c.universe_id
  WHERE u.slug = p_universe_slug
  ORDER BY c.trait_vector <-> p_query_vector
  LIMIT p_limit;
$$;

-- ============================================================
-- 8. ROW LEVEL SECURITY (Core Policies)
-- ============================================================
ALTER TABLE public.assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_journal_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own sessions"
  ON public.assessment_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users manage own habits"
  ON public.user_habits FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users manage own journal logs"
  ON public.habit_journal_logs FOR ALL
  USING (auth.uid() = user_id);