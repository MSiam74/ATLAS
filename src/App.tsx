import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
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
  PanelLeftClose,
  PanelLeftOpen,
  Award,
  Bell,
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
  INITIAL_DAILY_FACTS,
  getSeedLessonForLevel,
  generateDynamicSeedEcosystem,
} from './lib/seedData';
import {
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  getCurrentWeekKey,
  awardTaskPoints,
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
  type SectionReminder,
  type DailyFact,
} from './lib/atlasEngine';
import { DashboardView } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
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

const LOCAL_STORAGE_KEY = 'atlas_local_state_v1';

export type NavSection =
  | 'dashboard'
  | 'calendar'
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
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'academy', label: 'English Academy', icon: GraduationCap },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'interests', label: 'Interests', icon: SlidersHorizontal },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface LocalPersistedState {
  activeCycleDateKey?: string;
  profile: UserProfile;
  lessons: DailyLesson[];
  newsArticles: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
  dailyBook: BookWisdomItem;
  previousBooks?: BookWisdomItem[];
  dailyFacts: DailyFact[];
  savedItems: SavedItem[];
  pointsLedger: PointEvent[];
}

function loadInitialLocalStorageState(): LocalPersistedState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalPersistedState>;
        if (parsed && parsed.profile) {
          const parsedRefreshHour = parsed.profile.dailyRefreshHour ?? 4;
          return {
            activeCycleDateKey:
              parsed.activeCycleDateKey ||
              parsed.lessons?.[0]?.dateKey ||
              getStudyCycleDateKey(new Date(), parsedRefreshHour),
            profile: {
              ...DEFAULT_USER_PROFILE,
              ...parsed.profile,
              reminders:
                Array.isArray(parsed.profile.reminders) &&
                parsed.profile.reminders.length > 0
                  ? parsed.profile.reminders
                  : DEFAULT_USER_PROFILE.reminders,
            },
            lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
            newsArticles:
              Array.isArray(parsed.newsArticles) && parsed.newsArticles.length > 0
                ? parsed.newsArticles
                : INITIAL_NEWS_ARTICLES,
            oneLineBriefs:
              Array.isArray(parsed.oneLineBriefs) && parsed.oneLineBriefs.length > 0
                ? parsed.oneLineBriefs
                : INITIAL_ONE_LINE_BRIEFS,
            currentWeekPapers:
              Array.isArray(parsed.currentWeekPapers) &&
              parsed.currentWeekPapers.length > 0
                ? parsed.currentWeekPapers
                : INITIAL_CURRENT_WEEK_PAPERS,
            previousResearchPapers: Array.isArray(parsed.previousResearchPapers)
              ? parsed.previousResearchPapers
              : [],
            dailyBook: parsed.dailyBook || INITIAL_DAILY_BOOK,
            previousBooks: Array.isArray(parsed.previousBooks) ? parsed.previousBooks : [],
            dailyFacts:
              Array.isArray(parsed.dailyFacts) && parsed.dailyFacts.length > 0
                ? parsed.dailyFacts
                : INITIAL_DAILY_FACTS,
            savedItems: Array.isArray(parsed.savedItems) ? parsed.savedItems : [],
            pointsLedger: Array.isArray(parsed.pointsLedger) ? parsed.pointsLedger : [],
          };
        }
      }
    } catch {
      // Fall back to fresh zero-state defaults
    }
  }
  return {
    activeCycleDateKey: getStudyCycleDateKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4),
    profile: DEFAULT_USER_PROFILE,
    lessons: HISTORICAL_LESSONS,
    newsArticles: INITIAL_NEWS_ARTICLES,
    oneLineBriefs: INITIAL_ONE_LINE_BRIEFS,
    currentWeekPapers: INITIAL_CURRENT_WEEK_PAPERS,
    previousResearchPapers: INITIAL_PREVIOUS_PAPERS,
    dailyBook: INITIAL_DAILY_BOOK,
    previousBooks: [],
    dailyFacts: INITIAL_DAILY_FACTS,
    savedItems: INITIAL_SAVED_ITEMS,
    pointsLedger: INITIAL_POINTS_LEDGER,
  };
}

