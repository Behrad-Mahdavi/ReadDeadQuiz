import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { PaperFrame } from '@/components/layout/PaperFrame';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Reveal } from '@/components/ink/Motion';
import { toFa } from '@/lib/fa';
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
    <div className="min-h-screen">
      <SiteHeader maxWidth="max-w-4xl" />
      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-10 sm:px-6">
        {/* Section 1: Character Dossier */}
        <PaperFrame>
          <CharacterDossier
            primary={result.primary}
            secondary={result.secondary}
            caseNumber={toFa(result.sessionId.slice(0, 4).replace(/[^0-9]/g, '7'))}
          />
        </PaperFrame>

        {/* Section 2: Psychometric Radar & Comparison */}
        <Reveal>
          <section className="ink-card-soft space-y-8 p-6 sm:p-10">
            <div className="space-y-2 text-center">
              <p className="eyebrow justify-center">نقشه ۶ بعدی شخصیت</p>
              <h2 className="font-display text-2xl sm:text-4xl">
                تو در برابر {result.primary.character.name_fa}
              </h2>
            </div>

            <RadarChart
              userVector={result.userVector}
              characterVector={result.primary.character.vector}
              characterNameFa={result.primary.character.name_fa}
            />

            <div className="space-y-4 border-t border-ink-border pt-6">
              {RADAR_TRAIT_ORDER.map((key) => {
                const userVal = result.userVector[key];
                const charVal = result.primary.character.vector[key];
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-sm font-black text-ink">{TRAIT_LABELS_FA[key]}</span>
                      <span className="font-bold text-ink-muted">
                        تو {toFa(userVal.toFixed(1))} · {result.primary.character.name_fa}{' '}
                        {toFa(charVal.toFixed(1))}
                      </span>
                    </div>
                    <div className="relative h-3 w-full border border-ink bg-paper">
                      <div className="absolute inset-y-0 right-0 bg-ink" style={{ width: `${(userVal / 10) * 100}%` }} />
                      <div
                        className="absolute -bottom-1 -top-1 w-[3px] bg-wax"
                        style={{ right: `${(charVal / 10) * 100}%` }}
                        title={`${result.primary.character.name_fa}: ${charVal}`}
                      />
                    </div>
                  </div>
                );
              })}

              <p className="border-r-[3px] border-wax bg-wax/5 py-3 pr-4 text-sm font-medium leading-8 text-ink-muted">
                قوی‌ترین شاخص تو در این الگو{' '}
                <strong className="font-black text-ink">{TRAIT_LABELS_FA[strongest.key]}</strong> (
                {toFa(strongest.val.toFixed(1))} از ۱۰) و حساس‌ترین نقطه برای مراقبت روزانه{' '}
                <strong className="font-black text-wax">{TRAIT_LABELS_FA[vulnerable.key]}</strong> (
                {toFa(vulnerable.val.toFixed(1))} از ۱۰) است.
              </p>
            </div>
          </section>
        </Reveal>

        {/* Section 3: Stress Shadow Reveal */}
        <Reveal>
          <ShadowReveal shadow={result.shadow} />
        </Reveal>

        {/* Section 4: Phase 2 Bridge or Viral CTA */}
        <Reveal>
          <HabitBridge
            sessionId={result.sessionId}
            isOwner={result.isOwner}
            primarySlug={result.primary.character.slug}
            primaryNameFa={result.primary.character.name_fa}
            starterHabits={result.primary.character.starter_habits}
          />
        </Reveal>

        {/* Section 5: Share Panel */}
        <Reveal>
          <SharePanel
            sessionId={result.sessionId}
            primarySlug={result.primary.character.slug}
            primaryNameFa={result.primary.character.name_fa}
            matchPercentage={result.primary.matchPercentage}
          />
        </Reveal>

        <FooterDisclaimer />
      </main>
    </div>
  );
}
