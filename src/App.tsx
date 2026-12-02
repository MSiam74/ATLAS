import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Newspaper,
  FlaskConical,
  BookOpen,
  SlidersHorizontal,
  Bookmark,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Award,
} from 'lucide-react';
import {
  DEFAULT_USER_PROFILE,
  HISTORICAL_LESSONS,
  INITIAL_NEWS_ARTICLES,
  INITIAL_ONE_LINE_BRIEFS,
  INITIAL_CURRENT_WEEK_PAPERS,
  INITIAL_PREVIOUS_PAPERS,
  INITIAL_DAILY_BOOK,
  INITIAL_SAVED_ITEMS,
  INITIAL_POINTS_LEDGER,
  TODAY_DATE_KEY,
  getSeedLessonForLevel,
} from './lib/seedData';
import {
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  type CefrLevel,
  type DailyLesson,
  type NewsArticle,
  type OneLineBrief,
  type ResearchPaperItem,
  type BookWisdomItem,
  type SavedItem,
  type UserProfile,
  type PointEvent,
  type PointTaskType,
  type DomainInterests,
} from './lib/atlasEngine';
import { DashboardView } from './components/DashboardView';
import { EnglishAcademyView } from './components/EnglishAcademyView';
import { NewsView } from './components/NewsView';
import { ResearchView } from './components/ResearchView';
import { BooksAndWisdomView } from './components/BooksAndWisdomView';
import { InterestsView } from './components/InterestsView';
import {
  SavedView,
  AnalyticsView,
  SettingsView,
  type StorageStatsInfo,
} from './components/SavedAndAnalyticsView';
import { PlacementTestModal } from './components/PlacementTestModal';

type NavSection =
  | 'dashboard'
  | 'academy'
  | 'news'
  | 'research'
  | 'books'
  | 'interests'
  | 'saved'
  | 'analytics'
  | 'settings';

