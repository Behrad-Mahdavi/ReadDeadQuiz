'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { SessionStatusResponse } from '@/types/assessment';
import { toFa } from '@/lib/fa';

export function ResumeSessionLink() {
  const [stepIndex, setStepIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/assessment/session', { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as SessionStatusResponse;
      })
      .then((data) => {
        if (!active || !data) return;
        if (data.status === 'in_progress') {
          setStepIndex(data.stepIndex);
        }
      })
      .catch(() => {
        // Ignore silent probe failure on landing page
      });

    return () => {
      active = false;
    };
  }, []);

  if (stepIndex === null) return null;

  return (
    <Link
      href="/assess"
      className="inline-flex items-center gap-2 border-b-2 border-wax pb-0.5 text-sm font-black text-ink transition-colors hover:text-wax"
    >
      <span>ادامه آزمون ناتمام</span>
      <span className="text-xs font-bold text-ink-muted">(صفحه {toFa(stepIndex)} از ۱۸)</span>
    </Link>
  );
}
