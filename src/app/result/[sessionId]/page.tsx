import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { InkDivider, PaperFrame } from '@/components/layout/PaperFrame';
import { CharacterDossier } from '@/components/result/CharacterDossier';
import { HabitBridge } from '@/components/result/HabitBridge';
import { RadarChart } from '@/components/result/RadarChart';
import { ShadowReveal } from '@/components/result/ShadowReveal';
import { SharePanel } from '@/components/result/SharePanel';
import { ANON_TOKEN_COOKIE } from '@/lib/assessment/cookies';
import { fetchCompletedResultSnapshot } from '@/lib/assessment/resultQuery';
import { createSupabaseResultQueryRepo } from '@/lib/assessment/resultQuerySupabase';
import type { TraitKey } from '@/lib/psychometricEngine';
import { RADAR_TRAIT_ORDER, TRAIT_LABELS_FA } from '@/lib/radarGeometry';

interface ResultPageProps {
  params: Promise<{ sessionId: string }>;
}

export async function generateMetadata({
  params,
}: ResultPageProps): Promise<Metadata> {
  const { sessionId } = await params;
  const result = await fetchCompletedResultSnapshot(
    createSupabaseResultQueryRepo(),
    sessionId,
    null
  );

  if (!result) {
    return {
      title: 'پرونده یافت نشد | دفترچه رستگاری',
    };
  }

  const title = `${result.primary.character.name_fa} (${result.primary.matchPercentage}%) | دفترچه رستگاری`;
  const description = `تطابق روان‌سنجی با ${result.primary.character.name_fa} (${result.primary.character.mbti} • ${result.primary.character.enneagram}) — ${result.primary.character.archetype_summary_fa}`;
  const ogImage = `/api/og/${sessionId}?format=og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

function getTraitExtremes(userVector: Record<TraitKey, number>) {
  const entries = RADAR_TRAIT_ORDER.map((k) => ({ key: k, val: userVector[k] }));
  const sortedDesc = [...entries].sort((a, b) => b.val - a.val);
  const strongest = sortedDesc[0];
  // Most vulnerable: highest N if N >= 6.5, otherwise lowest protective trait (C, HH, A)
  const protective = entries
    .filter((e) => e.key !== 'N')
    .sort((a, b) => a.val - b.val);
  const vulnerable =
    userVector.N >= 6.5 ? { key: 'N' as TraitKey, val: userVector.N } : protective[0];

  return { strongest, vulnerable };
}

export default async function ResultPage({ params }: ResultPageProps) {
  const { sessionId } = await params;
  const cookieStore = await cookies();
  const anonToken = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

  const result = await fetchCompletedResultSnapshot(
    createSupabaseResultQueryRepo(),
    sessionId,
    anonToken
  );

  if (!result) {
    notFound();
  }

  const { strongest, vulnerable } = getTraitExtremes(result.userVector);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-between px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <Link href="/" className="transition-colors hover:text-ink">
            ← صفحه اصلی دفترچه
          </Link>
          <span>پرونده شماره {result.sessionId.slice(0, 8)}</span>
        </div>

        <PaperFrame className="space-y-8">
          {/* Section 1: Character Dossier */}
          <CharacterDossier primary={result.primary} secondary={result.secondary} />

          <InkDivider />

          {/* Section 2: Psychometric Radar & Comparison */}
          <section className="space-y-6">
            <div className="space-y-1 text-center">
              <p className="text-xs font-medium text-ink-muted">نقشه ۶ بعدی شخصیت</p>
              <h2 className="text-lg font-bold text-ink">
                تطبیق بردار تو با {result.primary.character.name_fa}
              </h2>
            </div>

            <RadarChart
              userVector={result.userVector}
              characterVector={result.primary.character.vector}
              characterNameFa={result.primary.character.name_fa}
            />

            <div className="space-y-3 border border-ink-border bg-paper p-4">
              {RADAR_TRAIT_ORDER.map((key) => {
                const userVal = result.userVector[key];
                const charVal = result.primary.character.vector[key];
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{TRAIT_LABELS_FA[key]}</span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        تو: {userVal.toFixed(1)} | {result.primary.character.name_fa}:{' '}
                        {charVal.toFixed(1)}
                      </span>
                    </div>
                    <div className="relative h-2 w-full bg-ink-border/60">
                      <div
                        className="absolute inset-y-0 right-0 bg-ink"
                        style={{ width: `${(userVal / 10) * 100}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-wax"
                        style={{ right: `${(charVal / 10) * 100}%` }}
                        title={`${result.primary.character.name_fa}: ${charVal}`}
                      />
                    </div>
                  </div>
                );
              })}

              <p className="pt-2 text-xs leading-6 text-ink-muted">
                قوی‌ترین شاخص تو در این الگو{' '}
                <strong className="text-ink">{TRAIT_LABELS_FA[strongest.key]}</strong> (
                {strongest.val.toFixed(1)}/۱۰) و حساس‌ترین نقطه برای مراقبت روزانه{' '}
                <strong className="text-wax">{TRAIT_LABELS_FA[vulnerable.key]}</strong> (
                {vulnerable.val.toFixed(1)}/۱۰) است.
              </p>
            </div>
          </section>

          <InkDivider />

          {/* Section 3: Stress Shadow Reveal */}
          <ShadowReveal shadow={result.shadow} />

          {/* Section 4: Phase 2 Bridge or Viral CTA */}
          <HabitBridge
            sessionId={result.sessionId}
            isOwner={result.isOwner}
            primarySlug={result.primary.character.slug}
            primaryNameFa={result.primary.character.name_fa}
            starterHabits={result.primary.character.starter_habits}
          />

          {/* Section 5: Share Panel */}
          <SharePanel
            sessionId={result.sessionId}
            primarySlug={result.primary.character.slug}
            primaryNameFa={result.primary.character.name_fa}
            matchPercentage={result.primary.matchPercentage}
          />
        </PaperFrame>
      </div>

      <FooterDisclaimer />
    </main>
  );
}
