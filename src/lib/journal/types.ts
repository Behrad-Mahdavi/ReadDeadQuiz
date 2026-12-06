import type { TraitKey } from '@/lib/psychometricEngine';
import type { StarterHabitDTO } from '@/types/assessment';
import type { HonorMetrics } from './honor';

export interface UserHabitDTO {
  id: string;
  session_id: string | null;
  target_trait: TraitKey;
  title_fa: string;
  honor_weight: number;
  is_active: boolean;
  created_at: string;
}

export interface HabitLogDTO {
  id: string;
  habit_id: string;
  log_date: string;
  completed: boolean;
  journal_note: string | null;
  honor_delta: number;
}

export interface ClaimedSessionSummaryDTO {
  sessionId: string;
  primarySlug: string;
  primaryNameFa: string;
  shadowNameFa: string;
}

export interface JournalDashboardDTO {
  claimedSession: ClaimedSessionSummaryDTO | null;
  habits: UserHabitDTO[];
  logs: HabitLogDTO[];
  honor: HonorMetrics;
}

export interface ClaimableSessionRecord {
  id: string;
  user_id: string | null;
  anonymous_token: string;
  status: 'in_progress' | 'completed';
  primary_character_slug: string | null;
  starter_habits: StarterHabitDTO[];
}

export interface JournalRepository {
  getSessionByIdForClaim(sessionId: string): Promise<ClaimableSessionRecord | null>;
  getLatestCompletedSessionByToken(token: string): Promise<ClaimableSessionRecord | null>;
  attachUserToSession(sessionId: string, userId: string): Promise<void>;
  getHabitsForSession(userId: string, sessionId: string): Promise<UserHabitDTO[]>;
  insertStarterHabits(
    userId: string,
    sessionId: string,
    habits: StarterHabitDTO[]
  ): Promise<void>;
  getLatestClaimedSessionSummary(userId: string): Promise<ClaimedSessionSummaryDTO | null>;
  getActiveHabits(userId: string): Promise<UserHabitDTO[]>;
  getHabitById(habitId: string): Promise<(UserHabitDTO & { user_id: string }) | null>;
  createHabit(input: {
    userId: string;
    sessionId: string | null;
    targetTrait: TraitKey;
    titleFa: string;
  }): Promise<UserHabitDTO>;
  archiveHabit(habitId: string, userId: string): Promise<void>;
  getRecentLogs(userId: string, sinceDate: string): Promise<HabitLogDTO[]>;
  upsertHabitLog(input: {
    habitId: string;
    userId: string;
    logDate: string;
    completed: boolean;
    journalNote: string | null;
    honorDelta: number;
  }): Promise<HabitLogDTO>;
}

export interface JournalAnalytics {
  trackSessionClaimed(props: {
    distinctId: string;
    session_id: string;
    primary_slug: string;
  }): Promise<void>;
  trackHabitCheckedIn(props: {
    distinctId: string;
    habit_id: string;
    completed: boolean;
    has_note: boolean;
  }): Promise<void>;
  trackCustomHabitCreated(props: {
    distinctId: string;
    target_trait: TraitKey;
  }): Promise<void>;
}

export class JournalError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'JournalError';
  }
}
