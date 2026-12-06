import 'server-only';

import { PostHog } from 'posthog-node';
import type { AssessmentAnalytics } from './assessment/types';
import type { JournalAnalytics } from './journal/types';

async function captureServerEvent(
  distinctId: string,
  event: string,
  properties: Record<string, unknown>
) {
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!apiKey) return;

  const client = new PostHog(apiKey, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
    flushAt: 1,
    flushInterval: 0,
  });

  try {
    client.capture({
      distinctId,
      event,
      properties,
    });
    await client.shutdown();
  } catch {
    // Analytics errors must never break assessment API responses.
  }
}

export function createServerAssessmentAnalytics(): AssessmentAnalytics {
  return {
    async trackQuizStarted({ distinctId, universe_slug }) {
      await captureServerEvent(distinctId, 'quiz_started', { universe_slug });
    },
    async trackScenarioAnswered({
      distinctId,
      scenario_code,
      phase,
      step_index,
      response_ms,
    }) {
      await captureServerEvent(distinctId, 'scenario_answered', {
        scenario_code,
        phase,
        step_index,
        response_ms,
      });
    },
    async trackQuizCompleted({
      distinctId,
      primary_slug,
      secondary_slug,
      shadow_slug,
      total_duration_ms,
      is_fast_clicker,
    }) {
      await captureServerEvent(distinctId, 'quiz_completed', {
        primary_slug,
        secondary_slug,
        shadow_slug,
        total_duration_ms,
        is_fast_clicker,
      });
    },
  };
}

export function createServerJournalAnalytics(): JournalAnalytics {
  return {
    async trackSessionClaimed({ distinctId, session_id, primary_slug }) {
      await captureServerEvent(distinctId, 'session_claimed', {
        session_id,
        primary_slug,
      });
    },
    async trackHabitCheckedIn({ distinctId, habit_id, completed, has_note }) {
      await captureServerEvent(distinctId, 'habit_checked_in', {
        habit_id,
        completed,
        has_note,
      });
    },
    async trackCustomHabitCreated({ distinctId, target_trait }) {
      await captureServerEvent(distinctId, 'custom_habit_created', {
        target_trait,
      });
    },
  };
}
