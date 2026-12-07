import { toFa } from '@/lib/fa';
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
  caseNumber: string;
}

function EngravedCrest() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      className="h-24 w-24 shrink-0 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="6" y="6" width="84" height="84" rx="2" strokeWidth="2" />
      <rect x="13" y="13" width="70" height="70" rx="1" className="stroke-ink/35" strokeDasharray="3 4" />
      <circle cx="48" cy="48" r="26" />
      <circle cx="48" cy="48" r="19" className="stroke-ink/40" />
      <path d="M48 22v52M22 48h52" className="stroke-ink/30" />
      <polygon points="48,28 58,48 48,68 38,48" fill="rgba(20,20,19,0.1)" />
      <circle cx="48" cy="48" r="4" fill="#8B2621" stroke="#8B2621" />
    </svg>
  );
}

export function CharacterDossier({ primary, secondary, caseNumber }: CharacterDossierProps) {
  const { character, matchPercentage } = primary;

  return (
    <section className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <span className="eyebrow">تطابق اصلی پرونده</span>
        <span className="stamp text-xs sm:text-sm">پرونده {caseNumber}</span>
      </div>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <EngravedCrest />
          <div className="space-y-2">
            <h1 className="font-display text-4xl text-ink sm:text-6xl">{character.name_fa}</h1>
            <p className="font-mono text-xs font-bold tracking-[0.2em] text-ink-muted">
              {character.name_en.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start sm:items-center">
          <p className="font-display text-outline text-[5.5rem] leading-[0.9] sm:text-[7rem]">
            {toFa(matchPercentage)}
            <span className="text-[0.45em]">٪</span>
          </p>
          <p className="text-xs font-black tracking-wide text-wax">میزان تطابق</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <span className="border-[1.5px] border-ink bg-ink px-3.5 py-1.5 font-mono text-xs font-bold tracking-wider text-paper">
          MBTI · {character.mbti}
        </span>
        <span className="border-[1.5px] border-ink bg-paper px-3.5 py-1.5 font-mono text-xs font-bold tracking-wider text-ink">
          ENNEAGRAM · {character.enneagram}
        </span>
      </div>

      <p className="border-r-[3px] border-wax pr-4 text-base font-medium leading-10 text-ink sm:text-lg">
        {character.archetype_summary_fa}
      </p>

      <div className="relative border-[1.5px] border-ink bg-paper p-5">
        <span className="absolute -top-3 right-4 bg-paper-card px-2 text-[11px] font-black text-wax">
          رگه ثانویه
        </span>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-lg font-black text-ink">
              {secondary.character.name_fa}{' '}
              <span className="font-mono text-[11px] font-bold tracking-widest text-ink-muted">
                {secondary.character.name_en.toUpperCase()}
              </span>
            </p>
            <p className="text-xs font-medium leading-7 text-ink-muted">
              {secondary.character.archetype_summary_fa}
            </p>
          </div>
          <span className="font-display shrink-0 text-3xl text-ink">
            {toFa(secondary.matchPercentage)}٪
          </span>
        </div>
      </div>
    </section>
  );
}
