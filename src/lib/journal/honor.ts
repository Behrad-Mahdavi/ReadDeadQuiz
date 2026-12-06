export type HonorLevelFa = 'سایه' | 'گذار' | 'بیداری' | 'رستگاری';

export interface HonorLogInput {
  log_date: string; // YYYY-MM-DD
  completed: boolean;
  journal_note?: string | null;
}

export interface HonorMilestone {
  day: 3 | 7 | 14 | 21;
  titleFa: string;
  unlocked: boolean;
}

export interface HonorMetrics {
  honorScore: number; // -100..+100
  currentStreakDays: number;
  completedDaysCount: number;
  level: HonorLevelFa;
  milestones: HonorMilestone[];
}

function getTodayIsoDate(referenceDate = new Date()): string {
  return referenceDate.toISOString().slice(0, 10);
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function resolveHonorLevel(score: number): HonorLevelFa {
  if (score >= 75) return 'رستگاری';
  if (score >= 40) return 'بیداری';
  if (score >= 15) return 'گذار';
  return 'سایه';
}

export function computeHonorMetrics(
  logs: readonly HonorLogInput[],
  referenceDate = new Date()
): HonorMetrics {
  let rawScore = 0;
  const completedDates = new Set<string>();

  for (const log of logs) {
    if (log.completed) {
      rawScore += 5;
      if (log.journal_note && log.journal_note.trim().length > 0) {
        rawScore += 3;
      }
      completedDates.add(log.log_date);
    }
  }

  const honorScore = Math.max(-100, Math.min(100, rawScore));

  // Compute current consecutive streak ending today or yesterday
  const today = getTodayIsoDate(referenceDate);
  const yesterday = shiftIsoDate(today, -1);

  let currentStreakDays = 0;
  let cursor = completedDates.has(today)
    ? today
    : completedDates.has(yesterday)
      ? yesterday
      : null;

  while (cursor && completedDates.has(cursor)) {
    currentStreakDays++;
    cursor = shiftIsoDate(cursor, -1);
  }

  const completedDaysCount = completedDates.size;

  const milestones: HonorMilestone[] = [
    { day: 3, titleFa: 'طراحی جلد نخست', unlocked: completedDaysCount >= 3 },
    { day: 7, titleFa: 'نشان هفته اول بیداری', unlocked: completedDaysCount >= 7 },
    { day: 14, titleFa: 'صفحه ثبات میانه راه', unlocked: completedDaysCount >= 14 },
    { day: 21, titleFa: 'مهر طلایی رستگاری', unlocked: completedDaysCount >= 21 },
  ];

  return {
    honorScore,
    currentStreakDays,
    completedDaysCount,
    level: resolveHonorLevel(honorScore),
    milestones,
  };
}
