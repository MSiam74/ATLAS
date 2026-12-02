import React, { useState } from 'react';
import {
  FileText,
  ExternalLink,
  Clock,
  CheckCircle2,
  Bookmark,
  RefreshCw,
  Lock,
  Unlock,
  Archive,
} from 'lucide-react';
import {
  checkResearchSchedule,
  type ResearchPaperItem,
  type UserProfile,
  type SavedItem,
} from '../lib/atlasEngine';

interface ResearchViewProps {
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
  profile: UserProfile;
  showBengali: boolean;
  isFetchingArxiv: boolean;
  onRotateWeeklyResearch: (queryTopic?: string) => void;
  onToggleRead: (paperId: string) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  onNavigateInterests: () => void;
  savedTitles: Set<string>;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export function ResearchView({
  currentWeekPapers,
  previousResearchPapers,
  profile,
  showBengali,
  isFetchingArxiv,
  onRotateWeeklyResearch,
  onToggleRead,
  onUpdateProfile,
  onSaveItem,
  onNavigateInterests,
  savedTitles,
}: ResearchViewProps) {
  const [activeTab, setActiveTab] = useState<'current' | 'previous'>('current');

  const scheduleInfo = checkResearchSchedule(
    profile.researchDayOfWeek,
    profile.researchHour,
    new Date(),
    profile.unlockResearchEarly
  );

  const displayedPapers =
    activeTab === 'current' ? currentWeekPapers.slice(0, 2) : previousResearchPapers;

  return (
    <div className="space-y-8" data-testid="research-view">
      {/* Header & Weekly Quota Info */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Time-Managed Deep Reading</span>
            <span aria-hidden="true">·</span>
            <span>Strictly 2 Research Papers Per Week</span>
            <span aria-hidden="true">·</span>
            <span>+40 Points Per Paper Read</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Weekly Research Hub &amp; Previous Research Archive
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateInterests}
            className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Edit Research Interests
          </button>
          <button
            type="button"
            disabled={isFetchingArxiv}
            onClick={() => onRotateWeeklyResearch()}
            className="px-3.5 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingArxiv ? 'animate-spin' : ''}`} />
            {isFetchingArxiv
              ? 'Archiving & Fetching 2 New Papers...'
              : 'Rotate New Week (Archive Current 2 → Previous)'}
          </button>
        </div>
      </div>

      {/* Time-Management Configuration Bar */}
      <section
        aria-label="Weekly Research Time Management"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Clock className="w-4 h-4" />
            <span>{scheduleInfo.nextWindowLabel}</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            ATLAS provides strictly <strong>2 high-impact research papers for the week</strong>. When the week completes, both papers are automatically archived into the <strong>Previous Research</strong> tab.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="research-day-select" className="text-zinc-500">
              Day:
            </label>
            <select
              id="research-day-select"
              value={profile.researchDayOfWeek}
              onChange={(e) =>
                onUpdateProfile({ researchDayOfWeek: Number(e.target.value) })
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="research-hour-select" className="text-zinc-500">
              Time:
            </label>
            <select
              id="research-hour-select"
              value={profile.researchHour}
              onChange={(e) =>
                onUpdateProfile({ researchHour: Number(e.target.value) })
              }
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular font-medium"
            >
              {[6, 7, 8, 9, 10, 12, 18, 20, 21].map((h) => (
                <option key={h} value={h}>
                  {h <= 12 ? `${h}:00 ${h === 12 ? 'PM' : 'AM'}` : `${h - 12}:00 PM`}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateProfile({ unlockResearchEarly: !profile.unlockResearchEarly })
            }
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            {profile.unlockResearchEarly ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                Enforce Strict Schedule Lock
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                Unlock Papers Now
              </>
            )}
          </button>
        </div>
      </section>

      {/* Tab Switcher: This Week's Research (2) vs Previous Research Tab */}
      <div
        role="tablist"
        aria-label="Research Archive Tabs"
        className="grid grid-cols-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 p-1 max-w-md"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'current'}
          onClick={() => setActiveTab('current')}
          className={`py-2 px-4 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'current'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          This Week&apos;s 2 Research Papers ({currentWeekPapers.slice(0, 2).length}/2)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'previous'}
          onClick={() => setActiveTab('previous')}
          className={`py-2 px-4 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'previous'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          Previous Research ({previousResearchPapers.length})
        </button>
      </div>

      {/* If Strict Lock is enabled on Current Week Tab */}
      {activeTab === 'current' && !scheduleInfo.isUnlocked ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-10 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-amber-500" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              This Week&apos;s 2 Papers Are Scheduled for {scheduleInfo.scheduleDescription}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Time-managed focus is active so you can prioritize your daily 5 Vocabulary + 5 Grammar + 10 Exercises first. You can still browse the Previous Research tab anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile({ unlockResearchEarly: true })}
            className="px-4 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
          >
            Unlock This Week&apos;s 2 Papers Now
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {displayedPapers.map((paper, idx) => {
            const isSaved = savedTitles.has(paper.title);
            return (
              <article
                key={paper.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-5"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                        {activeTab === 'current'
                          ? `WEEKLY PAPER #${idx + 1} OF 2 (${paper.weekKey})`
                          : `PREVIOUS RESEARCH ARCHIVE (${paper.weekKey})`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{paper.topic}</span>
                      {paper.isWildcard && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400 font-semibold">
                            Frontier Sandbox &amp; Rogue-Agent Discovery
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                      {paper.title}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Authors: {paper.authors}
                    </p>
                  </div>

                  {/* Direct PDF Link, Abstract Link, Mark Read (+40 pts), and Save */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={paper.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Open Direct PDF
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <a
                      href={paper.abstractUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      arXiv Abstract
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onToggleRead(paper.id)}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        paper.isRead
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {paper.isRead ? 'Completed (+40 pts)' : 'Complete Paper (+40 pts)'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveItem({
                          type: 'PAPER',
                          title: paper.title,
                          subtitle: `${paper.topic} · ${paper.weekKey}`,
                          tag: 'Research PDF',
                          content: `${paper.pdfUrl} — ${paper.executiveSummary}`,
                        })
                      }
                      aria-label={`Bookmark paper ${paper.title}`}
                      className={`p-2 rounded-lg border transition cursor-pointer ${
                        isSaved
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Executive Synthesis
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {paper.executiveSummary}
                  </p>
                </div>

                {/* Key Findings & C2 Academic Lexicon */}
                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid md:grid-cols-12 gap-6">
                  <div className="md:col-span-7 space-y-2">
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Key Empirical Findings
                    </h4>
                    <ul className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300 list-disc list-inside leading-relaxed">
                      {paper.keyFindings.map((kf, i) => (
                        <li key={i}>{kf}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="md:col-span-5 space-y-2">
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      C2 Academic Lexicon in Paper
                    </h4>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                      {paper.academicVocab.map((av) => (
                        <li key={av.word} className="py-1.5">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            {av.word}:
                          </span>{' '}
                          {showBengali && (
                            <span className="text-amber-700 dark:text-amber-400 mr-1">
                              ({av.bengali})
                            </span>
                          )}
                          <span className="text-zinc-600 dark:text-zinc-400">{av.meaning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
