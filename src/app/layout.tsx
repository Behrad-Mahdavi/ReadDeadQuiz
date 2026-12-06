import type { Metadata } from 'next';
import { Vazirmatn } from 'next/font/google';
import { PostHogProvider } from '@/components/providers/PostHogProvider';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'دفترچه رستگاری | آزمون روان‌سنجی و عادت‌سازی هویت‌محور',
  description:
    '۱۸ موقعیت واقعی و خاکستری؛ کشف الگوی شخصیتی، سایه استرس و مسیر عادت‌سازی اختصاصی تو در ۴ دقیقه.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-wax/15 selection:text-ink">
        <div className="paper-noise-overlay" aria-hidden="true" />
        <PostHogProvider>
          <div className="relative z-10">{children}</div>
        </PostHogProvider>
      </body>
    </html>
  );
}
