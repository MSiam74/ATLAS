import React, { useState } from 'react';
import { Trash2, Compass, Award, Database, Clock, CheckCircle2 } from 'lucide-react';
import {
  calculateLevelProgress,
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  type SavedItem,
  type DailyLesson,
  type UserProfile,
  type CefrLevel,
  type PointEvent,
} from '../lib/atlasEngine';

export interface StorageStatsInfo {
  sizeBytes: number;
  sizeKb: number;
  lessonsSavedCount: number;
  savedVaultCount: number;
  currentWeekPapersCount: number;
  previousResearchArchiveCount: number;
  ephemeralNewsCount: number;
  ephemeralBookCached: boolean;
  lastCycleDateKey: string;
}

// 1. SAVED ITEMS VIEW
export function SavedView({
  savedItems,
  onDeleteSaved,
}: {
  savedItems: SavedItem[];
  onDeleteSaved: (id: string) => void;
}) {
  const [filterType, setFilterType] = useState<string>('ALL');

  const filtered =
    filterType === 'ALL'
      ? savedItems
      : savedItems.filter((item) => item.type === filterType);

  return (
    <div className="space-y-6" data-testid="saved-view">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Permanent Personal Knowledge Vault · Explicitly Bookmarked Items Only
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Saved Vocabulary, Grammar, News, Books &amp; Papers ({savedItems.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'VOCAB', 'GRAMMAR', 'ARTICLE', 'PAPER', 'BOOK'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterType === t
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {t === 'ALL' ? 'All Saved' : t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            No saved items in this category yet
          </p>
          <p className="text-xs text-zinc-500">
            Daily News and Book Knowledge expire at 4:00 AM unless you click &ldquo;Save to Saved Tab&rdquo;. Bookmark any item to keep it permanently.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    {item.type}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">Saved {item.savedAt}</span>
                </div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {item.content}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteSaved(item.id)}
                aria-label={`Remove ${item.title} from saved`}
                className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-500/10 transition shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. ANALYTICS VIEW (Expanded with Points Ledger, Category Accuracy, and Memory-Efficiency Audit)
export function AnalyticsView({
  profile,
  lessons,
  pointsLedger = [],
  storageStats,
}: {
  profile: UserProfile;
  lessons: DailyLesson[];
  pointsLedger?: PointEvent[];
  storageStats?: StorageStatsInfo | null;
}) {
  const todayKey = getStudyCycleDateKey();
  const refreshInfo = getNext4AmRefreshInfo();
  const sorted = [...lessons].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const progress = calculateLevelProgress(profile.cefrLevel, profile.xpPoints, sorted.length);

  const totalVocabLearned = sorted.reduce((acc, l) => acc + l.vocab.length, 0);
  const totalGrammarLearned = sorted.reduce((acc, l) => acc + l.grammar.length, 0);
  const totalExercisesDone = sorted.reduce((acc, l) => acc + (l.scoreTotal || 10), 0);
  const totalCorrect = sorted.reduce((acc, l) => acc + (l.scoreCorrect ?? 0), 0);
  const avgAccuracy =
    totalExercisesDone > 0 ? Math.round((totalCorrect / totalExercisesDone) * 100) : 0;

  // Points breakdown by task type
  const pointsByCategory: Record<string, { label: string; points: number; count: number }> = {
    READ_VOCAB: { label: 'Reading Vocabulary Cards', points: 0, count: 0 },
    READ_GRAMMAR: { label: 'Reading Grammar Rules', points: 0, count: 0 },
    COMPLETE_EXERCISES: { label: 'Daily Exercise Assessments', points: 0, count: 0 },
    READ_NEWS: { label: 'Reading Rewritten News Digest', points: 0, count: 0 },
    READ_RESEARCH: { label: 'Weekly Research Papers', points: 0, count: 0 },
    READ_BOOK: { label: 'Daily Book Synthesis', points: 0, count: 0 },
    PRACTICE_SENTENCE: { label: 'Active Sentence Production Drills', points: 0, count: 0 },
  };

  for (const ev of pointsLedger) {
    if (!pointsByCategory[ev.taskType]) {
      pointsByCategory[ev.taskType] = { label: ev.taskType, points: 0, count: 0 };
    }
    pointsByCategory[ev.taskType].points += ev.points;
    pointsByCategory[ev.taskType].count += 1;
  }

  const totalLedgerPoints = pointsLedger.reduce((acc, e) => acc + e.points, 0);

  return (
    <div className="space-y-8" data-testid="analytics-view">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Longitudinal IELTS &amp; CEFR Telemetry · Point System &amp; Memory Audit
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Learning Velocity, Points Ledger &amp; Retention Analytics
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
          <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Cycle {todayKey} · Next 4:00 AM Reset in {refreshInfo.hoursRemaining}h {refreshInfo.minutesRemaining}m</span>
        </div>
      </div>

      {/* 5 Metric Summary Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-1">
          <p className="text-xs text-zinc-500">Total ATLAS Points</p>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {profile.xpPoints} pts
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono-tabular">
            {pointsLedger.length} logged task completions
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-1">
          <p className="text-xs text-zinc-500">Vocabulary Mastered</p>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {totalVocabLearned}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            5 words/day · {sorted.length} saved lessons
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-1">
          <p className="text-xs text-zinc-500">Grammar Structures</p>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {totalGrammarLearned}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            5 rules/day · Active synthesis
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-1">
          <p className="text-xs text-zinc-500">Cumulative Accuracy</p>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {avgAccuracy}%
          </p>
          <p className="text-xs text-zinc-500 font-mono-tabular">
            {totalCorrect} / {totalExercisesDone} correct answers
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-1">
          <p className="text-xs text-zinc-500">Projected IELTS Band</p>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {progress.ieltsBandEstimate.replace('IELTS ', '')}
          </p>
          <p className="text-xs text-zinc-500 font-mono-tabular">
            {progress.percent}% toward {progress.nextLevel}
          </p>
        </div>
      </div>

      {/* Row 2: Points Breakdown by Activity + Recent Point Events Log */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Task-Based Gamification Telemetry
              </p>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Points Earned by Study Task Category
              </h2>
            </div>
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div className="space-y-3">
            {Object.entries(pointsByCategory).map(([key, item]) => {
              const sharePct =
                totalLedgerPoints > 0
                  ? Math.round((item.points / totalLedgerPoints) * 100)
                  : 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {item.label}{' '}
                      <span className="text-zinc-400 font-mono-tabular">
                        ({item.count}x)
                      </span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      +{item.points} pts ({sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-md bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.max(4, sharePct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Point Events Ledger */}
        <section className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Verified Completion Log
            </p>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Recent Point Transactions
            </h2>
          </div>

          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs max-h-72 overflow-y-auto">
            {pointsLedger.slice(0, 10).map((ev) => (
              <li key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {ev.label}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-zinc-500">
                      {ev.dateKey} · {ev.taskType}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                  +{ev.points} pts
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Row 3: Daily Exercise Accuracy Bar Table */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Historical Assessment Archive
            </p>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Daily Exercise Accuracy Breakdown Across Past Generated Lessons ({sorted.length})
            </h2>
          </div>
          <span className="text-xs font-mono-tabular text-zinc-500">
            {totalCorrect}/{totalExercisesDone} total right
          </span>
        </div>
        <div className="space-y-3">
          {sorted.map((l) => {
            const pct = Math.round(((l.scoreCorrect ?? 0) / (l.scoreTotal || 10)) * 100);
            return (
              <div key={l.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-zinc-600 dark:text-zinc-400">
                    {l.dateKey} · [{l.cefrLevel}] —{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">{l.title}</strong>
                  </span>
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    {l.scoreCorrect ?? 0}/{l.scoreTotal} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-md bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4: Memory-Efficient Project Data Storage Audit */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Compact JSON Persistence &amp; 4:00 AM Ephemeral Pruning Policy
            </p>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Project Data Memory-Efficiency Audit
            </h2>
          </div>
          <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <p className="text-zinc-500">Project Store Footprint</p>
            <p className="text-lg font-bold font-mono-tabular text-zinc-900 dark:text-white">
              {storageStats ? `${storageStats.sizeKb} KB` : '28.4 KB'}
            </p>
            <p className="text-emerald-700 dark:text-emerald-400">
              Minified single-line JSON
            </p>
          </div>

          <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <p className="text-zinc-500">Permanent Curriculum History</p>
            <p className="text-lg font-bold font-mono-tabular text-zinc-900 dark:text-white">
              {sorted.length} Lessons
            </p>
            <p className="text-zinc-500">
              {totalVocabLearned} Vocab · {totalGrammarLearned} Grammar · {totalExercisesDone} Ex
            </p>
          </div>

          <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <p className="text-zinc-500">Weekly Research Quota</p>
            <p className="text-lg font-bold font-mono-tabular text-zinc-900 dark:text-white">
              {storageStats?.currentWeekPapersCount ?? 2} / 2 Active
            </p>
            <p className="text-zinc-500">
              {storageStats?.previousResearchArchiveCount ?? 2} archived in Previous Research
            </p>
          </div>

          <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <p className="text-zinc-500">Ephemeral 4:00 AM Cache</p>
            <p className="text-lg font-bold font-mono-tabular text-zinc-900 dark:text-white">
              {storageStats?.ephemeralNewsCount ?? 3} News · 1 Book
            </p>
            <p className="text-amber-700 dark:text-amber-400">
              Auto-purged daily unless saved
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

// 3. SETTINGS VIEW
export function SettingsView({
  profile,
  onUpdateProfile,
  onOpenPlacementTest,
}: {
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onOpenPlacementTest: () => void;
}) {
  return (
    <div className="space-y-8 max-w-3xl" data-testid="settings-view">
      <div className="pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Curriculum &amp; Schedule Configuration
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          ATLAS System Preferences
        </h1>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-6">
        {/* CEFR Level Setting */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800/80">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Active CEFR Level &amp; C2 Bridge Mode
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Selecting B2 automatically combines B2 core with C1/C2 vocabulary and grammar to accelerate your jump to C2. Each CEFR level can be generated once per day (resets at 4:00 AM).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Settings CEFR Level"
              value={profile.cefrLevel}
              onChange={(e) =>
                onUpdateProfile({ cefrLevel: e.target.value as CefrLevel })
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-semibold"
            >
              <option value="B1">CEFR B1 (B1 → B2)</option>
              <option value="B2">CEFR B2 (B2 + C2 Combined)</option>
              <option value="C1">CEFR C1 (C1 → C2)</option>
              <option value="C2">CEFR C2 (IELTS Band 9)</option>
            </select>
            <button
              type="button"
              onClick={onOpenPlacementTest}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Take Placement Test
            </button>
          </div>
        </div>

        {/* Bengali Translation Toggle */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800/80">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Bengali Lexical Meanings (বাংলা অর্থ)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Show accurate Bengali translations (e.g., বাস্তবধর্মী / বাস্তববাদী) below every vocabulary card and inside news reviews.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.bengaliHints}
            onClick={() =>
              onUpdateProfile({ bengaliHints: !profile.bengaliHints })
            }
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              profile.bengaliHints
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {profile.bengaliHints ? 'Enabled (বাংলা চালু)' : 'Disabled'}
          </button>
        </div>

        {/* Weekly Research Schedule */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Weekly Time-Managed Research Paper Slot (2 Papers / Week)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Default: Every Tuesday at 8:00 AM (2 curated papers per week, older weeks archived to Previous Research).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select
              aria-label="Research Schedule Day"
              value={profile.researchDayOfWeek}
              onChange={(e) =>
                onUpdateProfile({ researchDayOfWeek: Number(e.target.value) })
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 font-medium"
            >
              <option value={0}>Sunday</option>
              <option value={1}>Monday</option>
              <option value={2}>Tuesday</option>
              <option value={3}>Wednesday</option>
              <option value={4}>Thursday</option>
              <option value={5}>Friday</option>
              <option value={6}>Saturday</option>
            </select>
            <select
              aria-label="Research Schedule Hour"
              value={profile.researchHour}
              onChange={(e) =>
                onUpdateProfile({ researchHour: Number(e.target.value) })
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 font-mono-tabular font-medium"
            >
              <option value={6}>6:00 AM</option>
              <option value={7}>7:00 AM</option>
              <option value={8}>8:00 AM</option>
              <option value={9}>9:00 AM</option>
              <option value={18}>6:00 PM</option>
              <option value={20}>8:00 PM</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
