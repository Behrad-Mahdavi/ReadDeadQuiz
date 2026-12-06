import posthog from 'posthog-js';

export type AnalyticsEvent =
  | {
      name: 'quiz_started';
      properties: {
        universe_slug: string;
      };
    }
  | {
      name: 'scenario_answered';
      properties: {
        scenario_code: string;
        phase: 'core' | 'tie_breaker';
        step_index: number;
        response_ms: number;
      };
    }
  | {
      name: 'quiz_completed';
      properties: {
        primary_slug: string;
        secondary_slug: string;
        shadow_slug: string;
        total_duration_ms: number;
        is_fast_clicker: boolean;
      };
    }
  | {
      name: 'share_card_downloaded';
      properties: {
        format: 'story' | 'post';
        primary_slug: string;
      };
    }
  | {
      name: 'habit_waitlist_or_claim_clicked';
      properties: {
        primary_slug: string;
      };
    };

let isInitialized = false;

export function initAnalytics() {
  if (typeof window === 'undefined' || isInitialized) return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: true,
  });
  isInitialized = true;
}

export function trackEvent<E extends AnalyticsEvent>(
  event: E['name'],
  properties: E['properties']
) {
  if (typeof window === 'undefined') return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.capture(event, properties);
}