export default function App() {
  const initialLocal = useMemo(() => loadInitialLocalStorageState(), []);

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState<boolean>(false);
  const [placementTestOpen, setPlacementTestOpen] = useState<boolean>(false);

  // Persisted Application State (starts at zero on first run, progressively saved in localStorage)
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [pendingCefrLevel, setPendingCefrLevel] = useState<CefrLevel>(
    initialLocal.profile.cefrLevel
  );
  const [lessons, setLessons] = useState<DailyLesson[]>(initialLocal.lessons);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>(initialLocal.newsArticles);
  const [oneLineBriefs, setOneLineBriefs] = useState<OneLineBrief[]>(initialLocal.oneLineBriefs);
  const [currentWeekPapers, setCurrentWeekPapers] = useState<ResearchPaperItem[]>(
    initialLocal.currentWeekPapers
  );
  const [previousResearchPapers, setPreviousResearchPapers] = useState<ResearchPaperItem[]>(
    initialLocal.previousResearchPapers
  );
  const [dailyBook, setDailyBook] = useState<BookWisdomItem>(initialLocal.dailyBook);
  const [previousBooks, setPreviousBooks] = useState<BookWisdomItem[]>(
    initialLocal.previousBooks || []
  );
  const [dailyFacts, setDailyFacts] = useState<DailyFact[]>(initialLocal.dailyFacts);
  const [savedItems, setSavedItems] = useState<SavedItem[]>(initialLocal.savedItems);
  const [pointsLedger, setPointsLedger] = useState<PointEvent[]>(initialLocal.pointsLedger);
  const [storageStats, setStorageStats] = useState<StorageStatsInfo | null>(null);

  // Async flags & notification banner
  const [isGeneratingDailyCycle, setIsGeneratingDailyCycle] = useState<boolean>(false);
  const [isRotatingResearch, setIsRotatingResearch] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeReminderBanner, setActiveReminderBanner] = useState<{
    section: NavSection;
    title: string;
    message: string;
  } | null>(null);

  const hasLocalDataOnMount = useRef<boolean>(
    typeof window !== 'undefined' && Boolean(window.localStorage.getItem(LOCAL_STORAGE_KEY))
  );

  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const refreshHour = profile.dailyRefreshHour ?? 4;
  const todayCycleKey = getStudyCycleDateKey(nowTick, refreshHour);
  const todayWeekKey = getCurrentWeekKey(nowTick, refreshHour);
  const refreshInfo = getNext4AmRefreshInfo(nowTick, refreshHour);
  const [activeCycleDateKey, setActiveCycleDateKey] = useState<string>(
    initialLocal.activeCycleDateKey || todayCycleKey
  );

  // Live clock ticker to detect 4:00 AM (or user-configured refreshHour) daily boundary rollover automatically
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setNowTick(new Date());
    }, 10000);
    return () => clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    setPendingCefrLevel(profile.cefrLevel);
  }, [profile.cefrLevel]);

  // Sync theme with <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Progressively save state into window.localStorage whenever user behaviour updates state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: LocalPersistedState = {
        activeCycleDateKey,
        profile,
        lessons,
        newsArticles,
        oneLineBriefs,
        currentWeekPapers,
        previousResearchPapers,
        dailyBook,
        previousBooks,
        dailyFacts,
        savedItems,
        pointsLedger,
      };
      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(LOCAL_STORAGE_KEY, serialized);
      setStorageStats({
        sizeKb: Number((serialized.length / 1024).toFixed(1)),
        permanentLessonsCount: lessons.length,
        savedItemsCount: savedItems.length,
        currentWeekPapersCount: currentWeekPapers.length,
        previousResearchCount: previousResearchPapers.length,
        ephemeralNewsCount: newsArticles.length,
        activeCycleDateKey: todayCycleKey,
      });
    } catch {
      // Ignore quota errors
    }
  }, [
    activeCycleDateKey,
    profile,
    lessons,
    newsArticles,
    oneLineBriefs,
    currentWeekPapers,
    previousResearchPapers,
    dailyBook,
    previousBooks,
    dailyFacts,
    savedItems,
    pointsLedger,
    todayCycleKey,
  ]);

  // Only hydrate from server if localStorage had no prior record
  useEffect(() => {
    async function fetchInitialState() {
      if (hasLocalDataOnMount.current) return;
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.lessons)) setLessons(data.lessons);
        if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0)
          setNewsArticles(data.newsArticles);
        if (Array.isArray(data.oneLineBriefs) && data.oneLineBriefs.length > 0)
          setOneLineBriefs(data.oneLineBriefs);
        if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0)
          setCurrentWeekPapers(data.currentWeekPapers);
        if (Array.isArray(data.previousResearchPapers))
          setPreviousResearchPapers(data.previousResearchPapers);
        if (data.dailyBook) setDailyBook(data.dailyBook);
        if (Array.isArray(data.previousBooks)) setPreviousBooks(data.previousBooks);
        if (Array.isArray(data.dailyFacts) && data.dailyFacts.length > 0)
          setDailyFacts(data.dailyFacts);
        if (Array.isArray(data.savedItems)) setSavedItems(data.savedItems);
        if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
      } catch {
        // Fallback to zero-state initial seed
      }
    }
    fetchInitialState();
  }, []);

  // Scheduled Section Reminder Notification Checker
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHm = `${hh}:${mm}`;
      const dateStr = getStudyCycleDateKey(now, refreshHour);

      const reminders = profile.reminders || [];
      reminders.forEach((rem) => {
        if (rem.enabled && rem.time === currentHm && rem.lastTriggeredDate !== dateStr) {
          triggerReminderAlert(rem, dateStr);
        }
      });
    };

    const timer = setInterval(checkReminders, 25000);
    return () => clearInterval(timer);
  }, [profile.reminders, refreshHour]);

  const triggerReminderAlert = (rem: SectionReminder, markDateKey?: string) => {
    const navTarget: NavSection =
      rem.id === 'academy'
        ? 'academy'
        : rem.id === 'news'
        ? 'news'
        : rem.id === 'books'
        ? 'books'
        : 'research';

    setActiveReminderBanner({
      section: navTarget,
      title: `${rem.sectionLabel} Reminder (${rem.time})`,
      message: rem.message,
    });

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(`ATLAS · ${rem.sectionLabel}`, {
          body: rem.message,
        });
      } catch {
        // Handled by in-app notification banner
      }
    }

    if (markDateKey) {
      const updated = (profile.reminders || []).map((r) =>
        r.id === rem.id ? { ...r, lastTriggeredDate: markDateKey } : r
      );
      setProfile((prev) => ({ ...prev, reminders: updated }));
    }
  };

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Current active daily lesson for selected CEFR level
  // Uses avoidLeadWords from earlier lessons so Day 2 never repeats Day 1's vocabulary
  const currentLesson: DailyLesson = useMemo(() => {
    const exactMatch = lessons.find(
      (l) => l.dateKey === todayCycleKey && l.cefrLevel === profile.cefrLevel
    );
    if (exactMatch) return exactMatch;
    const anyTodayMatch = lessons.find((l) => l.dateKey === todayCycleKey);
    if (anyTodayMatch) return anyTodayMatch;
    const previousWords = lessons
      .map((l) => l.vocab?.[0]?.word)
      .filter((w): w is string => Boolean(w));
    return getSeedLessonForLevel(
      profile.cefrLevel,
      todayCycleKey,
      lessons.length,
      previousWords
    );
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
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
    } catch {
      // Saved in localStorage automatically
    }
  };

  const handleSaveDomainInterests = async (domainInterests: DomainInterests) => {
    await handleUpdateProfile({
      domainInterests,
      interests: domainInterests.news,
    });
    showToast('Saved custom interests to local storage.');
  };

  const handleApplyInterestsAndSync = async (domainInterests: DomainInterests) => {
    await handleUpdateProfile({
      domainInterests,
      interests: domainInterests.news,
    });
    await handleTeachMeDailyCycle(true, profile.cefrLevel, domainInterests, true);
  };

  const handleTopBarLevelSelect = (val: string) => {
    if (val === 'TAKE_PLACEMENT_TEST') {
      setPlacementTestOpen(true);
      return;
    }
    const newLevel = val as CefrLevel;
    setPendingCefrLevel(newLevel);
  };

  // Master Daily Generation & Apply Sync ("Teach Me" / "Apply" / Automatic 4:00 AM Rollover)
  // Pulls all data and applies it; brings new data even for the same level,
  // sets old generated data as previous, and accumulates (e.g. 2 syncs in a day = 10 vocab saved for that day).
  const handleTeachMeDailyCycle = async (
    forceRegenerate = true,
    targetLevelOverride?: CefrLevel,
    domainInterestsOverride?: DomainInterests,
    stayOnCurrentTab = false
  ) => {
    const targetLevel: CefrLevel = targetLevelOverride || pendingCefrLevel || profile.cefrLevel;
    const activeInterests: DomainInterests =
      domainInterestsOverride ||
      profile.domainInterests ||
      DEFAULT_USER_PROFILE.domainInterests;

    if (targetLevel !== profile.cefrLevel) {
      await handleUpdateProfile({ cefrLevel: targetLevel });
    }
    if (!stayOnCurrentTab) {
      setActiveNav('academy');
    }
    setIsGeneratingDailyCycle(true);

    const displayedWord = currentLesson.vocab?.[0]?.word;
    const avoidLeadWords = Array.from(
      new Set(
        [
          displayedWord,
          ...lessons.slice(0, 3).map((l) => l.vocab?.[0]?.word),
        ].filter((w): w is string => Boolean(w))
      )
    );

    const shouldForce = forceRegenerate || Boolean(profile.allowManualRefresh);
    try {
      const res = await fetch('/api/daily-cycle/teach-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cefrLevel: targetLevel,
          forceRegenerate: shouldForce,
          currentDisplayedWord: displayedWord,
          domainInterests: activeInterests,
          dateKey: todayCycleKey,
          dailyRefreshHour: refreshHour,
        }),
      });
      const data = await res.json();
      if (data.lesson) {
        setLessons((prev) => {
          const filtered = prev.filter((l) => l.id !== data.lesson.id);
          return [data.lesson, ...filtered];
        });
      } else if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        setLessons(data.lessons);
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
      if (Array.isArray(data.previousBooks)) {
        setPreviousBooks(data.previousBooks);
      }
      if (Array.isArray(data.dailyFacts) && data.dailyFacts.length > 0) {
        setDailyFacts(data.dailyFacts);
      }
      if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0) {
        setCurrentWeekPapers(data.currentWeekPapers);
      }
      if (Array.isArray(data.previousResearchPapers)) {
        setPreviousResearchPapers(data.previousResearchPapers);
      }
      setActiveCycleDateKey(todayCycleKey);
      setProfile((prev) => ({
        ...prev,
        cefrLevel: targetLevel,
        domainInterests: activeInterests,
        interests: activeInterests.news,
        streakDays: Math.max(1, prev.streakDays),
        generatedCycles: {
          ...(prev.generatedCycles || {}),
          [`${todayCycleKey}_${targetLevel}`]: new Date().toISOString(),
        },
      }));
      showToast(
        data.notice ||
          `Synced ${targetLevel} curriculum & saved to local storage.`
      );
    } catch {
      const existingTodayCount = lessons.filter((l) => l.dateKey === todayCycleKey).length;
      const fallbackBundle = generateDynamicSeedEcosystem(
        targetLevel,
        todayCycleKey,
        todayWeekKey,
        lessons.length + 1,
        avoidLeadWords,
        activeInterests
      );
      setLessons((prev) => [fallbackBundle.lesson, ...prev]);
      setNewsArticles((prev) =>
        existingTodayCount > 0
          ? [...fallbackBundle.newsArticles, ...prev].slice(0, 15)
          : fallbackBundle.newsArticles
      );
      setOneLineBriefs(fallbackBundle.oneLineBriefs);
      if (existingTodayCount > 0 && dailyBook) {
        setPreviousBooks((prev) =>
          [dailyBook, ...prev.filter((b) => b.bookTitle !== dailyBook.bookTitle)].slice(0, 10)
        );
      }
      setDailyBook(fallbackBundle.dailyBook);
      setDailyFacts((prev) =>
        existingTodayCount > 0
          ? [...fallbackBundle.dailyFacts, ...prev].slice(0, 15)
          : fallbackBundle.dailyFacts
      );
      setCurrentWeekPapers(fallbackBundle.researchPapers.slice(0, 2));
      setActiveCycleDateKey(todayCycleKey);
      setProfile((prev) => ({
        ...prev,
        cefrLevel: targetLevel,
        domainInterests: activeInterests,
        interests: activeInterests.news,
        streakDays: Math.max(1, prev.streakDays),
        generatedCycles: {
          ...(prev.generatedCycles || {}),
          [`${todayCycleKey}_${targetLevel}`]: new Date().toISOString(),
        },
      }));
      showToast(`Synced ${targetLevel} curriculum locally.`);
    } finally {
      setIsGeneratingDailyCycle(false);
    }
  };

  // Automatic 4:00 AM (or user-configured dailyRefreshHour) Daily Refresh Rollover:
  // Whenever the study cycle date rolls over to a new day (e.g. Day 2 at 4:00 AM or user's chosen time),
  // or if past lessons exist from an earlier day and today's cycle has not yet been generated,
  // automatically generate and ready the new day's lesson, vocab, grammar, exercises, news, book, and facts
  // without requiring the user to press Teach Me.
  useEffect(() => {
    const hasPastDayLessons = lessons.some((l) => l.dateKey !== todayCycleKey);
    const hasTodayLesson = lessons.some((l) => l.dateKey === todayCycleKey);
    const cycleRolledOver = activeCycleDateKey !== todayCycleKey;

    if ((cycleRolledOver || (hasPastDayLessons && !hasTodayLesson)) && !isGeneratingDailyCycle) {
      setActiveCycleDateKey(todayCycleKey);
      handleTeachMeDailyCycle(true, profile.cefrLevel, profile.domainInterests, true);
    }
  }, [todayCycleKey, activeCycleDateKey, lessons.length]);

  // Award Task Completion Points
  const handleAwardPoints = async (
    taskType: PointTaskType,
    taskKey: string,
    label: string,
    bonusPoints = 0
  ) => {
    if (taskType === 'READ_VOCAB' || taskType === 'READ_GRAMMAR') {
      setLessons((prev) => {
        const exists = prev.some(
          (l) => l.dateKey === currentLesson.dateKey && l.cefrLevel === currentLesson.cefrLevel
        );
        return exists ? prev : [currentLesson, ...prev];
      });
    }
    const localAward = awardTaskPoints(pointsLedger, profile.xpPoints, {
      taskKey,
      taskType,
      label,
      dateKey: todayCycleKey,
      bonusPoints,
    });

    if (!localAward.alreadyAwarded) {
      setPointsLedger(localAward.updatedLedger);
      setProfile((prev) => ({
        ...prev,
        xpPoints: localAward.newXp,
        streakDays: Math.max(1, prev.streakDays),
      }));
      showToast(`+${localAward.pointsAwarded} pts · ${label}`);
    } else {
      showToast(`Points already claimed for "${label}" today.`);
    }

    try {
      await fetch('/api/points/award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskKey, taskType, label, bonusPoints }),
      });
    } catch {
      // Already persisted in localStorage
    }
  };

  const handleSubmitExerciseScore = async (
    lessonId: string,
    scoreCorrect: number,
    scoreTotal: number,
    userAnswers: Record<number, number>,
    xpEarned: number
  ) => {
    setLessons((prev) => {
      const exists = prev.some((l) => l.id === lessonId);
      const baseList = exists ? prev : [currentLesson, ...prev];
      return baseList.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              scoreCorrect,
              scoreTotal,
              userAnswers,
              completedAt: new Date().toISOString(),
            }
          : l
      );
    });

    // If autoSaveMistakesToVault is enabled in Settings, automatically bookmark missed exercise concepts
    if (profile.autoSaveMistakesToVault ?? true) {
      currentLesson.exercises.forEach((ex, idx) => {
        if (userAnswers[idx] !== ex.correctIndex) {
          const title = `Review: ${ex.targetRef}`;
          if (!savedTitles.has(title)) {
            handleSaveItem({
              type: ex.category === 'GRAMMAR' ? 'GRAMMAR' : 'VOCAB',
              title,
              subtitle: `Missed Exercise Q${idx + 1} · ${currentLesson.cefrLevel}`,
              tag: 'Auto-Saved Mistake',
              content: `${ex.question} — Answer: ${ex.options[ex.correctIndex]}. ${ex.explanation}`,
            });
          }
        }
      });
    }

    await handleAwardPoints(
      'COMPLETE_EXERCISES',
      `${todayCycleKey}_${profile.cefrLevel}_COMPLETE_EXERCISES`,
      `Completed 10 Exercises (${scoreCorrect}/${scoreTotal})`,
      scoreCorrect * 5
    );

    try {
      await fetch('/api/lesson/score', {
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
    } catch {
      // Saved in localStorage
    }
  };

  const handleMarkArticleRead = async (articleId: string, title: string) => {
    setNewsArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, isRead: true } : a))
    );
    await handleAwardPoints(
      'READ_NEWS',
      `${todayCycleKey}_READ_NEWS_${articleId}`,
      `Read News: ${title.slice(0, 36)}...`
    );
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
      showToast('Rotated weekly research papers.');
    } catch {
      showToast('Rotated weekly research papers locally.');
    } finally {
      setIsRotatingResearch(false);
    }
  };

  const handleTogglePaperRead = async (paperId: string) => {
    const target =
      currentWeekPapers.find((p) => p.id === paperId) ||
      previousResearchPapers.find((p) => p.id === paperId);
    const willBeRead = target ? !target.isRead : true;

    setCurrentWeekPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );
    setPreviousResearchPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );

    if (willBeRead && target) {
      await handleAwardPoints(
        'READ_RESEARCH',
        `READ_RESEARCH_${paperId}`,
        `Read Research: ${target.title.slice(0, 36)}...`
      );
    }
  };

  const handleSaveItem = async (item: Omit<SavedItem, 'id' | 'savedAt'>) => {
    const newItem: SavedItem = {
      ...item,
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      savedAt: todayCycleKey,
    };
    if (!savedTitles.has(newItem.title)) {
      setSavedItems((prev) => [newItem, ...prev]);
      showToast(`Saved "${newItem.title}" to Saved tab.`);
      try {
        await fetch('/api/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newItem),
        });
      } catch {
        // Persisted in localStorage
      }
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedItems((prev) => prev.filter((s) => s.id !== id));
    try {
      await fetch(`/api/saved/${id}`, { method: 'DELETE' });
    } catch {
      // Persisted in localStorage
    }
  };

  const handleExportBackup = () => {
    const payload: LocalPersistedState = {
      profile,
      lessons,
      newsArticles,
      oneLineBriefs,
      currentWeekPapers,
      previousResearchPapers,
      dailyBook,
      dailyFacts,
      savedItems,
      pointsLedger,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atlas-backup-${todayCycleKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported local storage backup (.json).');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<LocalPersistedState>;
      if (parsed.profile) setProfile({ ...DEFAULT_USER_PROFILE, ...parsed.profile });
      if (Array.isArray(parsed.lessons)) setLessons(parsed.lessons);
      if (Array.isArray(parsed.savedItems)) setSavedItems(parsed.savedItems);
      if (Array.isArray(parsed.pointsLedger)) setPointsLedger(parsed.pointsLedger);
      if (Array.isArray(parsed.currentWeekPapers))
        setCurrentWeekPapers(parsed.currentWeekPapers);
      if (Array.isArray(parsed.previousResearchPapers))
        setPreviousResearchPapers(parsed.previousResearchPapers);
      showToast('Restored progress and lessons from JSON backup!');
    } catch {
      showToast('Invalid JSON backup file.');
    }
  };

  const handleResetAllProgress = async () => {
    const nowKey = getStudyCycleDateKey(new Date(), 4);
    const freshProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      xpPoints: 0,
      streakDays: 0,
      journeyStartDate: nowKey,
      generatedCycles: {},
    };
    setProfile(freshProfile);
    setLessons([]);
    setSavedItems([]);
    setPointsLedger([]);
    setPreviousResearchPapers([]);
    setNewsArticles(INITIAL_NEWS_ARTICLES.map((a) => ({ ...a, isRead: false })));
    setDailyBook({ ...INITIAL_DAILY_BOOK, dateKey: nowKey, isRead: false });
    setDailyFacts(INITIAL_DAILY_FACTS);

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
    try {
      await fetch('/api/reset', { method: 'POST' });
    } catch {
      // Local reset complete
    }
    showToast('Reset all progress to zero. Journey restarted from today!');
  };

  const isExpanded = !desktopSidebarCollapsed || sidebarOpen;

  return (
    <div className="w-full min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-[#0B0C0E] dark:text-zinc-100 relative">
      {/* Clickable Empty-Space Backdrop Overlay when mobile/drawer sidebar is open */}
      {sidebarOpen && (
        <div
          role="presentation"
          data-testid="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden cursor-pointer"
        />
      )}

      {/* Sidebar Navigator Wrapper — Collapse button sits OUTSIDE the right edge of the sidebar when expanded */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-40 border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0E1014] flex flex-col justify-between transition-all duration-200 lg:static lg:shrink-0 relative ${
          sidebarOpen ? 'translate-x-0 w-60 p-4' : '-translate-x-full lg:translate-x-0'
        } ${
          desktopSidebarCollapsed
            ? 'lg:w-16 lg:p-2.5'
            : 'lg:w-60 lg:p-4'
        }`}
      >
        {/* Outside Floating Collapse Button when Expanded (sits outside the right border of the sidebar) */}
        <button
          type="button"
          data-testid="sidebar-collapse-outside-btn"
          onClick={() => {
            if (sidebarOpen) {
              setSidebarOpen(false);
            } else {
              setDesktopSidebarCollapsed((prev) => !prev);
            }
          }}
          aria-label="Collapse sidebar navigation"
          title={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className={`hidden lg:flex items-center justify-center w-7 h-7 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-zinc-500 hover:text-zinc-900 dark:hover:text-white shadow-xs transition cursor-pointer ${
            isExpanded
              ? 'absolute -right-9 top-4 z-50'
              : 'mx-auto mt-1 mb-2'
          }`}
        >
          {isExpanded ? (
            <PanelLeftClose className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Mobile Outside Collapse Button when Mobile Drawer is Open */}
        {sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse mobile sidebar"
            className="lg:hidden absolute -right-10 top-3.5 z-50 w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111317] text-zinc-700 dark:text-zinc-200 flex items-center justify-center shadow-sm cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        <div className="space-y-6">
          {/* ATLAS Brand Identity */}
          {isExpanded && (
            <div className="flex items-center justify-between px-1 pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveNav('dashboard');
                  setSidebarOpen(false);
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold text-sm flex items-center justify-center shrink-0">
                  A
                </div>
                <div>
                  <span className="text-base font-bold tracking-tight block leading-none">
                    ATLAS
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-0.5">
                    IELTS OS
                  </span>
                </div>
              </button>
            </div>
          )}

          {/* 10 Sidebar Navigation Items */}
          <nav aria-label="Main Menu" className="space-y-1">
            {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => {
                    setActiveNav(id);
                    setSidebarOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center ${
                    !isExpanded
                      ? 'justify-center px-2 py-2.5'
                      : 'justify-between px-3 py-2.5'
                  } rounded-lg text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-800/90 dark:text-white font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {isExpanded && <span>{label}</span>}
                  </span>
                  {isExpanded && id === 'saved' && savedItems.length > 0 && (
                    <span className="text-xs font-mono-tabular opacity-75">
                      {savedItems.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Sidebar Footer */}
        {isExpanded && (
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 px-2 space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {profile.cefrLevel} → {profile.targetLevel}
              </span>
              <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                {profile.xpPoints} pts
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area — Clicking empty space collapses open sidebar navigator */}
      <div
        className="flex-1 w-full min-h-screen flex flex-col min-w-0"
        onClick={() => {
          if (sidebarOpen) {
            setSidebarOpen(false);
          }
        }}
      >
        {/* Top Bar (with left padding when sidebar is expanded so outside collapse button has breathing room) */}
        <header
          className={`h-16 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#0E1014]/90 backdrop-blur-xs pr-6 ${
            isExpanded ? 'pl-6 lg:pl-12' : 'px-6'
          } flex items-center justify-between gap-4 sticky top-0 z-20 transition-all`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSidebarOpen((prev) => !prev);
              }}
              aria-label="Toggle navigation drawer"
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.label}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline font-mono-tabular">
                {todayCycleKey}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Live Points Sign */}
            <div
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400"
              data-testid="topbar-points-badge"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{profile.xpPoints} pts</span>
            </div>

            {/* CEFR Level Dropdown + Apply Button */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="top-cefr-selector" className="sr-only">
                Select CEFR Level
              </label>
              <select
                id="top-cefr-selector"
                aria-label="Select CEFR Level"
                value={pendingCefrLevel}
                onChange={(e) => handleTopBarLevelSelect(e.target.value)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="B1">B1</option>
                <option value="B2">B2 → C2</option>
                <option value="C1">C1</option>
                <option value="C2">C2</option>
                <option value="TAKE_PLACEMENT_TEST">Level Test...</option>
              </select>

              <button
                type="button"
                data-testid="topbar-apply-cefr-btn"
                disabled={isGeneratingDailyCycle}
                onClick={() => handleTeachMeDailyCycle(true, pendingCefrLevel)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                Apply
              </button>
            </div>

            {/* Master Daily Generation Button */}
            <button
              type="button"
              data-testid="topbar-teach-me-btn"
              disabled={isGeneratingDailyCycle}
              onClick={() => handleTeachMeDailyCycle(true, pendingCefrLevel)}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {isGeneratingDailyCycle ? '...' : 'Teach Me'}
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

        {/* Scheduled Section Reminder Alert Banner */}
        {activeReminderBanner && (
          <div
            role="alert"
            data-testid="reminder-notification-banner"
            className="bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs px-6 py-2.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>{activeReminderBanner.title}:</strong>{' '}
                {activeReminderBanner.message}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveNav(activeReminderBanner.section);
                  setActiveReminderBanner(null);
                }}
                className="font-semibold underline cursor-pointer"
              >
                Open Section →
              </button>
              <button
                type="button"
                onClick={() => setActiveReminderBanner(null)}
                className="opacity-75 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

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

        {/* Active View Container — Balanced max-w-6xl so expanding/collapsing sidebar doesn't over-stretch cards */}
        <main
          className="flex-1 w-full max-w-6xl mx-auto p-5 sm:p-6 flex flex-col"
          onClick={(e) => {
            if (e.target === e.currentTarget && !desktopSidebarCollapsed) {
              setDesktopSidebarCollapsed(true);
            }
          }}
        >
          {activeNav === 'dashboard' && (
            <DashboardView
              profile={profile}
              lessons={lessons}
              pointsLedger={pointsLedger}
              dailyFacts={dailyFacts}
              onNavigate={(view) => setActiveNav(view as NavSection)}
              onOpenPlacementTest={() => setPlacementTestOpen(true)}
              onTriggerTeachLesson={() => handleTeachMeDailyCycle(true)}
            />
          )}

          {activeNav === 'calendar' && (
            <CalendarView
              profile={profile}
              lessons={lessons}
              onNavigate={(view) => setActiveNav(view as NavSection)}
              onTriggerTeachLesson={() => handleTeachMeDailyCycle(true)}
            />
          )}

          {activeNav === 'academy' && (
            <EnglishAcademyView
              lesson={currentLesson}
              allLessons={lessons}
              showBengali={profile.bengaliHints}
              isGenerating={isGeneratingDailyCycle}
              alreadyGeneratedToday={alreadyGeneratedTodayForCurrentLevel}
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onGenerateLesson={(force) => handleTeachMeDailyCycle(force, profile.cefrLevel)}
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
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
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
              previousBooks={previousBooks}
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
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
              onApplyInterestsAndSync={handleApplyInterestsAndSync}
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
              onApplyLevelAndSync={(lvl) => handleTeachMeDailyCycle(true, lvl)}
              onTriggerManualRefresh={() => handleTeachMeDailyCycle(true, profile.cefrLevel)}
              onTestReminderNotification={(rem) => triggerReminderAlert(rem)}
              onResetAllProgress={handleResetAllProgress}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>
      </div>

      {/* Interactive CEFR Level Placement Test Modal */}
      <PlacementTestModal
        isOpen={placementTestOpen}
        onClose={() => setPlacementTestOpen(false)}
        onApplyLevel={(level) => {
          setPendingCefrLevel(level);
          handleTeachMeDailyCycle(true, level);
        }}
      />
    </div>
  );
}
