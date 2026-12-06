import { NextResponse } from 'next/server';
import { handleJournalApiError } from '@/lib/journal/httpError';
import { getJournalDashboard } from '@/lib/journal/service';
import { createSupabaseJournalRepo } from '@/lib/journal/supabaseRepo';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const repo = createSupabaseJournalRepo();
    const dashboard = await getJournalDashboard(repo, user?.id ?? null);

    return NextResponse.json(dashboard, { status: 200 });
  } catch (err) {
    return handleJournalApiError(err);
  }
}
