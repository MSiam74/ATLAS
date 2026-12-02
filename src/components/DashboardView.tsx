import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  FlaskConical,
  CheckCircle2,
  Compass,
  Clock,
  Award,
  SlidersHorizontal,
  BookOpen,
} from 'lucide-react';
import {
  calculateLevelProgress,
  checkResearchSchedule,
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  POINT_VALUES,
  type DailyLesson,
  type UserProfile,
  type BookWisdomItem,
  type ResearchPaperItem,
  type OneLineBrief,
  type PointEvent,
  type CefrLevel,
} from '../lib/atlasEngine';

interface DashboardViewProps {
  profile: UserProfile;
  lessons: DailyLesson[];
  todayBook: BookWisdomItem;
  currentWeekPapers: ResearchPaperItem[];
  oneLineBriefs: OneLineBrief[];
  pointsLedger: PointEvent[];
  onNavigate: (view: string) => void;
  onOpenPlacementTest: () => void;
  onTriggerTeachLesson: () => void;
}

export function DashboardView({
  profile,
  lessons,
  todayBook,
  currentWeekPapers,
  oneLineBriefs,
  pointsLedger,
  onNavigate,
  onOpenPlacementTest,
  onTriggerTeachLesson,
}: DashboardViewProps) {
  const todayKey = getStudyCycleDateKey();
  const refreshInfo = getNext4AmRefreshInfo();

  const sortedLessons = [...lessons].sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  // Filter lessons by unique dates for the calendar strip
  const uniqueDates = Array.from(new Set(sortedLessons.map((l) => l.dateKey))).sort((a, b) =>
    a.localeCompare(b)
  );
  const calendarDates = uniqueDates.slice(-7);

  const [selectedDate, setSelectedDate] = useState<string>(
    sortedLessons[0]?.dateKey || todayKey
  );
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<CefrLevel | 'ALL'>('ALL');
  const [historyInspectTab, setHistoryInspectTab] = useState<'vocab' | 'grammar' | 'exercises'>('vocab');

  const progress = calculateLevelProgress(
    profile.cefrLevel,
    profile.xpPoints,
    sortedLessons.length
  );

  const researchSchedule = checkResearchSchedule(
    profile.researchDayOfWeek,
    profile.researchHour,
    new Date(),
    profile.unlockResearchEarly
  );

  // Match lesson for selectedDate (and optional CEFR level filter)
  const lessonsForSelectedDate = sortedLessons.filter((l) => l.dateKey === selectedDate);
  const selectedLesson =
    (selectedLevelFilter !== 'ALL'
      ? lessonsForSelectedDate.find((l) => l.cefrLevel === selectedLevelFilter)
      : lessonsForSelectedDate.find((l) => l.cefrLevel === profile.cefrLevel) ||
        lessonsForSelectedDate[0]) || sortedLessons[0];

  const correctCount = selectedLesson?.scoreCorrect ?? 0;
  const totalCount = selectedLesson?.scoreTotal || 10;
  const accuracyPercent =
    selectedLesson?.scoreCorrect !== null && selectedLesson?.scoreCorrect !== undefined
      ? Math.round((correctCount / totalCount) * 100)
      : 0;

  // Today's points & completed task types
  const todayPointEvents = pointsLedger.filter((e) => e.dateKey === todayKey);
  const todayPointsEarned = todayPointEvents.reduce((acc, e) => acc + e.points, 0);
  const todayCompletedTaskTypes = new Set(todayPointEvents.map((e) => e.taskType));

  // Daily generation status across CEFR levels for current 4:00 AM cycle
  const levels: CefrLevel[] = ['B1', 'B2', 'C1', 'C2'];
  const generatedCycles = profile.generatedCycles || {};
  const isCurrentLevelGeneratedToday = Boolean(
    generatedCycles[`${todayKey}_${profile.cefrLevel}`]
  );

  // SVG Circle Progress Math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, progress.percent)) / 100) * circumference;

  const dailyTasksChecklist = [
    {
      label: 'Read Today’s 5 Vocabulary Cards',
      pts: `+${POINT_VALUES.READ_VOCAB} pts`,
      done: todayCompletedTaskTypes.has('READ_VOCAB'),
      targetView: 'academy',
    },
    {
      label: 'Read Today’s 5 Grammar Rules',
      pts: `+${POINT_VALUES.READ_GRAMMAR} pts`,
      done: todayCompletedTaskTypes.has('READ_GRAMMAR'),
      targetView: 'academy',
    },
    {
      label: 'Complete 10 Daily Exercises',
      pts: `+${POINT_VALUES.COMPLETE_EXERCISES}–100 pts`,
      done: todayCompletedTaskTypes.has('COMPLETE_EXERCISES'),
      targetView: 'academy',
    },
    {
      label: 'Read Vocabulary-Rewritten News Digest',
      pts: `+${POINT_VALUES.READ_NEWS} pts`,
      done: todayCompletedTaskTypes.has('READ_NEWS'),
      targetView: 'news',
    },
    {
      label: 'Read Daily Book Knowledge & Quote',
      pts: `+${POINT_VALUES.READ_BOOK} pts`,
      done: todayCompletedTaskTypes.has('READ_BOOK'),
      targetView: 'books',
    },
    {
      label: 'Read Weekly Research Paper (2/Week)',
      pts: `+${POINT_VALUES.READ_RESEARCH} pts`,
      done: todayCompletedTaskTypes.has('READ_RESEARCH'),
      targetView: 'research',
    },
  ];

  const featuredPaper = currentWeekPapers[0];

  return (
    <div className="space-y-8" data-testid="dashboard-view">
      {/* Row 0: Necessary Daily Telemetry Strip (Points, 4:00 AM Refresh Cycle, Daily Level Generation Status, Interests Link) */}
      <section
        aria-label="Daily Study Cycle and Point System Telemetry"
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Total ATLAS Points</span>
            <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p
            className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white"
            data-testid="dashboard-total-points"
          >
            {profile.xpPoints} pts
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono-tabular">
            +{todayPointsEarned} pts earned today ({todayPointEvents.length} tasks)
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Daily 4:00 AM Refresh Cycle</span>
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {refreshInfo.hoursRemaining}h {refreshInfo.minutesRemaining}m
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
            Cycle {todayKey} · Resets 04:00 AM
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Once/Day CEFR Generation</span>
            <span className="font-mono-tabular">1/day per level</span>
          </div>
          <div className="flex items-center gap-1.5 pt-0.5">
            {levels.map((lvl) => {
              const generated = Boolean(generatedCycles[`${todayKey}_${lvl}`]);
              return (
                <span
                  key={lvl}
                  className={`px-2 py-1 rounded-md text-xs font-mono-tabular font-semibold ${
                    generated
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400'
                  }`}
                  title={
                    generated
                      ? `${lvl} generated for ${todayKey}`
                      : `${lvl} available to generate today`
                  }
                >
                  {lvl} {generated ? '✓' : '·'}
                </span>
              );
            })}
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {isCurrentLevelGeneratedToday
              ? `${profile.cefrLevel} synced today · Refreshes 4:00 AM`
              : `Press "Teach Me Today's Lesson" for ${profile.cefrLevel}`}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Custom Generation Domains</span>
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2 my-1">
            Academy ({profile.domainInterests?.academy?.length || 3}) · News (
            {profile.domainInterests?.news?.length || 3}) · Research (
            {profile.domainInterests?.research?.length || 3}) · Books (
            {profile.domainInterests?.books?.length || 3})
          </p>
          <button
            type="button"
            onClick={() => onNavigate('interests')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline text-left flex items-center gap-1 cursor-pointer"
          >
            Configure Interests Tab
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* Row 1: Progress Circle Chart + Point System Daily Task Checklist & Book/Research Summary */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Progress Circle Chart Card (5 cols) */}
        <section
          aria-label="CEFR Level Progression"
          className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Upper-Level Trajectory</span>
            <span className="font-mono-tabular">{progress.ieltsBandEstimate}</span>
          </div>

          <div className="my-5 flex items-center gap-6">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 136 136">
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  className="stroke-emerald-500 transition-all duration-500"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
                  {progress.percent}%
                </span>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  To {progress.nextLevel}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {progress.bridgeLabel}
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {progress.currentLevel} → {progress.nextLevel}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                <span className="font-mono-tabular font-semibold">
                  {progress.xpCurrent} / {progress.xpTarget} pts
                </span>{' '}
                earned · {profile.streakDays}-day active study streak.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenPlacementTest}
              className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Recalibrate Level
            </button>
            <button
              type="button"
              onClick={onTriggerTeachLesson}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 cursor-pointer"
            >
              Teach Me Today&apos;s Lesson
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Point System Task Checklist + Daily Ephemeral Book & Weekly 2-Paper Research Summary (7 cols) */}
        <section
          aria-label="Daily Point System Checklist & Knowledge Summary"
          className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Point System · Daily Task Completion Rewards</span>
              <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                +{todayPointsEarned} pts today
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {dailyTasksChecklist.map((task) => (
                <button
                  key={task.label}
                  type="button"
                  onClick={() => onNavigate(task.targetView)}
                  className={`px-3 py-2 rounded-lg border text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    task.done
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        task.done ? 'text-emerald-500' : 'text-zinc-400'
                      }`}
                    />
                    <span className="truncate font-medium">{task.label}</span>
                  </span>
                  <span className="font-mono-tabular font-semibold shrink-0">
                    {task.done ? 'Done' : task.pts}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Ephemeral Daily Book Knowledge + Weekly 2 Research Papers Summary */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Today&apos;s Book Insight
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('books')}
                  className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  Open (+20 pts) →
                </button>
              </div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {todayBook.bookTitle} — {todayBook.bookAuthor}
              </p>
              <p className="text-zinc-500 dark:text-zinc-400 line-clamp-2 italic">
                &ldquo;{todayBook.quote}&rdquo;
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Weekly Research ({currentWeekPapers.length}/2 Papers)
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('research')}
                  className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  Open (+40 pts) →
                </button>
              </div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {featuredPaper ? featuredPaper.title : 'Weekly AI & Quantitative Research'}
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                Slot: {researchSchedule.scheduleDescription} · Previous weeks archived
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Interactive Study Calendar & Previous Generated Vocabulary, Grammar & Exercise Results Explorer */}
      <section
        aria-label="Interactive Study Calendar and Past Generated Lesson Archive"
        data-testid="dashboard-calendar-archive"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Interactive Study Calendar &amp; Past Generated Curriculum Explorer</span>
              <span aria-hidden="true">·</span>
              <span>Memory-efficient permanent archive of past vocabulary, grammar &amp; exercise results</span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">
              Previous Generated Vocabulary, Grammar &amp; Exercise Results ({selectedLesson?.dateKey || selectedDate})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="archive-level-filter" className="text-xs font-medium text-zinc-500">
              Level:
            </label>
            <select
              id="archive-level-filter"
              value={selectedLevelFilter}
              onChange={(e) => setSelectedLevelFilter(e.target.value as CefrLevel | 'ALL')}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <option value="ALL">All Levels ({sortedLessons.length} saved)</option>
              <option value="B1">CEFR B1</option>
              <option value="B2">CEFR B2 (B2+C2)</option>
              <option value="C1">CEFR C1</option>
              <option value="C2">CEFR C2</option>
            </select>

            <label htmlFor="calendar-date-picker" className="text-xs font-medium text-zinc-500">
              Jump to Date:
            </label>
            <input
              id="calendar-date-picker"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-mono-tabular text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {/* 7-Day Interactive Calendar Strip with Exercise Score Bars */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {calendarDates.map((dKey) => {
            const dayLesson = sortedLessons.find((l) => l.dateKey === dKey);
            const dayScore = dayLesson?.scoreCorrect ?? 0;
            const dayTotal = dayLesson?.scoreTotal || 10;
            const dayPct = Math.round((dayScore / dayTotal) * 100);
            const isSelected = dKey === selectedDate;
            const parts = dKey.split('-');
            const dayNumber = parts[2] || dKey;
            const monthLabel = parts[1] === '12' ? 'Dec' : 'Nov';

            return (
              <button
                key={dKey}
                type="button"
                onClick={() => setSelectedDate(dKey)}
                aria-label={`Select study date ${dKey}`}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-zinc-400 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] opacity-75">
                    {monthLabel} · {dayLesson?.cefrLevel || 'B2'}
                  </span>
                  <span className="text-sm font-bold font-mono-tabular">{dayNumber}</span>
                </div>

                {/* Mini Exercise Bar inside each calendar cell */}
                <div className="mt-3 space-y-1 w-full">
                  <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${dayPct}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-mono-tabular opacity-80">
                    {dayScore}/{dayTotal} right ({dayPct}%)
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Date Detail Panel: Exercise Bar + Full Past Vocab / Grammar / Exercise Inspector */}
        {selectedLesson ? (
          <div className="space-y-5 pt-2">
            {/* Horizontal Exercise Completion Bar */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {selectedLesson.dateKey} · CEFR {selectedLesson.cefrLevel} — {selectedLesson.title}
                </span>
                <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                  Exercise Score: {correctCount} / {totalCount} Right ({accuracyPercent}%) ·{' '}
                  {totalCount - correctCount} Incorrect
                </span>
              </div>

              <div
                className="w-full h-3.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex"
                role="progressbar"
                aria-valuenow={accuracyPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${accuracyPercent}%` }}
                  title={`${correctCount} Correct`}
                />
                <div
                  className="bg-red-500/75 h-full transition-all duration-300"
                  style={{ width: `${100 - accuracyPercent}%` }}
                  title={`${totalCount - correctCount} Incorrect`}
                />
              </div>
            </div>

            {/* Sub-Tabs to Inspect Full Past Vocabulary, Full Past Grammar Rules, or Past Exercise Questions & Results */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setHistoryInspectTab('vocab')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    historyInspectTab === 'vocab'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Past Vocabulary ({selectedLesson.vocab.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryInspectTab('grammar')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    historyInspectTab === 'grammar'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Past Grammar Rules ({selectedLesson.grammar.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryInspectTab('exercises')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    historyInspectTab === 'exercises'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Exercise Breakdown ({correctCount}/{totalCount})
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Open Full Interactive Lesson in English Academy
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* History Sub-Tab 1: Past Vocabulary Cards */}
            {historyInspectTab === 'vocab' && (
              <div className="grid md:grid-cols-2 gap-4">
                {selectedLesson.vocab.map((v, i) => (
                  <div
                    key={`${v.word}-${i}`}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {i + 1}. {v.word} ({v.partOfSpeech})
                        </h3>
                        {profile.bengaliHints && (
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                            {v.bengaliMeaning}
                          </p>
                        )}
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {v.cefrTag}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      <strong>Definition:</strong> {v.definition}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      <strong>Collocations:</strong> {v.collocations.join(' · ')}
                    </p>
                    {v.examples[0] && (
                      <p className="text-xs italic text-zinc-700 dark:text-zinc-300">
                        &ldquo;{v.examples[0]}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* History Sub-Tab 2: Past Grammar Rules */}
            {historyInspectTab === 'grammar' && (
              <div className="grid md:grid-cols-2 gap-4">
                {selectedLesson.grammar.map((g, i) => (
                  <div
                    key={`${g.ruleTitle}-${i}`}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        Rule {i + 1}: {g.ruleTitle}
                      </h3>
                      <span className="font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {g.levelTag}
                      </span>
                    </div>
                    <p className="text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 rounded-md">
                      {g.structureFormula}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {g.explanation}
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400">
                      <strong>Avoid:</strong> {g.commonMistake.incorrect} →{' '}
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {g.commonMistake.correct}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* History Sub-Tab 3: Past Exercise Questions & Results */}
            {historyInspectTab === 'exercises' && (
              <div className="space-y-2.5">
                {selectedLesson.exercises.map((ex, idx) => {
                  const userPicked = selectedLesson.userAnswers?.[idx];
                  const wasAnswered = userPicked !== undefined;
                  const isCorrect = wasAnswered
                    ? userPicked === ex.correctIndex
                    : idx < correctCount;

                  return (
                    <div
                      key={ex.id}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-tabular font-bold ${
                              isCorrect
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isCorrect ? '✓ Correct' : '✗ Missed'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-zinc-500">
                            Q{idx + 1} ({ex.category} · {ex.targetRef})
                          </span>
                        </div>
                        <p className="font-medium text-zinc-900 dark:text-zinc-100">
                          {ex.question}
                        </p>
                        <p className="text-zinc-500 dark:text-zinc-400">
                          <strong>Answer:</strong> {ex.options[ex.correctIndex]} — {ex.explanation}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No study record found for {selectedDate}.</p>
        )}
      </section>

      {/* Row 3: One-Line Bangladesh & Outside-Topic Knowledge Briefs */}
      <section
        aria-label="Outside-Topic and Bangladesh One-Line Knowledge Briefs"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Zero-Fluff One-Line Knowledge Stream · Ephemeral Daily Feed (Refreshes 4:00 AM)
            </p>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Bangladesh &amp; Global Outside-Topic Briefs
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Open Vocabulary-Rewritten News
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
          {oneLineBriefs.map((brief) => (
            <li
              key={brief.id}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  [{brief.regionOrCategory}]
                </span>
                <span className="text-zinc-800 dark:text-zinc-200">{brief.headline}</span>
              </div>
              <span className="text-xs font-mono-tabular text-zinc-400 shrink-0">
                {brief.timestamp}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