const SIDEBAR_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'academy', label: 'English Academy', icon: GraduationCap },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'interests', label: 'Interests', icon: SlidersHorizontal },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [placementTestOpen, setPlacementTestOpen] = useState<boolean>(false);

  // Persisted Application State
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [lessons, setLessons] = useState<DailyLesson[]>(HISTORICAL_LESSONS);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>(INITIAL_NEWS_ARTICLES);
  const [oneLineBriefs, setOneLineBriefs] = useState<OneLineBrief[]>(INITIAL_ONE_LINE_BRIEFS);
  const [currentWeekPapers, setCurrentWeekPapers] = useState<ResearchPaperItem[]>(
    INITIAL_CURRENT_WEEK_PAPERS
  );
  const [previousResearchPapers, setPreviousResearchPapers] = useState<ResearchPaperItem[]>(
    INITIAL_PREVIOUS_PAPERS
  );
  const [dailyBook, setDailyBook] = useState<BookWisdomItem>(INITIAL_DAILY_BOOK);
  const [savedItems, setSavedItems] = useState<SavedItem[]>(INITIAL_SAVED_ITEMS);
  const [pointsLedger, setPointsLedger] = useState<PointEvent[]>(INITIAL_POINTS_LEDGER);
  const [storageStats, setStorageStats] = useState<StorageStatsInfo | null>(null);

  // Async flags & notification banner
  const [isGeneratingDailyCycle, setIsGeneratingDailyCycle] = useState<boolean>(false);
  const [isGeneratingNews, setIsGeneratingNews] = useState<boolean>(false);
  const [isRotatingResearch, setIsRotatingResearch] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const todayCycleKey = getStudyCycleDateKey();
  const refreshInfo = getNext4AmRefreshInfo();

  // Sync theme with <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Load persisted state from server on mount
  useEffect(() => {
    async function fetchInitialState() {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.lessons) && data.lessons.length > 0) setLessons(data.lessons);
        if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0)
          setNewsArticles(data.newsArticles);
        if (Array.isArray(data.oneLineBriefs) && data.oneLineBriefs.length > 0)
          setOneLineBriefs(data.oneLineBriefs);
        if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0)
          setCurrentWeekPapers(data.currentWeekPapers);
        if (Array.isArray(data.previousResearchPapers))
          setPreviousResearchPapers(data.previousResearchPapers);
        if (data.dailyBook) setDailyBook(data.dailyBook);
        if (Array.isArray(data.savedItems)) setSavedItems(data.savedItems);
        if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
        if (data.storageStats) setStorageStats(data.storageStats);
      } catch {
        // Fallback to initial seed state seamlessly
      }
    }
    fetchInitialState();
  }, []);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 4800);
  };

  // Current active daily lesson for selected CEFR level
  const currentLesson: DailyLesson = useMemo(() => {
    const exactMatch = lessons.find(
      (l) => l.dateKey === todayCycleKey && l.cefrLevel === profile.cefrLevel
    );
    if (exactMatch) return exactMatch;
    return getSeedLessonForLevel(profile.cefrLevel, todayCycleKey);
  }, [lessons, profile.cefrLevel, todayCycleKey]);

  const alreadyGeneratedTodayForCurrentLevel = Boolean(
    profile.generatedCycles?.[`${todayCycleKey}_${profile.cefrLevel}`]
  );

  const savedTitles = useMemo(
    () => new Set(savedItems.map((s) => s.title)),
    [savedItems]
  );

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    const next = { ...profile, ...updates };
    setProfile(next);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (data.profile) setProfile(data.profile);
    } catch {
      // Local state already updated
    }
  };

  const handleSaveDomainInterests = async (domainInterests: DomainInterests) => {
    await handleUpdateProfile({
      domainInterests,
      interests: domainInterests.news,
    });
    showToast(
      'Saved your custom interests for English Academy, News, Research & Books generation!'
    );
  };

  const handleTopBarLevelSelect = (val: string) => {
    if (val === 'TAKE_PLACEMENT_TEST') {
      setPlacementTestOpen(true);
      return;
    }
    const newLevel = val as CefrLevel;
    handleUpdateProfile({ cefrLevel: newLevel });
    showToast(
      newLevel === 'B2'
        ? 'Switched to CEFR B2 (B2 + C2 Combined Bridge Curriculum)'
        : `Switched curriculum to CEFR ${newLevel}`
    );
  };

  // Unified Master Daily Cycle Generator ("Teach Me Today's Lesson")
  // Navigates to English Academy & fetches Vocab, Grammar, Exercises, News, Book, and Weekly Research once per day per CEFR level (resets at 4:00 AM).
  const handleTeachMeDailyCycle = async (forceRegenerate = false) => {
    setActiveNav('academy');
    setIsGeneratingDailyCycle(true);
    try {
      const res = await fetch('/api/daily-cycle/teach-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cefrLevel: profile.cefrLevel,
          forceRegenerate,
        }),
      });
      const data = await res.json();
      if (data.lesson) {
        setLessons((prev) => {
          const filtered = prev.filter(
            (l) => !(l.dateKey === data.lesson.dateKey && l.cefrLevel === data.lesson.cefrLevel)
          );
          return [data.lesson, ...filtered];
        });
      }
      if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0) {
        setNewsArticles(data.newsArticles);
      }
      if (Array.isArray(data.oneLineBriefs) && data.oneLineBriefs.length > 0) {
        setOneLineBriefs(data.oneLineBriefs);
      }
      if (data.dailyBook) {
        setDailyBook(data.dailyBook);
      }
      if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0) {
        setCurrentWeekPapers(data.currentWeekPapers);
      }
      if (Array.isArray(data.previousResearchPapers)) {
        setPreviousResearchPapers(data.previousResearchPapers);
      }
      if (data.profile) {
        setProfile(data.profile);
      }
      if (data.storageStats) {
        setStorageStats(data.storageStats);
      }
      showToast(
        data.notice ||
          `Loaded today's ${profile.cefrLevel} daily cycle (Refreshes at 4:00 AM).`
      );
    } catch {
      showToast(`Loaded today's ${profile.cefrLevel} curriculum.`);
    } finally {
      setIsGeneratingDailyCycle(false);
    }
  };

  // Award Task Completion Points
  const handleAwardPoints = async (
    taskType: PointTaskType,
    targetId: string,
    label: string,
    customPoints?: number
  ) => {
    try {
      const res = await fetch('/api/points/award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskType, targetId, label, customPoints }),
      });
      const data = await res.json();
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
      if (data.awarded && data.pointsAdded > 0) {
        showToast(`+${data.pointsAdded} pts earned: ${label}`);
      } else if (data.alreadyAwarded) {
        showToast(`Points already claimed for "${label}" in today's 4:00 AM cycle.`);
      }
    } catch {
      // Fallback optimistic point award
    }
  };

  const handleSubmitExerciseScore = async (
    lessonId: string,
    scoreCorrect: number,
    scoreTotal: number,
    userAnswers: Record<number, number>,
    xpEarned: number
  ) => {
    setLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              scoreCorrect,
              scoreTotal,
              userAnswers,
              completedAt: new Date().toISOString(),
            }
          : l
      )
    );
    showToast(
      `Saved ${scoreCorrect}/${scoreTotal} exercise score (+${xpEarned} pts) to your Study Calendar!`
    );

    try {
      const res = await fetch('/api/lesson/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          scoreCorrect,
          scoreTotal,
          userAnswers,
          xpEarned,
        }),
      });
      const data = await res.json();
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
    } catch {
      // Handled optimistically
    }
  };

  const handleGenerateNews = async (selectedInterests: string[]) => {
    setIsGeneratingNews(true);
    try {
      const res = await fetch('/api/news/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interests: selectedInterests }),
      });
      const data = await res.json();
      if (data.newsArticles) setNewsArticles(data.newsArticles);
      if (data.oneLineBriefs) setOneLineBriefs(data.oneLineBriefs);
      showToast(
        data.notice ||
          'Refreshed today’s ephemeral news digest (expires at 4:00 AM unless saved).'
      );
    } catch {
      showToast('Updated today’s news feed.');
    } finally {
      setIsGeneratingNews(false);
    }
  };

  const handleMarkArticleRead = async (articleId: string, title: string) => {
    setNewsArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, isRead: true } : a))
    );
    try {
      const res = await fetch('/api/news/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId }),
      });
      const data = await res.json();
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
      if (data.awarded) {
        showToast(`+${data.pointsAdded} pts earned for reading "${title.slice(0, 38)}..."`);
      }
    } catch {
      // Handled optimistically
    }
  };

  const handleRotateWeeklyResearch = async (queryTopic: string) => {
    setIsRotatingResearch(true);
    try {
      const res = await fetch('/api/research/rotate-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryTopic }),
      });
      const data = await res.json();
      if (Array.isArray(data.currentWeekPapers)) {
        setCurrentWeekPapers(data.currentWeekPapers);
      }
      if (Array.isArray(data.previousResearchPapers)) {
        setPreviousResearchPapers(data.previousResearchPapers);
      }
      showToast(
        data.notice ||
          `Loaded 2 new weekly research papers and archived previous papers to Previous Research.`
      );
    } catch {
      showToast('Rotated weekly research papers.');
    } finally {
      setIsRotatingResearch(false);
    }
  };

  const handleTogglePaperRead = async (paperId: string) => {
    setCurrentWeekPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );
    setPreviousResearchPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );
    try {
      const res = await fetch('/api/research/toggle-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paperId }),
      });
      const data = await res.json();
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
      if (data.awarded) {
        showToast(`+${data.pointsAdded} pts earned for completing weekly research paper!`);
      }
    } catch {
      // Handled optimistically
    }
  };

  const handleSaveItem = async (item: Omit<SavedItem, 'id' | 'savedAt'>) => {
    const newItem: SavedItem = {
      ...item,
      id: `saved-${Date.now()}`,
      savedAt: TODAY_DATE_KEY,
    };
    if (!savedTitles.has(newItem.title)) {
      setSavedItems((prev) => [newItem, ...prev]);
      showToast(`Saved "${newItem.title}" permanently to your Saved tab.`);
      try {
        await fetch('/api/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newItem),
        });
      } catch {
        // Optimistic update remains
      }
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedItems((prev) => prev.filter((s) => s.id !== id));
    try {
      await fetch(`/api/saved/${id}`, { method: 'DELETE' });
    } catch {
      // Optimistic removal remains
    }
  };

  const isDailyBookReadToday = useMemo(
    () =>
      pointsLedger.some(
        (e) => e.taskType === 'READ_BOOK' && e.dateKey === todayCycleKey
      ),
    [pointsLedger, todayCycleKey]
  );

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-[#0B0C0E] dark:text-zinc-100">
      {/* Desktop & Mobile Sidebar Navigation */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-40 w-60 border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0E1014] p-4 flex flex-col justify-between transition-transform lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* ATLAS Brand Identity */}
          <div className="flex items-center justify-between px-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setActiveNav('dashboard');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold text-sm flex items-center justify-center shrink-0">
                A
              </div>
              <div>
                <span className="text-base font-bold tracking-tight block leading-none">
                  ATLAS
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">
                  IELTS &amp; Knowledge OS
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar menu"
              className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 9 Sidebar Navigation Items (including Interests) */}
          <nav aria-label="Main Menu" className="space-y-1">
            {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveNav(id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-800/90 dark:text-white font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {id === 'saved' && savedItems.length > 0 && (
                    <span className="text-xs font-mono-tabular opacity-75">
                      {savedItems.length}
                    </span>
                  )}
                  {id === 'research' && (
                    <span className="text-[11px] font-mono-tabular opacity-70">
                      {currentWeekPapers.length}/2
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Sidebar Footer */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 px-2 space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              {profile.cefrLevel} → {profile.targetLevel}
            </span>
            <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
              {profile.xpPoints} pts
            </span>
          </div>
          <p className="font-mono-tabular text-[11px]">
            4:00 AM Reset ({refreshInfo.hoursRemaining}h {refreshInfo.minutesRemaining}m)
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Points Counter, CEFR Level Selector (+ Take Test Option), Teach Me Today's Lesson, and Light/Dark Toggle */}
        <header className="h-16 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#0E1014]/90 backdrop-blur-xs px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.label}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline font-mono-tabular">
                Cycle {todayCycleKey} (04:00 AM Reset)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Live Points Display */}
            <div
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400"
              title="Total ATLAS Task Completion Points"
              data-testid="topbar-points-badge"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{profile.xpPoints} pts</span>
            </div>

            {/* CEFR Level Dropdown with Placement Test Option */}
            <label htmlFor="top-cefr-selector" className="sr-only">
              Select CEFR Level or Take Placement Test
            </label>
            <select
              id="top-cefr-selector"
              aria-label="Select CEFR Level"
              value={profile.cefrLevel}
              onChange={(e) => handleTopBarLevelSelect(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="B1">CEFR B1 (B1 → B2 Bridge)</option>
              <option value="B2">CEFR B2 (B2 + C2 Combined)</option>
              <option value="C1">CEFR C1 (C1 → C2 Bridge)</option>
              <option value="C2">CEFR C2 (IELTS Band 9)</option>
              <option value="TAKE_PLACEMENT_TEST">
                Take Test to Check CEFR Level...
              </option>
            </select>

            {/* Master Daily Generation Button — Navigates to English Academy & runs once/day per CEFR level */}
            <button
              type="button"
              disabled={isGeneratingDailyCycle}
              onClick={() => handleTeachMeDailyCycle(false)}
              className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {isGeneratingDailyCycle
                ? 'Synthesizing Daily Cycle...'
                : "Teach Me Today's Lesson"}
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="p-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Feedback Toast Banner */}
        {statusMessage && (
          <div
            role="status"
            className="bg-emerald-600 text-white text-xs font-medium px-6 py-2 flex items-center justify-between"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-white/80 hover:text-white ml-4 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active View Container */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {activeNav === 'dashboard' && (
            <DashboardView
              profile={profile}
              lessons={lessons}
              todayBook={dailyBook}
              currentWeekPapers={currentWeekPapers}
              oneLineBriefs={oneLineBriefs}
              pointsLedger={pointsLedger}
              onNavigate={(view) => setActiveNav(view as NavSection)}
              onOpenPlacementTest={() => setPlacementTestOpen(true)}
              onTriggerTeachLesson={() => handleTeachMeDailyCycle(false)}
            />
          )}

          {activeNav === 'academy' && (
            <EnglishAcademyView
              lesson={currentLesson}
              allLessons={lessons}
              showBengali={profile.bengaliHints}
              isGenerating={isGeneratingDailyCycle}
              alreadyGeneratedToday={alreadyGeneratedTodayForCurrentLevel}
              refreshCountdownLabel={`Resets 4:00 AM (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onGenerateLesson={handleTeachMeDailyCycle}
              onSubmitExerciseScore={handleSubmitExerciseScore}
              onCompleteSectionTask={(taskType) =>
                handleAwardPoints(
                  taskType,
                  `${currentLesson.dateKey}_${currentLesson.cefrLevel}_${taskType}`,
                  taskType === 'READ_VOCAB'
                    ? `Read 5 ${currentLesson.cefrLevel} Vocabulary Cards`
                    : `Read 5 ${currentLesson.cefrLevel} Grammar Rules`
                )
              }
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'news' && (
            <NewsView
              articles={newsArticles}
              oneLineBriefs={oneLineBriefs}
              interests={profile.domainInterests?.news || profile.interests}
              showBengali={profile.bengaliHints}
              refreshCountdownLabel={`Resets 4:00 AM (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onMarkArticleRead={(articleId) => {
                const found = newsArticles.find((a) => a.id === articleId);
                handleMarkArticleRead(articleId, found?.title || 'News Digest');
              }}
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'research' && (
            <ResearchView
              currentWeekPapers={currentWeekPapers}
              previousResearchPapers={previousResearchPapers}
              profile={profile}
              showBengali={profile.bengaliHints}
              isFetchingArxiv={isRotatingResearch}
              onRotateWeeklyResearch={(topic) =>
                handleRotateWeeklyResearch(
                  topic || profile.domainInterests?.research?.[0] || 'AI Safety'
                )
              }
              onToggleRead={handleTogglePaperRead}
              onUpdateProfile={handleUpdateProfile}
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'books' && (
            <BooksAndWisdomView
              dailyBook={dailyBook}
              refreshCountdownLabel={`Resets 4:00 AM (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onMarkBookRead={() =>
                handleAwardPoints(
                  'READ_BOOK',
                  dailyBook.id,
                  `Read Daily Book: ${dailyBook.bookTitle}`
                )
              }
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'interests' && (
            <InterestsView
              domainInterests={
                profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests
              }
              onSaveDomainInterests={handleSaveDomainInterests}
              onTriggerTeachMe={() => handleTeachMeDailyCycle(true)}
            />
          )}

          {activeNav === 'saved' && (
            <SavedView
              savedItems={savedItems}
              onDeleteSaved={handleDeleteSaved}
            />
          )}

          {activeNav === 'analytics' && (
            <AnalyticsView
              profile={profile}
              lessons={lessons}
              pointsLedger={pointsLedger}
              storageStats={storageStats}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onOpenPlacementTest={() => setPlacementTestOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Interactive CEFR Level Placement Test Modal */}
      <PlacementTestModal
        isOpen={placementTestOpen}
        onClose={() => setPlacementTestOpen(false)}
        onApplyLevel={(level) => {
          handleUpdateProfile({ cefrLevel: level });
          showToast(`Calibrated your curriculum to CEFR ${level}!`);
        }}
      />
    </div>
  );
}
