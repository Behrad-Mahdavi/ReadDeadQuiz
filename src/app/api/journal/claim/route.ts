import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerJournalAnalytics } from '@/lib/analyticsServer';
import { ANON_TOKEN_COOKIE } from '@/lib/assessment/cookies';
import { handleJournalApiError } from '@/lib/journal/httpError';
import { claimSessionForUser } from '@/lib/journal/service';
import { createSupabaseJournalRepo } from '@/lib/journal/supabaseRepo';
import { createClient } from '@/lib/supabase/server';

const claimSchema = z.object({
  sessionId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = claimSchema.parse(rawBody);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const cookieStore = await cookies();
    const anonToken = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

    const repo = createSupabaseJournalRepo();
    const analytics = createServerJournalAnalytics();

    const result = await claimSessionForUser(repo, analytics, {
      userId: user?.id ?? null,
      sessionId: parsed.sessionId ?? null,
      anonToken,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleJournalApiError(err);
  }
}
