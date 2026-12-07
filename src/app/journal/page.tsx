import { AuthGate } from '@/components/journal/AuthGate';
import { JournalDashboard } from '@/components/journal/JournalDashboard';
import { FooterDisclaimer } from '@/components/layout/FooterDisclaimer';
import { PaperFrame } from '@/components/layout/PaperFrame';
import { SiteHeader } from '@/components/layout/SiteHeader';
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

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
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
    <div className="min-h-screen">
      <SiteHeader maxWidth="max-w-3xl" />
      <main className="mx-auto flex max-w-3xl flex-col px-4 pb-10 sm:px-6">
        <PaperFrame>
          {isAuthenticated ? (
            <JournalDashboard userEmail={userEmail} sessionIdParam={sessionParam} />
          ) : (
            <AuthGate sessionId={sessionParam} authError={authError} />
          )}
        </PaperFrame>
        <FooterDisclaimer />
      </main>
    </div>
  );
}
