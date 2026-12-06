'use client';

import { Archive, Check, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { HabitLogDTO, UserHabitDTO } from '@/lib/journal/types';
import type { TraitKey } from '@/lib/psychometricEngine';
import { RADAR_TRAIT_ORDER, TRAIT_LABELS_FA } from '@/lib/radarGeometry';
import { cn } from '@/lib/utils';

interface DailyHabitListProps {
  habits: UserHabitDTO[];
  logs: HabitLogDTO[];
  todayDate: string;
  claimedSessionId: string | null;
  onRefresh: () => Promise<void>;
}

export function DailyHabitList({
  habits,
  logs,
  todayDate,
  claimedSessionId,
  onRefresh,
}: DailyHabitListProps) {
  const [expandedHabitId, setExpandedHabitId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTrait, setNewTrait] = useState<TraitKey>('C');
  const [formError, setFormError] = useState<string | null>(null);

  const todayLogsMap = new Map(
    logs.filter((l) => l.log_date === todayDate).map((l) => [l.habit_id, l])
  );

  const handleToggle = async (habit: UserHabitDTO) => {
    if (busyId) return;
    setBusyId(habit.id);
    setFormError(null);

    const existing = todayLogsMap.get(habit.id);
    const nextCompleted = !(existing?.completed ?? false);
    const note = noteDrafts[habit.id] ?? existing?.journal_note ?? '';

    try {
      const res = await fetch('/api/journal/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habitId: habit.id,
          logDate: todayDate,
          completed: nextCompleted,
          journalNote: note || undefined,
        }),
      });
      if (!res.ok) throw new Error('خطا در ثبت عادت');
      await onRefresh();
    } catch {
      setFormError('ثبت وضعیت عادت انجام نشد. دوباره تلاش کن.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (habit: UserHabitDTO) => {
    if (busyId) return;
    setBusyId(habit.id);
    setFormError(null);

    const existing = todayLogsMap.get(habit.id);
    const note = noteDrafts[habit.id] ?? existing?.journal_note ?? '';

    try {
      const res = await fetch('/api/journal/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habitId: habit.id,
          logDate: todayDate,
          completed: existing?.completed ?? true,
          journalNote: note,
        }),
      });
      if (!res.ok) throw new Error('خطا در ذخیره یادداشت');
      setExpandedHabitId(null);
      await onRefresh();
    } catch {
      setFormError('ذخیره یادداشت انجام نشد.');
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (habitId: string) => {
    if (busyId) return;
    setBusyId(habitId);
    try {
      const res = await fetch(`/api/journal/habits/${habitId}`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('خطا در آرشیو عادت');
      await onRefresh();
    } catch {
      setFormError('آرشیو عادت انجام نشد.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateHabit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || busyId) return;
    setBusyId('create');
    setFormError(null);

    try {
      const res = await fetch('/api/journal/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleFa: newTitle.trim(),
          targetTrait: newTrait,
          sessionId: claimedSessionId,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'خطا در افزودن عادت');
      }
      setNewTitle('');
      setShowAddForm(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'افزودن عادت انجام نشد.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-ink">چک‌این ۶۰ ثانیه‌ای امروز</h2>
          <p className="text-xs text-ink-muted">ثبت عادت (+۵) و یادداشت کوتاه (+۳)</p>
        </div>

        {habits.length < 3 && (
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 border border-ink-border bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>عادت شخصی</span>
          </button>
        )}
      </div>

      {formError && (
        <p role="alert" className="border border-wax/40 bg-wax/10 px-3 py-2 text-xs text-wax">
          {formError}
        </p>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateHabit}
          className="space-y-3 border border-ink-border bg-paper p-4"
        >
          <input
            type="text"
            required
            minLength={2}
            maxLength={160}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="عنوان میکروعادت روزانه (مثلاً: ۱۰ دقیقه نوشتن آزاد)"
            className="w-full border border-ink-border bg-paper-card px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={newTrait}
              onChange={(e) => setNewTrait(e.target.value as TraitKey)}
              aria-label="بُعد هدف"
              className="border border-ink-border bg-paper-card px-3 py-1.5 text-xs text-ink focus:border-ink focus:outline-none"
            >
              {RADAR_TRAIT_ORDER.map((k) => (
                <option key={k} value={k}>
                  {TRAIT_LABELS_FA[k]}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={busyId === 'create'}
              className="border border-ink bg-ink px-4 py-1.5 text-xs font-semibold text-paper hover:bg-ink/90 disabled:opacity-60"
            >
              افزودن به دفترچه
            </button>
          </div>
        </form>
      )}

      {habits.length === 0 ? (
        <div className="border border-ink-border bg-paper p-6 text-center text-xs leading-6 text-ink-muted">
          هنوز عادتی در دفترچه‌ات فعال نیست. می‌توانی آزمون را تکمیل کنی تا عادت‌های شخصیتت
          اضافه شوند، یا یک عادت شخصی بسازی.
        </div>
      ) : (
        <div className="space-y-2.5">
          {habits.map((habit) => {
            const log = todayLogsMap.get(habit.id);
            const isCompleted = log?.completed ?? false;
            const isExpanded = expandedHabitId === habit.id;
            const noteValue = noteDrafts[habit.id] ?? log?.journal_note ?? '';

            return (
              <div
                key={habit.id}
                className={cn(
                  'border p-4 transition-colors',
                  isCompleted
                    ? 'border-ink bg-ink/[0.04]'
                    : 'border-ink-border bg-paper'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    disabled={busyId === habit.id}
                    onClick={() => handleToggle(habit)}
                    className="flex flex-1 items-start gap-3 text-right"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition-colors',
                        isCompleted
                          ? 'border-ink bg-ink text-paper'
                          : 'border-ink-border bg-paper-card'
                      )}
                    >
                      {isCompleted && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="space-y-1">
                      <p
                        className={cn(
                          'text-sm font-medium leading-6',
                          isCompleted ? 'text-ink line-through decoration-ink/40' : 'text-ink'
                        )}
                      >
                        {habit.title_fa}
                      </p>
                      <span className="inline-block text-[11px] text-ink-muted">
                        {TRAIT_LABELS_FA[habit.target_trait] ?? habit.target_trait}
                      </span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHabitId(isExpanded ? null : habit.id)
                      }
                      className="border border-ink-border bg-paper-card px-2.5 py-1 text-[11px] text-ink-muted hover:border-ink hover:text-ink"
                    >
                      یادداشت
                    </button>
                    <button
                      type="button"
                      disabled={busyId === habit.id}
                      onClick={() => handleArchive(habit.id)}
                      title="آرشیو عادت"
                      className="p-1 text-ink-muted hover:text-wax"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 flex gap-2 border-t border-ink-border/60 pt-3">
                    <input
                      type="text"
                      maxLength={280}
                      value={noteValue}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [habit.id]: e.target.value,
                        }))
                      }
                      placeholder="یک خط درباره تجربه امروزت بنویس..."
                      className="flex-1 border border-ink-border bg-paper-card px-3 py-1.5 text-xs text-ink focus:border-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === habit.id}
                      onClick={() => handleSaveNote(habit)}
                      className="border border-ink bg-ink px-3 py-1.5 text-xs font-medium text-paper hover:bg-ink/90"
                    >
                      ثبت
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
