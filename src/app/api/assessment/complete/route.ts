import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerAssessmentAnalytics } from '@/lib/analyticsServer';
import { ANON_TOKEN_COOKIE } from '@/lib/assessment/cookies';
import { handleAssessmentApiError } from '@/lib/assessment/httpError';
import { completeAssessment } from '@/lib/assessment/service';
import { createSupabaseAssessmentRepo } from '@/lib/assessment/supabaseRepo';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

    const repo = createSupabaseAssessmentRepo();
    const analytics = createServerAssessmentAnalytics();

    const result = await completeAssessment(repo, analytics, token);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleAssessmentApiError(err);
  }
}
