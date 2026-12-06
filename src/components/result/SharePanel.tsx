'use client';

import { Check, Copy, Download, Share2 } from 'lucide-react';
import { useState } from 'react';
import { trackEvent } from '@/lib/analytics';

interface SharePanelProps {
  sessionId: string;
  primarySlug: string;
  primaryNameFa: string;
  matchPercentage: number;
}

export function SharePanel({
  sessionId,
  primarySlug,
  primaryNameFa,
  matchPercentage,
}: SharePanelProps) {
  const [copied, setCopied] = useState(false);

  const handleDownload = (format: 'story' | 'post') => {
    trackEvent('share_card_downloaded', {
      format,
      primary_slug: primarySlug,
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: `پرونده شخصیت: ${primaryNameFa} (${matchPercentage}%)`,
        text: `من در آزمون دفترچه رستگاری ${matchPercentage}% شبیه ${primaryNameFa} شدم!`,
        url: window.location.href,
      });
      trackEvent('share_card_downloaded', {
        format: 'story',
        primary_slug: primarySlug,
      });
    } catch {
      // User cancelled share
    }
  };

  return (
    <section className="space-y-4 border border-ink-border bg-paper p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-base font-bold text-ink">اشتراک‌گذاری پرونده</h2>
        <p className="text-xs text-ink-muted">
          کارت اختصاصی جوهر سیاه‌وسفید را برای استوری یا پست دانلود کن.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={`/api/og/${sessionId}?format=story`}
          download={`redemption-${primarySlug}-story.png`}
          onClick={() => handleDownload('story')}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-ink bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink/90"
        >
          <Download className="h-4 w-4" />
          <span>دانلود کارت استوری (۹:۱۶)</span>
        </a>

        <a
          href={`/api/og/${sessionId}?format=post`}
          download={`redemption-${primarySlug}-post.png`}
          onClick={() => handleDownload('post')}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-ink-border bg-paper-card px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
        >
          <Download className="h-4 w-4" />
          <span>دانلود کارت پست (۴:۵)</span>
        </a>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 border border-ink-border bg-paper-card px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-ink"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-wax" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'لینک کپی شد' : 'کپی لینک صفحه نتیجه'}</span>
        </button>

        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-ink-border bg-paper-card px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-ink"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>اشتراک مستقیم</span>
        </button>
      </div>
    </section>
  );
}
