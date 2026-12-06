import type { TraitKey } from '@/lib/psychometricEngine';
import { computeHonorMetrics } from './honor';
import {
  JournalError,
  type HabitLogDTO,
  type JournalAnalytics,
  type JournalDashboardDTO,
  type JournalRepository,
  type UserHabitDTO,
} from './types';

export const MAX_ACTIVE_HABITS = 3;

export async function claimSessionForUser(
  repo: JournalRepository,
  analytics: JournalAnalytics,
  input: {
    userId: string | null | undefined;
    sessionId?: string | null;
    anonToken?: string | null;
  }
): Promise<{ sessionId: string; seededHabitsCount: number; alreadyClaimed: boolean }> {
  if (!input.userId) {
    throw new JournalError(401, 'Authentication required to claim session');
  }

  let session = null;
  if (input.sessionId) {
    session = await repo.getSessionByIdForClaim(input.sessionId);
  } else if (input.anonToken) {
    session = await repo.getLatestCompletedSessionByToken(input.anonToken);
  } else {
    throw new JournalError(400, 'Missing sessionId or anonymous session token');
  }

  if (!session) {
    throw new JournalError(404, 'Assessment session not found');
  }

  // Strict Anti-Hijack Rule:
  // Allow ONLY if already owned by this user OR (unowned AND cookie token matches)
  const isAlreadyOwner = session.user_id === input.userId;
  const isUnownedWithMatchingToken =
    session.user_id === null &&
    Boolean(input.anonToken) &&
    input.anonToken === session.anonymous_token;

  if (!isAlreadyOwner && !isUnownedWithMatchingToken) {
    throw new JournalError(403, 'Forbidden: cannot claim this assessment session');
  }

  if (!isAlreadyOwner) {
    await repo.attachUserToSession(session.id, input.userId);
  }

  let seededHabitsCount = 0;
  if (session.status === 'completed' && session.starter_habits.length > 0) {
    const existingForSession = await repo.getHabitsForSession(input.userId, session.id);
    if (existingForSession.length === 0) {
      const toInsert = session.starter_habits.slice(0, MAX_ACTIVE_HABITS);
      await repo.insertStarterHabits(input.userId, session.id, toInsert);
      seededHabitsCount = toInsert.length;
    }
  }

  if (!isAlreadyOwner) {
    await analytics.trackSessionClaimed({
      distinctId: input.userId,
      session_id: session.id,
      primary_slug: session.primary_character_slug ?? 'unknown',
    });
  }

  return {
    sessionId: session.id,
    seededHabitsCount,
    alreadyClaimed: isAlreadyOwner,
  };
}

export async function getJournalDashboard(
  repo: JournalRepository,
  userId: string | null | undefined,
  referenceDate = new Date()
): Promise<JournalDashboardDTO> {
  if (!userId) {
    throw new JournalError(401, 'Authentication required');
  }

  const sinceDateObj = new Date(referenceDate);
  sinceDateObj.setUTCDate(sinceDateObj.getUTCDate() - 21);
  const sinceDate = sinceDateObj.toISOString().slice(0, 10);

  const [claimedSession, habits, logs] = await Promise.all([
    repo.getLatestClaimedSessionSummary(userId),
    repo.getActiveHabits(userId),
    repo.getRecentLogs(userId, sinceDate),
  ]);

  const honor = computeHonorMetrics(logs, referenceDate);

  return {
    claimedSession,
    habits,
    logs,
    honor,
  };
}

export async function upsertDailyCheckin(
  repo: JournalRepository,
  analytics: JournalAnalytics,
  userId: string | null | undefined,
  input: {
    habitId: string;
    logDate: string;
    completed: boolean;
    journalNote?: string | null;
  }
): Promise<HabitLogDTO> {
  if (!userId) {
    throw new JournalError(401, 'Authentication required');
  }

  const habit = await repo.getHabitById(input.habitId);
  if (!habit) {
    throw new JournalError(404, 'Habit not found');
  }
  if (habit.user_id !== userId) {
    throw new JournalError(403, 'Forbidden: cannot modify another user habit');
  }

  const normalizedNote = input.journalNote?.trim() ? input.journalNote.trim() : null;
  const honorDelta = input.completed ? (normalizedNote ? 8 : 5) : 0;

  const saved = await repo.upsertHabitLog({
    habitId: input.habitId,
    userId,
    logDate: input.logDate,
    completed: input.completed,
    journalNote: normalizedNote,
    honorDelta,
  });

  await analytics.trackHabitCheckedIn({
    distinctId: userId,
    habit_id: input.habitId,
    completed: input.completed,
    has_note: Boolean(normalizedNote),
  });

  return saved;
}

export async function createCustomHabit(
  repo: JournalRepository,
  analytics: JournalAnalytics,
  userId: string | null | undefined,
  input: {
    titleFa: string;
    targetTrait: TraitKey;
    sessionId?: string | null;
  }
): Promise<UserHabitDTO> {
  if (!userId) {
    throw new JournalError(401, 'Authentication required');
  }

  const activeHabits = await repo.getActiveHabits(userId);
  if (activeHabits.length >= MAX_ACTIVE_HABITS) {
    throw new JournalError(
      400,
      `حداکثر ${MAX_ACTIVE_HABITS} عادت فعال هم‌زمان در نسخه رایگان مجاز است`
    );
  }

  const created = await repo.createHabit({
    userId,
    sessionId: input.sessionId ?? null,
    targetTrait: input.targetTrait,
    titleFa: input.titleFa.trim(),
  });

  await analytics.trackCustomHabitCreated({
    distinctId: userId,
    target_trait: input.targetTrait,
  });

  return created;
}

export async function archiveHabit(
  repo: JournalRepository,
  userId: string | null | undefined,
  habitId: string
): Promise<void> {
  if (!userId) {
    throw new JournalError(401, 'Authentication required');
  }

  const habit = await repo.getHabitById(habitId);
  if (!habit) {
    throw new JournalError(404, 'Habit not found');
  }
  if (habit.user_id !== userId) {
    throw new JournalError(403, 'Forbidden: cannot archive another user habit');
  }

  await repo.archiveHabit(habitId, userId);
}
