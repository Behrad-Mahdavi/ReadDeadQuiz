'use client';

import { useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface AuthGateProps {
  sessionId?: string | null;
  authError?: string | null;
}

export function AuthGate({ sessionId, authError }: AuthGateProps) {
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    authError ? 'لینک ورود منقضی یا نامعتبر بود. لطفاً دوباره درخواست بده.' : null
  );

  const showGoogle = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === 'true';

  const buildRedirectUrl = () => {
    const origin = window.location.origin;
    const nextPath = sessionId ? `/journal?session=${encodeURIComponent(sessionId)}` : '/journal';
    return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
  };

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isSending) return;

    setIsSending(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: buildRedirectUrl(),
        },
      });

      if (error) {
        throw error;
      }

      setSent(true);
    } catch {
      setErrorMsg('ارسال لینک ورود با خطا مواجه شد. لطفاً ایمیل را بررسی کن و دوباره تلاش کن.');
    } finally {
      setIsSending(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: buildRedirectUrl(),
        },
      });
      if (error) throw error;
    } catch {
      setErrorMsg('اتصال با گوگل انجام نشد. لطفاً از ورود با ایمیل استفاده کن.');
    }
  };

  return (
    <div className="space-y-6 py-4 text-center">
      <div className="space-y-2">
        <p className="text-xs font-medium text-wax">دفترچه رستگاری ۲۱ روزه</p>
        <h1 className="text-2xl font-bold text-ink">گشودن دفترچه شخصی</h1>
        <p className="mx-auto max-w-md text-sm leading-7 text-ink-muted">
          برای ذخیره دائمی پرونده شخصیت، فعال‌سازی میکروعادت‌ها و ثبت شاخص شرافت روزانه، بدون
          نیاز به رمز عبور با ایمیل وارد شو.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="border border-wax/40 bg-wax/10 px-4 py-2.5 text-xs font-medium text-wax"
        >
          {errorMsg}
        </div>
      )}

      {sent ? (
        <div className="space-y-2 border border-ink-border bg-paper p-5">
          <p className="text-sm font-bold text-ink">لینک ورود به ایمیل تو ارسال شد</p>
          <p className="text-xs leading-6 text-ink-muted">
            صندوق ورودی (و پوشه Spam) ایمیل <span className="font-mono text-ink">{email}</span> را
            بررسی کن و روی لینک ورود کلیک کن تا مستقیم به دفترچه‌ات هدایت شوی.
          </p>
        </div>
      ) : (
        <form onSubmit={handleMagicLink} className="mx-auto max-w-sm space-y-3">
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            aria-label="آدرس ایمیل"
            className="min-h-[48px] w-full border border-ink-border bg-paper px-4 py-2.5 text-left text-sm text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSending}
            className="inline-flex min-h-[48px] w-full items-center justify-center border border-ink bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-ink/90 disabled:opacity-60"
          >
            {isSending ? 'در حال ارسال لینک...' : 'ارسال لینک ورود جادویی (Magic Link)'}
          </button>

          {showGoogle && (
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="inline-flex min-h-[46px] w-full items-center justify-center border border-ink-border bg-paper-card px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              ورود سریع با حساب گوگل
            </button>
          )}
        </form>
      )}
    </div>
  );
}
