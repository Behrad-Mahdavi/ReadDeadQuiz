import { z } from 'zod';
import type { TraitVector } from '@/lib/psychometricEngine';
import type { PublicCharacterSummary, StarterHabitDTO } from '@/types/assessment';
import { parsePgVector } from './serializers';

const uuidSchema = z.string().uuid();

export interface ResultCharacterWithVector extends PublicCharacterSummary {
  vector: TraitVector;
}

export interface ResultDossierDTO {
  sessionId: string;
  universeSlug: string;
  completedAt: string;
  isOwner: boolean;
  userVector: TraitVector;
  primary: {
    character: ResultCharacterWithVector;
    matchPercentage: number;
  };
  secondary: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
  shadow: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
}

export interface RawCompletedSessionRecord {
  id: string;
  status: 'in_progress' | 'completed';
  anonymous_token: string;
  user_vector: string | number[] | null;
  primary_character_id: string | null;
  secondary_character_id: string | null;
  shadow_character_id: string | null;
  match_breakdown: {
    userVector?: TraitVector;
    primary?: { slug: string; matchPercentage: number };
    secondary?: { slug: string; matchPercentage: number };
    shadow?: { slug: string; matchPercentage: number };
  } | null;
  completed_at: string | null;
  universe_slug: string;
}

export interface RawCharacterRecord {
  id: string;
  slug: string;
  name_en: string;
  name_fa: string;
  mbti: string;
  enneagram: string;
  trait_vector: string | number[];
  dark_triad_risk: 'none' | 'moderate' | 'high';
  archetype_summary_fa: string;
  starter_habits: StarterHabitDTO[] | null;
}

export interface ResultQueryRepository {
  getSessionForResult(sessionId: string): Promise<RawCompletedSessionRecord | null>;
  getCharactersByIds(ids: string[]): Promise<RawCharacterRecord[]>;
}

function toPublicCharacterSummary(row: RawCharacterRecord): PublicCharacterSummary {
  return {
    slug: row.slug,
    name_en: row.name_en,
    name_fa: row.name_fa,
    mbti: row.mbti,
    enneagram: row.enneagram,
    dark_triad_risk: row.dark_triad_risk,
    archetype_summary_fa: row.archetype_summary_fa,
    starter_habits: Array.isArray(row.starter_habits) ? row.starter_habits : [],
  };
}

export async function fetchCompletedResultSnapshot(
  repo: ResultQueryRepository,
  sessionId: string,
  anonToken: string | null | undefined
): Promise<ResultDossierDTO | null> {
  const parsed = uuidSchema.safeParse(sessionId);
  if (!parsed.success) {
    return null;
  }

  const session = await repo.getSessionForResult(parsed.data);
  if (!session || session.status !== 'completed') {
    return null;
  }

  if (
    !session.primary_character_id ||
    !session.secondary_character_id ||
    !session.shadow_character_id
  ) {
    return null;
  }

  const charIds = Array.from(
    new Set([
      session.primary_character_id,
      session.secondary_character_id,
      session.shadow_character_id,
    ])
  );

  const charRows = await repo.getCharactersByIds(charIds);
  const charMap = new Map(charRows.map((c) => [c.id, c]));

  const primaryRow = charMap.get(session.primary_character_id);
  const secondaryRow = charMap.get(session.secondary_character_id);
  const shadowRow = charMap.get(session.shadow_character_id);

  if (!primaryRow || !secondaryRow || !shadowRow) {
    return null;
  }

  const userVector = session.match_breakdown?.userVector
    ? session.match_breakdown.userVector
    : session.user_vector
      ? parsePgVector(session.user_vector)
      : { O: 5.5, C: 5.5, E: 5.5, A: 5.5, N: 5.5, HH: 5.5 };

  const isOwner = Boolean(anonToken && anonToken === session.anonymous_token);

  return {
    sessionId: session.id,
    universeSlug: session.universe_slug,
    completedAt: session.completed_at ?? new Date().toISOString(),
    isOwner,
    userVector,
    primary: {
      character: {
        ...toPublicCharacterSummary(primaryRow),
        vector: parsePgVector(primaryRow.trait_vector),
      },
      matchPercentage: session.match_breakdown?.primary?.matchPercentage ?? 0,
    },
    secondary: {
      character: toPublicCharacterSummary(secondaryRow),
      matchPercentage: session.match_breakdown?.secondary?.matchPercentage ?? 0,
    },
    shadow: {
      character: toPublicCharacterSummary(shadowRow),
      matchPercentage: session.match_breakdown?.shadow?.matchPercentage ?? 0,
    },
  };
}
