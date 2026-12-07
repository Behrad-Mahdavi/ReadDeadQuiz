import Link from 'next/link';
import { WaxSeal } from '@/components/ink/WaxSeal';
import { cn } from '@/lib/utils';

interface SiteHeaderProps {
  className?: string;
  maxWidth?: string;
}

export function SiteHeader({ className, maxWidth = 'max-w-6xl' }: SiteHeaderProps) {
  return (
    <header className={cn('mx-auto flex w-full items-center justify-between px-4 py-5 sm:px-6', maxWidth, className)}>
      <Link href="/" className="group flex items-center gap-3">
        <WaxSeal size={42} animate={false} className="transition-transform group-hover:rotate-6" />
        <span className="leading-tight">
          <span className="block text-lg font-black text-ink">دفترچه رستگاری</span>
          <span className="block text-[11px] font-medium tracking-wide text-ink-muted">
            Redemption Journal
          </span>
        </span>
      </Link>

      <nav className="flex items-center gap-2 text-sm font-bold">
        <Link
          href="/journal"
          className="border-b-2 border-transparent px-2 py-1 text-ink-muted transition-colors hover:border-wax hover:text-ink"
        >
          دفترچه من
        </Link>
        <Link href="/assess" className="btn-paper hidden !min-h-[40px] !px-4 !py-1.5 text-sm sm:inline-flex">
          شروع آزمون
        </Link>
      </nav>
    </header>
  );
}
