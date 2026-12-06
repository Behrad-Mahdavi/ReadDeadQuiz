import { describe, expect, it } from 'vitest';
import { renderResultOgImage } from '@/lib/og/cardTemplate';
import { shapePersianForSatori } from '@/lib/og/persianSatori';
import {
  clampTraitValue,
  computeRadarPolygonPoints,
  normalizeTraitToRadius,
} from '@/lib/radarGeometry';
import {
  fetchCompletedResultSnapshot,
  type RawCharacterRecord,
  type RawCompletedSessionRecord,
  type ResultDossierDTO,
  type ResultQueryRepository,
} from '../resultQuery';

const SESSION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OWNER_TOKEN = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CHAR_PRIMARY_ID = '11111111-1111-4111-8111-111111111111';
const CHAR_SECONDARY_ID = '22222222-2222-4222-8222-222222222222';
const CHAR_SHADOW_ID = '33333333-3333-4333-8333-333333333333';

function createMockResultRepo(
  status: 'in_progress' | 'completed' = 'completed'
): ResultQueryRepository {
  const session: RawCompletedSessionRecord = {
    id: SESSION_ID,
    status,
    anonymous_token: OWNER_TOKEN,
    user_vector: '[6.5,7.2,4.1,5.8,6.0,7.5]',
    primary_character_id: CHAR_PRIMARY_ID,
    secondary_character_id: CHAR_SECONDARY_ID,
    shadow_character_id: CHAR_SHADOW_ID,
    match_breakdown: {
      userVector: { O: 6.5, C: 7.2, E: 4.1, A: 5.8, N: 6.0, HH: 7.5 },
      primary: { slug: 'arthur-morgan', matchPercentage: 87 },
      secondary: { slug: 'john-marston', matchPercentage: 79 },
      shadow: { slug: 'bill-williamson', matchPercentage: 74 },
    },
    completed_at: '2026-12-07T00:00:00.000Z',
    universe_slug: 'red-dead',
  };

  const chars: RawCharacterRecord[] = [
    {
      id: CHAR_PRIMARY_ID,
      slug: 'arthur-morgan',
      name_en: 'Arthur Morgan',
      name_fa: 'آرتور مورگان',
      mbti: 'ISFP',
      enneagram: '6w5 (sp/so)',
      trait_vector: '[6,7,4,5,6,6]',
      dark_triad_risk: 'none',
      archetype_summary_fa: 'مجری وفادار و عمل‌گرا با وجدانی عمیقاً شخصی.',
      starter_habits: [
        { target_trait: 'HH', title_fa: 'ثبت یک مرز شخصی واقعی' },
        { target_trait: 'N', title_fa: 'نوشتن سه خط صادقانه در دفترچه' },
      ],
    },
    {
      id: CHAR_SECONDARY_ID,
      slug: 'john-marston',
      name_en: 'John Marston',
      name_fa: 'جان مارستون',
      mbti: 'ISTP',
      enneagram: '6w5 (sp/sx)',
      trait_vector: '[4,7,4,4,6,6]',
      dark_triad_risk: 'none',
      archetype_summary_fa: 'عمل‌گرای سرسخت و کم‌حرف.',
      starter_habits: [],
    },
    {
      id: CHAR_SHADOW_ID,
      slug: 'bill-williamson',
      name_en: 'Bill Williamson',
      name_fa: 'بیل ویلیامسون',
      mbti: 'ESTP',
      enneagram: '6w7 (sx/sp)',
      trait_vector: '[2,4,6,2,8,3]',
      dark_triad_risk: 'moderate',
      archetype_summary_fa: 'تندخو و حساس به تحقیر.',
      starter_habits: [],
    },
  ];

  return {
    async getSessionForResult(id: string) {
      return id === SESSION_ID ? session : null;
    },
    async getCharactersByIds(ids: string[]) {
      return chars.filter((c) => ids.includes(c.id));
    },
  };
}

describe('Station 4: Radar Geometry, Persian Satori, Result Query & OG PNG', () => {
  it('clamps trait values to 1..10 and computes 6 radar vertices', () => {
    expect(clampTraitValue(-3)).toBe(1);
    expect(clampTraitValue(14)).toBe(10);
    expect(clampTraitValue(Number.NaN)).toBe(1);

    expect(normalizeTraitToRadius(1, 100)).toBeCloseTo(15, 2);
    expect(normalizeTraitToRadius(10, 100)).toBeCloseTo(100, 2);

    const points = computeRadarPolygonPoints(
      { O: 6, C: 7, E: 4, A: 5, N: 6, HH: 8 },
      190,
      165,
      100
    );
    expect(points).toHaveLength(6);
    expect(points[0].key).toBe('O');
    expect(points[0].x).toBe(190); // Top axis at -PI/2
    expect(points[0].y).toBeLessThan(165);
  });

  it('shapes Persian text and preserves Latin/numeric tokens for Satori', () => {
    const shaped = shapePersianForSatori('آرتور مورگان 87% ISFP');
    expect(shaped).toContain('ISFP');
    expect(shaped).toContain('87');
    // Should contain Arabic Presentation Forms-B (reshaped glyphs), not raw unshaped input
    expect(shaped).not.toBe('آرتور مورگان 87% ISFP');
    expect(/[\uFE70-\uFEFF]/.test(shaped)).toBe(true);
  });

  it('enforces completed status, zero token leak, and accurate isOwner check in resultQuery', async () => {
    // Non-UUID -> null
    const invalidRes = await fetchCompletedResultSnapshot(
      createMockResultRepo('completed'),
      'not-a-uuid',
      OWNER_TOKEN
    );
    expect(invalidRes).toBeNull();

    // In-progress -> null
    const inProgressRes = await fetchCompletedResultSnapshot(
      createMockResultRepo('in_progress'),
      SESSION_ID,
      OWNER_TOKEN
    );
    expect(inProgressRes).toBeNull();

    // Owner token matches -> isOwner = true, zero leak of anonymous_token
    const ownerRes = await fetchCompletedResultSnapshot(
      createMockResultRepo('completed'),
      SESSION_ID,
      OWNER_TOKEN
    );
    expect(ownerRes).not.toBeNull();
    expect(ownerRes?.isOwner).toBe(true);
    expect(ownerRes?.primary.character.slug).toBe('arthur-morgan');
    expect(ownerRes?.primary.character.vector).toEqual({
      O: 6,
      C: 7,
      E: 4,
      A: 5,
      N: 6,
      HH: 6,
    });
    expect(JSON.stringify(ownerRes)).not.toContain(OWNER_TOKEN);

    // Visitor token -> isOwner = false
    const visitorRes = await fetchCompletedResultSnapshot(
      createMockResultRepo('completed'),
      SESSION_ID,
      null
    );
    expect(visitorRes?.isOwner).toBe(false);
  });

  it('renders a valid PNG buffer with \\x89PNG signature for the OG story card', async () => {
    const mockResult: ResultDossierDTO = (await fetchCompletedResultSnapshot(
      createMockResultRepo('completed'),
      SESSION_ID,
      OWNER_TOKEN
    ))!;

    const response = renderResultOgImage(mockResult, 'story');
    const buffer = Buffer.from(await response.arrayBuffer());

    expect(buffer.length).toBeGreaterThan(5000);
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    expect(buffer[0]).toBe(0x89);
    expect(buffer[1]).toBe(0x50);
    expect(buffer[2]).toBe(0x4e);
    expect(buffer[3]).toBe(0x47);
  });
});
