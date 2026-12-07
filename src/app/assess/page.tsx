'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { InkProgress } from '@/components/assessment/InkProgress';
import { ScenarioCard } from '@/components/assessment/ScenarioCard';
import { WaxSeal } from '@/components/ink/WaxSeal';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { InkDivider, PaperFrame } from '@/components/layout/PaperFrame';
import type {
  AnswerAssessmentResponse,
  CompleteAssessmentResponse,
  PublicScenarioDTO,
  SessionStatusResponse,
  StartAssessmentResponse,
} from '@/types/assessment';

type ViewState =
  | { kind: 'loading' }
  | {
      kind: 'in_progress';
      sessionId: string;
      stepIndex: number;
      totalSteps: number;
      scenario: PublicScenarioDTO;
    }
  | { kind: 'completed_prompt'; sessionId: string }
  | { kind: 'completing' }
  | { kind: 'error'; message: string };

export default function AssessPage() {
  const router = useRouter();
  const [view, setView] = useState<ViewState>({ kind: 'loading' });
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const questionStartRef = useRef<number>(0);

  const finalizeAssessment = useCallback(async () => {
    setView({ kind: 'completing' });
    setInlineError(null);

    const res = await fetch('/api/assessment/complete', {
      method: 'POST',
    });

    if (!res.ok) {
      throw new Error('خطا در نهایی‌سازی پرونده شخصیت');
    }

    const data = (await res.json()) as CompleteAssessmentResponse;
    router.replace(`/result/${data.sessionId}`);
  }, [router]);

  const startNewAssessment = useCallback(async (forceNew = false) => {
    setView({ kind: 'loading' });
    setInlineError(null);
    setSelectedOptionId(null);

    const res = await fetch('/api/assessment/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ universeSlug: 'red-dead', forceNew }),
    });

    if (!res.ok) {
      throw new Error('امکان آغاز نشست آزمون وجود ندارد');
    }

    const data = (await res.json()) as StartAssessmentResponse;
    setView({
      kind: 'in_progress',
      sessionId: data.sessionId,
      stepIndex: data.stepIndex,
      totalSteps: data.totalSteps,
      scenario: data.scenario,
    });
  }, []);

  const bootstrapSession = useCallback(async () => {
    try {
      setView({ kind: 'loading' });
      const res = await fetch('/api/assessment/session', {
        method: 'GET',
        cache: 'no-store',
      });

      if (res.status === 404) {
        await startNewAssessment(false);
        return;
      }

      if (!res.ok) {
        throw new Error('خطا در بازیابی نشست آزمون');
      }

      const data = (await res.json()) as SessionStatusResponse;

      if (data.status === 'completed') {
        setView({ kind: 'completed_prompt', sessionId: data.sessionId });
        return;
      }

      if (data.status === 'ready_to_complete') {
        await finalizeAssessment();
        return;
      }

      setView({
        kind: 'in_progress',
        sessionId: data.sessionId,
        stepIndex: data.stepIndex,
        totalSteps: data.totalSteps,
        scenario: data.scenario,
      });
    } catch (err) {
      setView({
        kind: 'error',
        message: err instanceof Error ? err.message : 'خطای غیرمنتظره در بارگذاری آزمون',
      });
    }
  }, [finalizeAssessment, startNewAssessment]);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  // Reset response timer whenever the active scenario changes
  useEffect(() => {
    if (view.kind === 'in_progress') {
      questionStartRef.current = performance.now();
      setSelectedOptionId(null);
    }
  }, [view.kind === 'in_progress' ? view.scenario.id : null, view.kind]);

  const handleSelectOption = useCallback(
    async (optionId: string) => {
      if (view.kind !== 'in_progress' || isSubmitting) return;

      setIsSubmitting(true);
      setSelectedOptionId(optionId);
      setInlineError(null);

      const elapsed = Math.max(
        0,
        Math.min(600000, Math.round(performance.now() - questionStartRef.current))
      );

      try {
        const res = await fetch('/api/assessment/answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scenarioId: view.scenario.id,
            optionId,
            responseMs: elapsed,
          }),
        });

        if (!res.ok) {
          throw new Error('ثبت پاسخ با خطا مواجه شد. لطفاً دوباره تلاش کن.');
        }

        const data = (await res.json()) as AnswerAssessmentResponse;

        if (data.status === 'ready_to_complete') {
          await finalizeAssessment();
          return;
        }

        setView({
          kind: 'in_progress',
          sessionId: view.sessionId,
          stepIndex: data.stepIndex,
          totalSteps: data.totalSteps,
          scenario: data.scenario,
        });
      } catch (err) {
        setInlineError(
          err instanceof Error ? err.message : 'خطا در ارتباط با سرور. دوباره امتحان کن.'
        );
        setSelectedOptionId(null);
      } finally {
        setIsSubmitting(false);
      }
    },
    [finalizeAssessment, isSubmitting, view]
  );

  // Desktop keyboard shortcuts: keys 1..4
  useEffect(() => {
    if (view.kind !== 'in_progress' || isSubmitting) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && view.scenario.options[idx]) {
        e.preventDefault();
        handleSelectOption(view.scenario.options[idx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectOption, isSubmitting, view]);

  return (
    <div className="min-h-screen">
      <SiteHeader maxWidth="max-w-3xl" />
      <main className="mx-auto flex max-w-3xl flex-col px-4 pb-10 sm:px-6">
        <PaperFrame>
          {view.kind === 'loading' && (
            <div className="space-y-5 py-16 text-center">
              <WaxSeal size={64} className="mx-auto animate-float" animate={false} />
              <p className="text-sm font-bold text-ink-muted">در حال گشودن صفحات دفترچه...</p>
            </div>
          )}

          {view.kind === 'completing' && (
            <div className="space-y-5 py-16 text-center">
              <WaxSeal size={92} className="mx-auto" glyph="مهر" />
              <p className="font-display text-2xl text-ink">در حال مهر و تدوین پرونده تو...</p>
              <p className="text-xs font-bold text-ink-muted">
                تطبیق بردار ۶ بعدی و استخراج سایه استرس در حال انجام است.
              </p>
            </div>
          )}

          {view.kind === 'error' && (
            <div className="space-y-5 py-12 text-center">
              <p className="text-base font-black text-wax">{view.message}</p>
              <button type="button" onClick={bootstrapSession} className="btn-ink !min-h-[48px] text-sm">
                تلاش مجدد
              </button>
            </div>
          )}

          {view.kind === 'completed_prompt' && (
            <div className="space-y-6 py-4 text-center">
              <span className="stamp text-sm">پرونده تکمیل‌شده</span>
              <h1 className="font-display text-3xl text-ink">تو قبلاً این دفترچه را تکمیل کرده‌ای</h1>
              <p className="mx-auto max-w-md text-sm font-medium leading-8 text-ink-muted">
                می‌توانی پرونده نتیجه قبلی‌ات را ببینی یا با یک نشست تازه، آزمون را از ابتدا شروع کنی.
              </p>

              <InkDivider />

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link href={`/result/${view.sessionId}`} className="btn-ink !min-h-[52px] text-sm">
                  مشاهده پرونده نتیجه قبلی
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    startNewAssessment(true).catch((err) =>
                      setView({
                        kind: 'error',
                        message: err instanceof Error ? err.message : 'خطا در شروع آزمون جدید',
                      })
                    )
                  }
                  className="btn-paper text-sm"
                >
                  شروع آزمون جدید از ابتدا
                </button>
              </div>
            </div>
          )}

          {view.kind === 'in_progress' && (
            <div className="space-y-9">
              <InkProgress currentStep={view.stepIndex} totalSteps={view.totalSteps} />

              {inlineError && (
                <div
                  role="alert"
                  className="border-[1.5px] border-wax bg-wax/10 px-4 py-3 text-xs font-black text-wax"
                >
                  {inlineError}
                </div>
              )}

              <ScenarioCard
                scenario={view.scenario}
                selectedOptionId={selectedOptionId}
                isSubmitting={isSubmitting}
                onSelectOption={handleSelectOption}
              />
            </div>
          )}
        </PaperFrame>

        <FooterDisclaimer />
      </main>
    </div>
  );
}
