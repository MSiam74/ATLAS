import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Calendar as CalendarIcon,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  buildMonthCalendarGrid,
  getStudyCycleDateKey,
  aggregateLessonsForDate,
  type DailyLesson,
  type UserProfile,
} from '../lib/atlasEngine';

interface CalendarViewProps {
  profile: UserProfile;
  lessons: DailyLesson[];
  onNavigate: (view: string) => void;
  onTriggerTeachLesson: () => void;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function CalendarView({
  profile,
  lessons,
  onNavigate,
  onTriggerTeachLesson,
}: CalendarViewProps) {
  const todayKey = getStudyCycleDateKey(new Date(), profile.dailyRefreshHour ?? 4);
  const journeyStartDate = profile.journeyStartDate || todayKey;

  const year = Number(todayKey.split('-')[0]) || 2026;
  const month = (Number(todayKey.split('-')[1]) || 12) - 1;
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [earlierCalendarExpanded, setEarlierCalendarExpanded] = useState<boolean>(false);

  // Only the exact days of this 1 month (1..daysInMonth)
  const cells = useMemo(
    () => buildMonthCalendarGrid(year, month, journeyStartDate, todayKey, lessons),
    [year, month, journeyStartDate, todayKey, lessons]
  );

  // Leading empty weekday offset so Day 1 aligns under its weekday column without adding extra day boxes
  const leadingEmptySlots = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    return (firstDay.getDay() + 6) % 7;
  }, [year, month]);

  const dayAgg = useMemo(
    () => aggregateLessonsForDate(lessons, selectedDateKey, profile.cefrLevel),
    [lessons, selectedDateKey, profile.cefrLevel]
  );
  const activeLesson = dayAgg.latestLesson;

  const correctCount = dayAgg.totalScoreCorrect ?? 0;
  const totalCount = dayAgg.totalScoreQuestions || 10;
  const hasScore = dayAgg.totalScoreCorrect !== null;
  const accuracyPct = dayAgg.accuracyPercent;

  return (
    <div className="w-full space-y-5" data-testid="calendar-view">
      {/* Concise 1-Month Header */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <CalendarIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {MONTH_NAMES[month]} {year}
          </h1>
          <span className="text-xs font-mono-tabular text-zinc-500">
            ({cells.length}d)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSelectedDateKey(todayKey)}
          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
        >
          Today
        </button>
      </div>

      {/* Strictly 1 Month Calendar Grid (Only 1..daysInMonth) */}
      <section
        aria-label="Monthly Study Calendar"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3"
      >
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-zinc-500 dark:text-zinc-400 pb-1">
          {WEEKDAY_HEADERS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2" data-testid="single-month-days-grid">
          {Array.from({ length: leadingEmptySlots }).map((_, idx) => (
            <div key={`spacer-${idx}`} aria-hidden="true" className="h-16" />
          ))}

          {cells.map((cell) => {
            const isSelectable = cell.isAfterOrOnJourneyStart && !cell.isFuture;
            const isSelected = cell.dateKey === selectedDateKey;
            const hasGenerated = cell.lessonsForDay.length > 0;
            const cellPct =
              cell.bestScoreCorrect !== null
                ? Math.round((cell.bestScoreCorrect / cell.bestScoreTotal) * 100)
                : 0;

            if (!cell.isAfterOrOnJourneyStart) {
              return (
                <div
                  key={cell.dateKey}
                  aria-disabled="true"
                  className="h-16 rounded-xl border border-dashed border-zinc-200/40 dark:border-zinc-800/40 p-2.5 flex flex-col justify-between opacity-25 select-none"
                >
                  <span className="text-xs font-mono-tabular text-zinc-400">
                    {cell.dayOfMonth}
                  </span>
                  <span className="text-[10px] text-zinc-400">—</span>
                </div>
              );
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={!isSelectable}
                onClick={() => setSelectedDateKey(cell.dateKey)}
                aria-label={`Calendar date ${cell.dateKey}`}
                className={`h-16 rounded-xl border p-2.5 text-left transition flex flex-col justify-between ${
                  isSelected
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : isSelectable
                    ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer'
                    : 'border-zinc-200/50 dark:border-zinc-800/50 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold font-mono-tabular">
                    {cell.dayOfMonth}
                  </span>
                  {hasGenerated ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : cell.isToday ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  ) : null}
                </div>

                {hasGenerated ? (
                  <div className="space-y-1 w-full">
                    <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${cellPct}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] font-mono-tabular opacity-60">
                    {cell.isToday ? 'Today' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Date Summary */}
      <section
        aria-label="Selected Date Details"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold font-mono-tabular text-zinc-900 dark:text-zinc-100">
              {selectedDateKey}
            </h2>
            {activeLesson && (
              <span className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400">
                · {activeLesson.cefrLevel} · {dayAgg.allVocab.length} Vocab Saved
              </span>
            )}
          </div>

          {activeLesson ? (
            <button
              type="button"
              onClick={() => onNavigate('academy')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Academy
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            selectedDateKey === todayKey && (
              <button
                type="button"
                onClick={onTriggerTeachLesson}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Teach Me
              </button>
            )
          )}
        </div>

        {activeLesson ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-zinc-500">
                  Exercises ({dayAgg.allExercises.length})
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {hasScore ? `${correctCount}/${totalCount}` : `0/${dayAgg.allExercises.length || 10}`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${accuracyPct}%` }}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <p
                  className="text-xs font-bold text-zinc-900 dark:text-zinc-100"
                  data-testid="calendar-day-vocab-count"
                >
                  Vocab ({dayAgg.allVocab.length})
                </p>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                  {dayAgg.allVocab.map((v, i) => (
                    <li key={`${v.word}-${i}`} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {i + 1}. {v.word}{' '}
                        {profile.bengaliHints && (
                          <span className="text-amber-700 dark:text-amber-400 ml-1">
                            ({v.bengaliMeaning})
                          </span>
                        )}
                      </span>
                      <span className="font-mono-tabular text-zinc-500">{v.cefrTag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <p
                  className="text-xs font-bold text-zinc-900 dark:text-zinc-100"
                  data-testid="calendar-day-grammar-count"
                >
                  Grammar ({dayAgg.allGrammar.length})
                </p>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                  {dayAgg.allGrammar.map((g, i) => (
                    <li key={`${g.ruleTitle}-${i}`} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        R{i + 1}. {g.ruleTitle}
                      </span>
                      <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 shrink-0">
                        {g.levelTag.replace(' Level', '')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Collapsed Earlier Generated Data option in Calendar when Sync replaced older data */}
            {dayAgg.previousLessons.length > 0 && (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                <button
                  type="button"
                  data-testid="calendar-toggle-earlier-btn"
                  aria-expanded={earlierCalendarExpanded}
                  onClick={() => setEarlierCalendarExpanded((prev) => !prev)}
                  className="flex items-center justify-between w-full px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Earlier Generated Data ({dayAgg.earlierVocab.length} Vocab · {dayAgg.earlierGrammar.length} Grammar)
                    </span>
                  </span>
                  {earlierCalendarExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {earlierCalendarExpanded && (
                  <div
                    data-testid="calendar-earlier-data-panel"
                    className="grid md:grid-cols-2 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 p-3.5 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-700 dark:text-zinc-300">
                        Earlier Vocab ({dayAgg.earlierVocab.length})
                      </p>
                      <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                        {dayAgg.earlierVocab.map((v, i) => (
                          <li key={`${v.word}-${i}`} className="py-1 flex items-center justify-between">
                            <span>
                              {i + 1}. {v.word}
                            </span>
                            <span className="font-mono-tabular text-zinc-500">{v.cefrTag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-700 dark:text-zinc-300">
                        Earlier Grammar ({dayAgg.earlierGrammar.length})
                      </p>
                      <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                        {dayAgg.earlierGrammar.map((g, i) => (
                          <li key={`${g.ruleTitle}-${i}`} className="py-1 truncate">
                            R{i + 1}. {g.ruleTitle}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
            0 lessons
          </p>
        )}
      </section>
    </div>
  );
}
