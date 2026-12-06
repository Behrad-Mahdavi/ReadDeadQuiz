import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function getSafeNextPath(rawNext: string | null, sessionParam: string | null): string {
  let target = '/journal';
  if (rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('://')) {
    target = rawNext;
  }

  if (sessionParam && !target.includes('session=')) {
    const sep = target.includes('?') ? '&' : '?';
    return `${target}${sep}session=${encodeURIComponent(sessionParam)}`;
  }

  return target;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');
  const sessionParam = searchParams.get('session');

  const safePath = getSafeNextPath(next, sessionParam);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safePath}`);
    }
  }

  return NextResponse.redirect(`${origin}/journal?authError=callback_failed`);
}
