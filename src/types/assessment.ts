import type { TieBreakers, TraitKey, TraitVector } from '@/lib/psychometricEngine';

// ============================================================================
// PUBLIC DTOs (Safe for Client Components & API Responses - Zero Blind Leaks)
// ============================================================================

export type ScenarioPhase = 'core' | 'tie_breaker';
export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface PublicScenarioOptionDTO {
  id: string;
  labelFa: string;
}

export interface PublicScenarioDTO {
  id: string;
  promptFa: string;
  contextHintFa: string | null;
  options: PublicScenarioOptionDTO[];
}

export interface StartAssessmentResponse {
  sessionId: string;
  stepIndex: number;
  totalSteps: number;
  scenario: PublicScenarioDTO;
}

export type SessionStatusResponse =
  | {
      status: 'completed';
      sessionId: string;
    }
  | {
      status: 'in_progress';
      sessionId: string;
      stepIndex: number;
      totalSteps: number;
      scenario: PublicScenarioDTO;
    }
  | {
      status: 'ready_to_complete';
      sessionId: string;
      stepIndex: number;
      totalSteps: number;
    };

export interface AnswerAssessmentRequest {
  scenarioId: string;
  optionId: string;
  responseMs: number;
}

export type AnswerAssessmentResponse =
  | {
      status: 'in_progress';
      stepIndex: number;
      totalSteps: number;
      scenario: PublicScenarioDTO;
    }
  | {
      status: 'ready_to_complete';
      stepIndex: number;
      totalSteps: number;
    };

export interface CompleteAssessmentResponse {
  sessionId: string;
  status: 'completed';
}

export interface StarterHabitDTO {
  target_trait: TraitKey;
  title_fa: string;
}

export interface PublicCharacterSummary {
  slug: string;
  name_en: string;
  name_fa: string;
  mbti: string;
  enneagram: string;
  dark_triad_risk: 'none' | 'moderate' | 'high';
  archetype_summary_fa: string;
  starter_habits: StarterHabitDTO[];
}

export interface PublicScoredCharacter {
  character: PublicCharacterSummary;
  matchPercentage: number;
}

export interface PublicResultSnapshot {
  sessionId: string;
  universeSlug: string;
  completedAt: string;
  userVector: TraitVector;
  primary: PublicScoredCharacter;
  secondary: PublicScoredCharacter;
  shadow: PublicScoredCharacter;
}

// ============================================================================
// SERVER-ONLY TYPES (Never serialize to client props or API responses)
// ============================================================================

export interface ServerScenarioOptionRow {
  id: string;
  scenario_id: string;
  option_key: OptionKey;
  label_fa: string;
  delta_vector: string | number[];
  axis_signals: Partial<TieBreakers> | null;
}

export interface ServerScenarioRow {
  id: string;
  universe_id: string;
  code: string;
  phase: ScenarioPhase;
  display_order: number;
  target_dimensions: TraitKey[];
  target_tie_breaker: keyof TieBreakers | null;
  prompt_fa: string;
  context_hint_fa: string | null;
  is_active: boolean;
}
