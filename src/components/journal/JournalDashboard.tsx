'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { InkDivider } from '@/components/layout/PaperFrame';
import type { JournalDashboardDTO } from '@/lib/journal/types';
import { createClient } from '@/lib/supabase/client';
import { CampTeaserCard } from './CampTeaserCard';
import { DailyHabitList } from './DailyHabitList';
import { HonorMeter } from './HonorMeter';
import { RedemptionGrid } from './RedemptionGrid';

interface JournalDashboardProps {
  userEmail: string | null;
  sessionIdParam: string | null;
}

export function JournalDashboard({
  userEmail,
  sessionIdParam,
}: JournalDashboardProps) {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<JournalDashboardDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayDate = new Date().toISOString().slice(0, 10);

  const loadDashboard = useCallback(async () => {
    const res = await fetch('/api/journal/dashboard', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('خطا در دریافت اطلاعات دفترچه');
    }
    const data = (await res.json()) as JournalDashboardDTO;
    setDashboard(data);
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        setIsLoading(true);
        setErrorMsg(null);

        // Attempt silent/explicit claim if sessionIdParam or anon cookie exists
        const claimRes = await fetch('/api/journal/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sessionIdParam ? { sessionId: sessionIdParam } : {}),
        });

        if (claimRes.ok) {
          const claimData = (await claimRes.json()) as {
            seededHabitsCount: number;
            alreadyClaimed: boolean;
          };
          if (active && claimData.seededHabitsCount > 0) {
            setWelcomeBanner(
              `دفترچه تو با ${claimData.seededHabitsCount} میکروعادت پیشنهادی شخصیتت آماده شد.`
            );
          }
        }

        await loadDashboard();
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : 'خطا در بارگذاری دفترچه روزانه'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [loadDashboard, sessionIdParam]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  };

  if (isLoading) {
    return (
      <div className="space-y-4 py-12 text-center">
        <div className="mx-auto h-6 w-6 animate-pulse rounded-full border border-ink/40 bg-wax/30" />
        <p className="text-sm text-ink-muted">در حال باز کردن دفترچه روزانه...</p>
      </div>
    );
  }

  if (errorMsg || !dashboard) {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="text-sm font-medium text-wax">
          {errorMsg ?? 'امکان بارگذاری دفترچه وجود ندارد'}
        </p>
        <button
          type="button"
          onClick={() => loadDashboard().catch(() => undefined)}
          className="border border-ink bg-ink px-5 py-2 text-xs font-medium text-paper"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-border pb-4">
        <div>
          <p className="text-xs text-ink-muted">دفترچه شخصی</p>
          <h1 className="text-xl font-bold text-ink">مسیر رستگاری روزانه</h1>
          {userEmail && (
            <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{userEmail}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 border border-ink-border bg-paper px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-ink hover:text-ink"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>خروج</span>
        </button>
      </div>

      {welcomeBanner && (
        <div className="border border-ink/30 bg-ink/[0.04] px-4 py-3 text-xs font-medium text-ink">
          {welcomeBanner}
        </div>
      )}

      <HonorMeter honor={dashboard.honor} claimedSession={dashboard.claimedSession} />

      <InkDivider />

      <DailyHabitList
        habits={dashboard.habits}
        logs={dashboard.logs}
        todayDate={todayDate}
        claimedSessionId={dashboard.claimedSession?.sessionId ?? null}
        onRefresh={loadDashboard}
      />

      <RedemptionGrid
        completedDaysCount={dashboard.honor.completedDaysCount}
        milestones={dashboard.honor.milestones}
      />

      <CampTeaserCard />
    </div>
  );
}
