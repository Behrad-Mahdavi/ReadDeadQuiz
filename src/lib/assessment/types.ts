import type { CharacterProfile, TieBreakers, TraitVector } from '@/lib/psychometricEngine';
import type { ServerScenarioOptionRow, ServerScenarioRow } from '@/types/assessment';

export interface ServerCharacterRow extends CharacterProfile {
  id: string;
}

export interface ServerScenarioWithOptions extends ServerScenarioRow {
  options: ServerScenarioOptionRow[];
}

export interface AssessmentSessionRecord {
  id: string;
  universe_id: string;
  anonymous_token: string;
  status: 'in_progress' | 'completed';
}

export interface AssessmentAnswerRecord {
  id: string;
  session_id: string;
  scenario_id: string;
  option_id: string;
  response_ms: number | null;
  answered_at: string;
}

export interface CompleteSessionPayload {
  user_vector: string;
  user_tie_breakers: TieBreakers;
  primary_character_id: string;
  secondary_character_id: string;
  shadow_character_id: string;
  match_breakdown: {
    userVector: TraitVector;
    userTieBreakers: TieBreakers;
    primary: { slug: string; matchPercentage: number };
    secondary: { slug: string; matchPercentage: number };
    shadow: { slug: string; matchPercentage: number };
    rankedSlugs: { slug: string; matchPercentage: number }[];
  };
  completed_at: string;
  status: 'completed';
}

export interface AssessmentRepository {
  getUniverseBySlug(slug: string): Promise<{ id: string; slug: string } | null>;
  createSession(universeId: string): Promise<AssessmentSessionRecord>;
  getSessionByToken(token: string): Promise<AssessmentSessionRecord | null>;
  getActiveScenariosWithOptions(universeId: string): Promise<ServerScenarioWithOptions[]>;
  getCharactersByUniverse(universeId: string): Promise<ServerCharacterRow[]>;
  getSessionAnswers(sessionId: string): Promise<AssessmentAnswerRecord[]>;
  insertAnswer(input: {
    sessionId: string;
    scenarioId: string;
    optionId: string;
    responseMs: number;
  }): Promise<{ inserted: boolean }>;
  completeSession(sessionId: string, payload: CompleteSessionPayload): Promise<void>;
}

export interface AssessmentAnalytics {
  trackQuizStarted(props: { distinctId: string; universe_slug: string }): Promise<void>;
  trackScenarioAnswered(props: {
    distinctId: string;
    scenario_code: string;
    phase: 'core' | 'tie_breaker';
    step_index: number;
    response_ms: number;
  }): Promise<void>;
  trackQuizCompleted(props: {
    distinctId: string;
    primary_slug: string;
    secondary_slug: string;
    shadow_slug: string;
    total_duration_ms: number;
    is_fast_clicker: boolean;
  }): Promise<void>;
}

export class AssessmentError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'AssessmentError';
  }
}
