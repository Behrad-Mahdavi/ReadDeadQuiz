import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { JournalError } from './types';

export function handleJournalApiError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: 'Invalid request payload', details: err.flatten() },
      { status: 400 }
    );
  }

  if (err instanceof JournalError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }

  console.error('[Journal API Error]', err);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
