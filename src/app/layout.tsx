import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { MotionProvider } from '@/components/providers/MotionProvider';
import { PostHogProvider } from '@/components/providers/PostHogProvider';
import './globals.css';

const estedad = localFont({
  src: [
    { path: '../assets/fonts/Estedad-Light.ttf', weight: '300', style: 'normal' },
    { path: '../assets/fonts/Estedad-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../assets/fonts/Estedad-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../assets/fonts/Estedad-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../assets/fonts/Estedad-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../assets/fonts/Estedad-ExtraBold.ttf', weight: '800', style: 'normal' },
    { path: '../assets/fonts/Estedad-Black.ttf', weight: '900', style: 'normal' },
  ],
  variable: '--font-estedad',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'دفترچه رستگاری | آزمون روان‌سنجی و عادت‌سازی هویت‌محور',
  description:
    '۱۸ موقعیت واقعی و خاکستری؛ کشف الگوی شخصیتی، سایه استرس و مسیر عادت‌سازی اختصاصی تو در ۴ دقیقه.',
};

export const viewport: Viewport = {
  themeColor: '#F5F1E8',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={estedad.variable}>
      <body className="min-h-screen bg-paper text-ink antialiased">
        {/* Hand-inked rough edge filter reused by stamps, seals and underlines */}
        <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
          <defs>
            <filter id="ink-rough" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
            </filter>
          </defs>
        </svg>
        <div className="paper-noise-overlay" aria-hidden="true" />
        <MotionProvider>
          <PostHogProvider>
            <div className="relative z-10">{children}</div>
          </PostHogProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
