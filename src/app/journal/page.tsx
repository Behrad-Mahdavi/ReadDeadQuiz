import Link from 'next/link';
import { AuthGate } from '@/components/journal/AuthGate';
import { JournalDashboard } from '@/components/journal/JournalDashboard';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { PaperFrame } from '@/components/layout/PaperFrame';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface JournalPageProps {
  searchParams: Promise<{ session?: string; authError?: string }>;
}

export default async function JournalPage({ searchParams }: JournalPageProps) {
  const params = await searchParams;
  const sessionParam = params.session ?? null;
  const authError = params.authError ?? null;

  let userEmail: string | null = null;
  let isAuthenticated = false;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isAuthenticated = true;
        userEmail = user.email ?? null;
      }
    } catch {
      isAuthenticated = false;
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-between px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <Link href="/" className="transition-colors hover:text-ink">
            ← بازگشت به صفحه اصلی
          </Link>
          <span>دفترچه رستگاری</span>
        </div>

        <PaperFrame>
          {isAuthenticated ? (
            <JournalDashboard
              userEmail={userEmail}
              sessionIdParam={sessionParam}
            />
          ) : (
            <AuthGate sessionId={sessionParam} authError={authError} />
          )}
        </PaperFrame>
      </div>

      <FooterDisclaimer />
    </main>
  );
}
