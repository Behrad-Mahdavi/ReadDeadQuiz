import { NextResponse } from 'next/server';
import { fetchCompletedResultSnapshot } from '@/lib/assessment/resultQuery';
import { createSupabaseResultQueryRepo } from '@/lib/assessment/resultQuerySupabase';
import { renderResultOgImage, type OgFormat } from '@/lib/og/cardTemplate';

export const runtime = 'nodejs';

function parseFormat(raw: string | null): OgFormat {
  if (raw === 'story' || raw === 'post' || raw === 'og') {
    return raw;
  }
  return 'og';
}

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const { searchParams } = new URL(request.url);
  const format = parseFormat(searchParams.get('format'));

  const result = await fetchCompletedResultSnapshot(
    createSupabaseResultQueryRepo(),
    sessionId,
    null
  );

  if (!result) {
    return NextResponse.json({ error: 'Result not found' }, { status: 404 });
  }

  const imageResponse = renderResultOgImage(result, format);
  imageResponse.headers.set(
    'Cache-Control',
    'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
  );

  return imageResponse;
}
