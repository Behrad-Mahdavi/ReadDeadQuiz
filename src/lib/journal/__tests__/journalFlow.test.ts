import { describe, expect, it } from 'vitest';
import { computeHonorMetrics } from '../honor';
import {
  claimSessionForUser,
  createCustomHabit,
  upsertDailyCheckin,
} from '../service';
import {
  type ClaimableSessionRecord,
  type HabitLogDTO,
  type JournalAnalytics,
  type JournalRepository,
  type UserHabitDTO,
} from '../types';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const SESSION_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ANON_TOKEN_1 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function createInMemoryJournalHarness() {
  const sessions = new Map<string, ClaimableSessionRecord>([
    [
      SESSION_1,
      {
        id: SESSION_1,
        user_id: null,
        anonymous_token: ANON_TOKEN_1,
        status: 'completed',
        primary_character_slug: 'arthur-morgan',
        starter_habits: [
          { target_trait: 'HH', title_fa: 'ثبت یک مرز شخصی واقعی' },
          { target_trait: 'N', title_fa: 'نوشتن سه خط صادقانه در دفترچه' },
        ],
      },
    ],
  ]);

  const habits: Array<UserHabitDTO & { user_id: string }> = [];
  const logs: Array<HabitLogDTO & { user_id: string }> = [];
  const events: Array<{ event: string; props: Record<string, unknown> }> = [];
  let seq = 1;

  const repo: JournalRepository = {
    async getSessionByIdForClaim(sessionId) {
      const s = sessions.get(sessionId);
      return s ? { ...s } : null;
    },
    async getLatestCompletedSessionByToken(token) {
      for (const s of sessions.values()) {
        if (s.anonymous_token === token && s.status === 'completed') {
          return { ...s };
        }
      }
      return null;
    },
    async attachUserToSession(sessionId, userId) {
      const s = sessions.get(sessionId);
      if (s) s.user_id = userId;
    },
    async getHabitsForSession(userId, sessionId) {
      return habits.filter((h) => h.user_id === userId && h.session_id === sessionId);
    },
    async insertStarterHabits(userId, sessionId, starterHabits) {
      for (const h of starterHabits) {
        const exists = habits.some(
          (x) => x.user_id === userId && x.session_id === sessionId && x.title_fa === h.title_fa
        );
        if (!exists) {
          habits.push({
            id: `00000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`,
            user_id: userId,
            session_id: sessionId,
            target_trait: h.target_trait,
            title_fa: h.title_fa,
            honor_weight: 5,
            is_active: true,
            created_at: new Date().toISOString(),
          });
        }
      }
    },
    async getLatestClaimedSessionSummary() {
      return null;
    },
    async getActiveHabits(userId) {
      return habits.filter((h) => h.user_id === userId && h.is_active);
    },
    async getHabitById(habitId) {
      return habits.find((h) => h.id === habitId) ?? null;
    },
    async createHabit(input) {
      const created: UserHabitDTO & { user_id: string } = {
        id: `00000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`,
        user_id: input.userId,
        session_id: input.sessionId,
        target_trait: input.targetTrait,
        title_fa: input.titleFa,
        honor_weight: 5,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      habits.push(created);
      return created;
    },
    async archiveHabit(habitId, userId) {
      const found = habits.find((h) => h.id === habitId && h.user_id === userId);
      if (found) found.is_active = false;
    },
    async getRecentLogs(userId, sinceDate) {
      return logs.filter((l) => l.user_id === userId && l.log_date >= sinceDate);
    },
    async upsertHabitLog(input) {
      const idx = logs.findIndex(
        (l) => l.habit_id === input.habitId && l.log_date === input.logDate
      );
      const row: HabitLogDTO & { user_id: string } = {
        id: idx >= 0 ? logs[idx].id : `log-${seq++}`,
        user_id: input.userId,
        habit_id: input.habitId,
        log_date: input.logDate,
        completed: input.completed,
        journal_note: input.journalNote,
        honor_delta: input.honorDelta,
      };
      if (idx >= 0) logs[idx] = row;
      else logs.push(row);
      return row;
    },
  };

  const analytics: JournalAnalytics = {
    async trackSessionClaimed(props) {
      events.push({ event: 'session_claimed', props });
    },
    async trackHabitCheckedIn(props) {
      events.push({ event: 'habit_checked_in', props });
    },
    async trackCustomHabitCreated(props) {
      events.push({ event: 'custom_habit_created', props });
    },
  };

  return { repo, analytics, habits, events };
}

describe('Phase 2 Journal, Honor Meter & Anti-Hijack Claim', () => {
  it('computes Honor Meter score, note bonus, streak, level, and [-100..+100] bounds', () => {
    const refDate = new Date('2026-12-07T12:00:00.000Z');
    const metrics = computeHonorMetrics(
      [
        { log_date: '2026-12-07', completed: true, journal_note: 'امروز مرز گذاشتم' }, // +8
        { log_date: '2026-12-06', completed: true, journal_note: null }, // +5
        { log_date: '2026-12-05', completed: true, journal_note: 'یادداشت' }, // +8
        { log_date: '2026-12-03', completed: true, journal_note: '' }, // +5 (streak breaks on Dec 4)
      ],
      refDate
    );

    expect(metrics.honorScore).toBe(26);
    expect(metrics.currentStreakDays).toBe(3);
    expect(metrics.completedDaysCount).toBe(4);
    expect(metrics.level).toBe('گذار');
    expect(metrics.milestones.find((m) => m.day === 3)?.unlocked).toBe(true);
    expect(metrics.milestones.find((m) => m.day === 7)?.unlocked).toBe(false);

    // Clamping upper bound +100
    const manyLogs = Array.from({ length: 25 }, (_, i) => ({
      log_date: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
      completed: true,
      journal_note: 'note',
    }));
    expect(computeHonorMetrics(manyLogs, refDate).honorScore).toBe(100);
  });

  it('enforces anti-hijack security on claimSessionForUser and idempotent starter habit seeding', async () => {
    const { repo, analytics, habits, events } = createInMemoryJournalHarness();

    // 1. Unauthenticated -> 401
    await expect(
      claimSessionForUser(repo, analytics, {
        userId: null,
        sessionId: SESSION_1,
        anonToken: ANON_TOKEN_1,
      })
    ).rejects.toMatchObject({ statusCode: 401 });

    // 2. Wrong rd_anon_token -> 403
    await expect(
      claimSessionForUser(repo, analytics, {
        userId: USER_A,
        sessionId: SESSION_1,
        anonToken: 'wrong-token',
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // 3. Valid claim by USER_A -> seeds 2 starter habits
    const firstClaim = await claimSessionForUser(repo, analytics, {
      userId: USER_A,
      sessionId: SESSION_1,
      anonToken: ANON_TOKEN_1,
    });
    expect(firstClaim.alreadyClaimed).toBe(false);
    expect(firstClaim.seededHabitsCount).toBe(2);
    expect(habits).toHaveLength(2);
    expect(events.filter((e) => e.event === 'session_claimed')).toHaveLength(1);

    // 4. Another user (USER_B) trying to hijack already-claimed session -> 403
    await expect(
      claimSessionForUser(repo, analytics, {
        userId: USER_B,
        sessionId: SESSION_1,
        anonToken: ANON_TOKEN_1,
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // 5. Idempotent re-claim by owner (USER_A) -> does NOT duplicate habits
    const secondClaim = await claimSessionForUser(repo, analytics, {
      userId: USER_A,
      sessionId: SESSION_1,
      anonToken: null,
    });
    expect(secondClaim.alreadyClaimed).toBe(true);
    expect(secondClaim.seededHabitsCount).toBe(0);
    expect(habits).toHaveLength(2);
  });

  it('handles daily check-in and enforces 3 active habits cap', async () => {
    const { repo, analytics, habits } = createInMemoryJournalHarness();

    await claimSessionForUser(repo, analytics, {
      userId: USER_A,
      sessionId: SESSION_1,
      anonToken: ANON_TOKEN_1,
    });

    // Check-in with note -> honor_delta = 8
    const log = await upsertDailyCheckin(repo, analytics, USER_A, {
      habitId: habits[0].id,
      logDate: '2026-12-07',
      completed: true,
      journalNote: 'تمرین انجام شد',
    });
    expect(log.honor_delta).toBe(8);

    // 3rd habit allowed
    await createCustomHabit(repo, analytics, USER_A, {
      titleFa: 'عادت سوم شخصی',
      targetTrait: 'C',
      sessionId: SESSION_1,
    });
    expect(habits).toHaveLength(3);

    // 4th habit rejected with 400
    await expect(
      createCustomHabit(repo, analytics, USER_A, {
        titleFa: 'عادت چهارم غیرمجاز',
        targetTrait: 'O',
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
