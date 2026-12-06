import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerJournalAnalytics } from '@/lib/analyticsServer';
import { handleJournalApiError } from '@/lib/journal/httpError';
import { upsertDailyCheckin } from '@/lib/journal/service';
import { createSupabaseJournalRepo } from '@/lib/journal/supabaseRepo';
import { createClient } from '@/lib/supabase/server';

const checkinSchema = z.object({
  habitId: z.string().uuid(),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed: z.boolean(),
  journalNote: z.string().max(280).optional(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = checkinSchema.parse(rawBody);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const repo = createSupabaseJournalRepo();
    const analytics = createServerJournalAnalytics();

    const log = await upsertDailyCheckin(repo, analytics, user?.id ?? null, parsed);
    return NextResponse.json(log, { status: 200 });
  } catch (err) {
    return handleJournalApiError(err);
  }
}
