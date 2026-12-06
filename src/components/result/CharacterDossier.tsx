import { InkDivider } from '@/components/layout/PaperFrame';
import type { PublicCharacterSummary } from '@/types/assessment';

interface CharacterDossierProps {
  primary: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
  secondary: {
    character: PublicCharacterSummary;
    matchPercentage: number;
  };
}

function EngravedCrest() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 72"
      className="h-16 w-16 shrink-0 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
    >
      <rect x="8" y="8" width="56" height="56" rx="2" className="stroke-ink/35" />
      <circle cx="36" cy="36" r="21" />
      <path d="M36 18v36M18 36h36" className="stroke-ink/30" />
      <polygon points="36,22 44,36 36,50 28,36" className="fill-ink/10" />
      <circle cx="36" cy="36" r="3" fill="#8B2621" stroke="#8B2621" />
    </svg>
  );
}

export function CharacterDossier({ primary, secondary }: CharacterDossierProps) {
  const { character, matchPercentage } = primary;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <EngravedCrest />
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-wax">
              تطابق اصلی پرونده
            </p>
            <h1 className="text-2xl font-bold text-ink sm:text-3xl">
              {character.name_fa}
            </h1>
            <p className="font-mono text-xs tracking-wider text-ink-muted">
              {character.name_en}
            </p>
          </div>
        </div>

        <div className="flex items-baseline gap-1.5 self-start border border-ink bg-ink px-4 py-2 text-paper">
          <span className="font-mono text-2xl font-bold sm:text-3xl">
            {matchPercentage}%
          </span>
          <span className="text-xs text-paper/80">تطابق</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="border border-ink-border bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
          MBTI: {character.mbti}
        </span>
        <span className="border border-ink-border bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
          Enneagram: {character.enneagram}
        </span>
      </div>

      <p className="text-sm leading-8 text-ink sm:text-base">
        {character.archetype_summary_fa}
      </p>

      <InkDivider />

      <div className="flex flex-col justify-between gap-2 border border-ink-border bg-paper p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-muted">رگه ثانویه (Secondary Flavor)</p>
          <p className="text-sm font-bold text-ink">
            {secondary.character.name_fa}{' '}
            <span className="font-mono text-xs font-normal text-ink-muted">
              ({secondary.character.name_en})
            </span>
          </p>
          <p className="text-xs text-ink-muted">{secondary.character.archetype_summary_fa}</p>
        </div>
        <span className="shrink-0 self-start border border-ink-border bg-paper-card px-3 py-1 font-mono text-sm font-semibold text-ink sm:self-center">
          {secondary.matchPercentage}%
        </span>
      </div>
    </section>
  );
}
