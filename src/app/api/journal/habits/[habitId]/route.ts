import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleJournalApiError } from '@/lib/journal/httpError';
import { archiveHabit } from '@/lib/journal/service';
import { createSupabaseJournalRepo } from '@/lib/journal/supabaseRepo';
import { createClient } from '@/lib/supabase/server';

const uuidSchema = z.string().uuid();

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ habitId: string }> }
) {
  try {
    const { habitId } = await context.params;
    const validId = uuidSchema.parse(habitId);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const repo = createSupabaseJournalRepo();
    await archiveHabit(repo, user?.id ?? null, validId);

    return NextResponse.json({ archived: true, habitId: validId }, { status: 200 });
  } catch (err) {
    return handleJournalApiError(err);
  }
}
