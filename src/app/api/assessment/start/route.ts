import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerAssessmentAnalytics } from '@/lib/analyticsServer';
import { ANON_TOKEN_COOKIE, getAnonCookieOptions } from '@/lib/assessment/cookies';
import { handleAssessmentApiError } from '@/lib/assessment/httpError';
import { startAssessment } from '@/lib/assessment/service';
import { createSupabaseAssessmentRepo } from '@/lib/assessment/supabaseRepo';

const startSchema = z.object({
  universeSlug: z.string().min(1).max(64).optional(),
  forceNew: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = startSchema.parse(rawBody);

    const cookieStore = await cookies();
    const existingToken = cookieStore.get(ANON_TOKEN_COOKIE)?.value ?? null;

    const repo = createSupabaseAssessmentRepo();
    const analytics = createServerAssessmentAnalytics();

    const { response, anonymousToken } = await startAssessment(repo, analytics, {
      universeSlug: parsed.universeSlug,
      forceNew: parsed.forceNew,
      existingToken,
    });

    const res = NextResponse.json(response, { status: 200 });
    res.cookies.set(ANON_TOKEN_COOKIE, anonymousToken, getAnonCookieOptions());
    return res;
  } catch (err) {
    return handleAssessmentApiError(err);
  }
}
