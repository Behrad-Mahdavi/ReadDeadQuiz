import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerJournalAnalytics } from '@/lib/analyticsServer';
import { handleJournalApiError } from '@/lib/journal/httpError';
import { createCustomHabit } from '@/lib/journal/service';
import { createSupabaseJournalRepo } from '@/lib/journal/supabaseRepo';
import { createClient } from '@/lib/supabase/server';

const createHabitSchema = z.object({
  titleFa: z.string().min(2).max(160),
  targetTrait: z.enum(['O', 'C', 'E', 'A', 'N', 'HH']),
  sessionId: z.string().uuid().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = createHabitSchema.parse(rawBody);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const repo = createSupabaseJournalRepo();
    const analytics = createServerJournalAnalytics();

    const habit = await createCustomHabit(repo, analytics, user?.id ?? null, parsed);
    return NextResponse.json(habit, { status: 201 });
  } catch (err) {
    return handleJournalApiError(err);
  }
}
