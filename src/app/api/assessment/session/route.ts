import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ANON_TOKEN_COOKIE } from '@/lib/assessment/cookies';
import { handleAssessmentApiError } from '@/lib/assessment/httpError';
import { getAssessmentSession } from '@/lib/assessment/service';
import { createSupabaseAssessmentRepo } from '@/lib/assessment/supabaseRepo';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

    const repo = createSupabaseAssessmentRepo();
    const sessionState = await getAssessmentSession(repo, token);

    return NextResponse.json(sessionState, { status: 200 });
  } catch (err) {
    return handleAssessmentApiError(err);
  }
}
