import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AssessmentError } from './types';

export function handleAssessmentApiError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: 'Invalid request payload', details: err.flatten() },
      { status: 400 }
    );
  }

  if (err instanceof AssessmentError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }

  console.error('[Assessment API Error]', err);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
