'use client';

import { Check, Copy, Download, Share2 } from 'lucide-react';
import { useState } from 'react';
import { trackEvent } from '@/lib/analytics';
import { toFa } from '@/lib/fa';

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
    trackEvent('share_card_downloaded', { format, primary_slug: primarySlug });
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
        title: `پرونده شخصیت: ${primaryNameFa} (${toFa(matchPercentage)}٪)`,
        text: `من در آزمون دفترچه رستگاری ${toFa(matchPercentage)}٪ شبیه ${primaryNameFa} شدم!`,
        url: window.location.href,
      });
      trackEvent('share_card_downloaded', { format: 'story', primary_slug: primarySlug });
    } catch {
      // User cancelled share
    }
  };

  return (
    <section className="ink-card-soft grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="eyebrow">اشتراک‌گذاری</p>
          <h2 className="font-display text-2xl">کارت پرونده‌ات را منتشر کن</h2>
          <p className="text-sm font-medium leading-8 text-ink-muted">
            کارت اختصاصی جوهر سیاه‌وسفید برای استوری یا پست.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <a
            href={`/api/og/${sessionId}?format=story`}
            download={`redemption-${primarySlug}-story.png`}
            onClick={() => handleDownload('story')}
            className="btn-ink !min-h-[50px] text-sm"
          >
            <Download className="h-4 w-4" />
            کارت استوری ۹:۱۶
          </a>
          <a
            href={`/api/og/${sessionId}?format=post`}
            download={`redemption-${primarySlug}-post.png`}
            onClick={() => handleDownload('post')}
            className="btn-paper text-sm"
          >
            <Download className="h-4 w-4" />
            کارت پست ۴:۵
          </a>
          <button type="button" onClick={handleCopyLink} className="btn-paper text-sm">
            {copied ? <Check className="h-4 w-4 text-wax" /> : <Copy className="h-4 w-4" />}
            {copied ? 'لینک کپی شد' : 'کپی لینک نتیجه'}
          </button>
          <button type="button" onClick={handleNativeShare} className="btn-paper text-sm">
            <Share2 className="h-4 w-4" />
            اشتراک مستقیم
          </button>
        </div>
      </div>

      {/* Live thumbnail of the story card */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/og/${sessionId}?format=story`}
        alt="پیش‌نمایش کارت استوری"
        loading="lazy"
        className="mx-auto hidden aspect-[9/16] w-36 -rotate-2 border-2 border-ink object-cover shadow-[5px_5px_0_0_#141413] sm:block"
      />
    </section>
  );
}
