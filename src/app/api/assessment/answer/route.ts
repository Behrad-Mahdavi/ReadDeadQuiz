import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerAssessmentAnalytics } from '@/lib/analyticsServer';
import { ANON_TOKEN_COOKIE } from '@/lib/assessment/cookies';
import { handleAssessmentApiError } from '@/lib/assessment/httpError';
import { submitAnswer } from '@/lib/assessment/service';
import { createSupabaseAssessmentRepo } from '@/lib/assessment/supabaseRepo';

const answerSchema = z.object({
  scenarioId: z.string().uuid(),
  optionId: z.string().uuid(),
  responseMs: z.number().int().min(0).max(600000),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = answerSchema.parse(rawBody);

    const cookieStore = await cookies();
    const token = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

    const repo = createSupabaseAssessmentRepo();
    const analytics = createServerAssessmentAnalytics();

    const result = await submitAnswer(repo, analytics, token, parsed);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleAssessmentApiError(err);
  }
}
