export type CefrLevel = 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabItem {
  word: string;
  partOfSpeech: string;
  bengaliMeaning: string;
  cefrTag: string;
  definition: string;
  collocations: string[];
  synonyms: string[];
  examples: string[];
}

export interface GrammarComparisonOption {
  label: string;
  example: string;
  note: string;
}

export interface GrammarRule {
  ruleTitle: string;
  levelTag: string;
  explanation: string;
  structureFormula: string;
  examples: string[];
  comparison: {
    title: string;
    optionA: GrammarComparisonOption;
    optionB: GrammarComparisonOption;
  };
  commonMistake: {
    incorrect: string;
    correct: string;
    explanation: string;
  };
}

export interface AcademicPhrase {
  phrase: string;
  meaning: string;
  bengaliHint: string;
  combinedExample: string;
}

export interface ExerciseItem {
  id: number;
  category: 'VOCAB' | 'GRAMMAR' | 'COMBINED';
  targetRef: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyLesson {
  id: string;
  dateKey: string; // 4:00 AM study cycle date key (YYYY-MM-DD)
  cefrLevel: CefrLevel;
  title: string;
  vocab: VocabItem[];
  grammar: GrammarRule[];
  phrases: AcademicPhrase[];
  exercises: ExerciseItem[];
  scoreCorrect: number | null;
  scoreTotal: number;
  userAnswers?: Record<number, number>;
  vocabCompleted?: boolean;
  grammarCompleted?: boolean;
  completedAt: string | null;
  source: 'ai' | 'curated';
}

export interface NewsArticle {
  id: string;
  dateKey?: string;
  cefrLevel?: CefrLevel;
  topic: string;
  title: string;
  source: string;
  publishedAt: string;
  readTime: string;
  content: string;
  isRead?: boolean;
  vocabUsed: {
    word: string;
    cefrTag: string;
    bengaliMeaning: string;
    contextNote: string;
  }[];
  grammarUsed: {
    ruleTitle: string;
    levelTag: string;
    sentenceUsed: string;
  }[];
}

export interface OneLineBrief {
  id: string;
  regionOrCategory: 'Bangladesh' | 'Global Tech' | 'Geopolitics' | 'Economics' | 'Science';
  headline: string;
  timestamp: string;
}

export interface ResearchPaperItem {
  id: string;
  weekKey: string;
  topic: string;
  title: string;
  authors: string;
  publishedDate: string;
  pdfUrl: string;
  abstractUrl: string;
  isWildcard: boolean;
  executiveSummary: string;
  keyFindings: string[];
  methodologyNote: string;
  academicVocab: {
    word: string;
    meaning: string;
    bengali: string;
  }[];
  isRead: boolean;
}

export interface BookWisdomItem {
  id: string;
  dateKey: string;
  bookTitle: string;
  bookAuthor: string;
  category: 'Wealth & High-Agency' | 'Cognitive Mastery' | 'Survival & Resilience' | 'Strategic Thinking';
  quote: string;
  quoteAuthor: string;
  coreThesis: string;
  mentalModels: {
    title: string;
    explanation: string;
  }[];
  survivalAndMoneyPrinciple: string;
  isRead?: boolean;
}

export interface SavedItem {
  id: string;
  type: 'VOCAB' | 'GRAMMAR' | 'ARTICLE' | 'PAPER' | 'BOOK';
  title: string;
  subtitle: string;
  tag: string;
  content: string;
  savedAt: string;
}

export interface DomainInterests {
  academy: string[];
  news: string[];
  research: string[];
  books: string[];
  customNote: string;
}

export type PointTaskType =
  | 'READ_VOCAB'
  | 'READ_GRAMMAR'
  | 'COMPLETE_EXERCISES'
  | 'READ_NEWS'
  | 'READ_RESEARCH'
  | 'READ_BOOK'
  | 'SENTENCE_DRILL';

export interface PointEvent {
  id: string;
  taskKey: string; // unique per cycle/item so points aren't duplicated
  taskType: PointTaskType;
  label: string;
  points: number;
  dateKey: string;
  timestamp: string;
}

export interface UserProfile {
  cefrLevel: CefrLevel;
  targetLevel: CefrLevel;
  xpPoints: number;
  streakDays: number;
  bengaliHints: boolean;
  interests: string[]; // Legacy shortcut synced with domainInterests.news
  domainInterests: DomainInterests;
  researchDayOfWeek: number; // 0=Sun, 1=Mon, 2=Tue...
  researchHour: number; // 0-23
  unlockResearchEarly: boolean;
  generatedCycles: Record<string, string>; // key: `${dateKey}_${cefrLevel}`, value: ISO timestamp
}

export interface PlacementQuestion {
  id: number;
  bandWeight: number; // 1 = B1, 2 = B2, 3 = C1, 4 = C2
  cefrTag: CefrLevel;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const POINT_VALUES: Record<PointTaskType, number> = {
  READ_VOCAB: 25,
  READ_GRAMMAR: 25,
  COMPLETE_EXERCISES: 50,
  READ_NEWS: 15,
  READ_RESEARCH: 40,
  READ_BOOK: 20,
  SENTENCE_DRILL: 15,
};

/**
 * 4:00 AM Daily Refresh Boundary Calculation:
 * A study day runs from 4:00 AM to 3:59:59 AM the next calendar day.
 * Before 04:00 local time, the active study dateKey belongs to the previous calendar day.
 */
export function getStudyCycleDateKey(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() - 4 * 60 * 60 * 1000);
  const year = shifted.getFullYear();
  const month = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekKey(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() - 4 * 60 * 60 * 1000);
  const startOfYear = new Date(shifted.getFullYear(), 0, 1);
  const days = Math.floor((shifted.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const weekNum = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `${shifted.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export function getNext4AmRefreshInfo(now: Date = new Date()): {
  hoursRemaining: number;
  minutesRemaining: number;
  label: string;
} {
  const next4Am = new Date(now);
  next4Am.setHours(4, 0, 0, 0);
  if (now >= next4Am) {
    next4Am.setDate(next4Am.getDate() + 1);
  }
  const diffMs = Math.max(0, next4Am.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hoursRemaining = Math.floor(totalMinutes / 60);
  const minutesRemaining = totalMinutes % 60;
  return {
    hoursRemaining,
    minutesRemaining,
    label: `Refreshes at 4:00 AM (in ${hoursRemaining}h ${minutesRemaining}m)`,
  };
}

/**
 * Award points idempotently for completing study tasks (reading vocab, grammar, exercise, news, research, book)
 */
export function awardTaskPoints(
  existingLedger: PointEvent[],
  currentXp: number,
  params: {
    taskKey: string;
    taskType: PointTaskType;
    label: string;
    dateKey: string;
    bonusPoints?: number;
  }
): {
  alreadyAwarded: boolean;
  pointsAwarded: number;
  newXp: number;
  updatedLedger: PointEvent[];
} {
  const exists = existingLedger.some((e) => e.taskKey === params.taskKey);
  if (exists) {
    return {
      alreadyAwarded: true,
      pointsAwarded: 0,
      newXp: currentXp,
      updatedLedger: existingLedger,
    };
  }

  const base = POINT_VALUES[params.taskType] || 15;
  const pointsAwarded = base + (params.bonusPoints || 0);
  const newEvent: PointEvent = {
    id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    taskKey: params.taskKey,
    taskType: params.taskType,
    label: params.label,
    points: pointsAwarded,
    dateKey: params.dateKey,
    timestamp: new Date().toISOString(),
  };

  // Keep ledger memory-efficient (cap at 150 most recent events)
  const updatedLedger = [newEvent, ...existingLedger].slice(0, 150);

  return {
    alreadyAwarded: false,
    pointsAwarded,
    newXp: currentXp + pointsAwarded,
    updatedLedger,
  };
}

/**
 * Memory-efficient rotation of weekly research papers:
 * Strictly keeps at most 2 papers for the active week in `currentWeekPapers`,
 * and moves older weeks' papers into `previousResearchPapers` without duplicates.
 */
export function organizeWeeklyResearchPapers(
  currentPapers: ResearchPaperItem[],
  previousPapers: ResearchPaperItem[],
  incomingPapers: ResearchPaperItem[],
  activeWeekKey: string
): {
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
} {
  const allCombined = [...incomingPapers, ...currentPapers];
  const forCurrentWeek = allCombined
    .filter((p) => p.weekKey === activeWeekKey)
    .slice(0, 2);

  const overflowOrOlder = allCombined.filter(
    (p) => !forCurrentWeek.some((curr) => curr.id === p.id || curr.title === p.title)
  );

  const archiveMap = new Map<string, ResearchPaperItem>();
  [...overflowOrOlder, ...previousPapers].forEach((p) => {
    if (!forCurrentWeek.some((c) => c.title === p.title)) {
      archiveMap.set(p.title, p);
    }
  });

  return {
    currentWeekPapers: forCurrentWeek,
    previousResearchPapers: Array.from(archiveMap.values()).slice(0, 30),
  };
}

// Pure calculation: Level progression ring metrics
export function calculateLevelProgress(
  cefrLevel: CefrLevel,
  xpPoints: number,
  completedLessonsCount: number
): {
  currentLevel: CefrLevel;
  nextLevel: CefrLevel;
  bridgeLabel: string;
  percent: number;
  ieltsBandEstimate: string;
  xpCurrent: number;
  xpTarget: number;
  lessonsRemaining: number;
  tierTitle: string;
} {
  const nextMap: Record<CefrLevel, CefrLevel> = {
    B1: 'B2',
    B2: 'C2',
    C1: 'C2',
    C2: 'C2',
  };

  const bridgeMap: Record<CefrLevel, string> = {
    B1: 'B1 → B2 Foundation Bridge',
    B2: 'B2 → C2 Accelerated Bridge',
    C1: 'C1 → C2 Mastery Bridge',
    C2: 'C2 Academic Mastery (IELTS 9.0)',
  };

  const bandMap: Record<CefrLevel, string> = {
    B1: 'IELTS Band 5.5 – 6.5',
    B2: 'IELTS Band 7.0 – 8.0 (C2 Stretch)',
    C1: 'IELTS Band 8.0 – 8.5',
    C2: 'IELTS Band 8.5 – 9.0',
  };

  const xpTarget = 1200;
  const clampedXp = Math.max(0, xpPoints);
  const percent = Math.min(100, Math.round((clampedXp / xpTarget) * 100));
  const lessonsRemaining = Math.max(1, Math.ceil(Math.max(0, xpTarget - clampedXp) / 85));

  const tierTitle =
    clampedXp >= 1000
      ? 'C2 Scholar Laureate'
      : clampedXp >= 700
      ? 'Band 8.0+ Synthesist'
      : clampedXp >= 400
      ? 'Academic Analyst'
      : 'IELTS Initiate';

  return {
    currentLevel: cefrLevel,
    nextLevel: nextMap[cefrLevel],
    bridgeLabel: bridgeMap[cefrLevel],
    percent,
    ieltsBandEstimate: bandMap[cefrLevel],
    xpCurrent: clampedXp,
    xpTarget,
    lessonsRemaining,
    tierTitle,
  };
}

// Pure calculation: Grade exercises and extract weak concepts for Spaced Repetition
export function gradeExercises(
  exercises: ExerciseItem[],
  answers: Record<number, number>
): {
  scoreCorrect: number;
  scoreTotal: number;
  accuracyPercent: number;
  missedTargets: string[];
  xpEarned: number;
} {
  if (!exercises.length) {
    return { scoreCorrect: 0, scoreTotal: 0, accuracyPercent: 0, missedTargets: [], xpEarned: 0 };
  }
  let scoreCorrect = 0;
  const missedTargets: string[] = [];

  exercises.forEach((ex, index) => {
    const picked = answers[index];
    if (picked === ex.correctIndex) {
      scoreCorrect += 1;
    } else {
      missedTargets.push(ex.targetRef);
    }
  });

  const scoreTotal = exercises.length;
  const accuracyPercent = Math.round((scoreCorrect / scoreTotal) * 100);
  const xpEarned = POINT_VALUES.COMPLETE_EXERCISES + scoreCorrect * 5;

  return {
    scoreCorrect,
    scoreTotal,
    accuracyPercent,
    missedTargets,
    xpEarned,
  };
}

// Pure calculation: CEFR adaptive placement test evaluator
export function evaluatePlacementTest(
  questions: PlacementQuestion[],
  answers: Record<number, number>
): {
  recommendedLevel: CefrLevel;
  estimatedIeltsBand: string;
  totalCorrect: number;
  totalQuestions: number;
  weightedScorePercent: number;
  diagnosis: string;
} {
  let totalCorrect = 0;
  let weightedEarned = 0;
  let weightedMax = 0;

  questions.forEach((q, idx) => {
    weightedMax += q.bandWeight;
    if (answers[idx] === q.correctIndex) {
      totalCorrect += 1;
      weightedEarned += q.bandWeight;
    }
  });

  const weightedScorePercent =
    weightedMax > 0 ? Math.round((weightedEarned / weightedMax) * 100) : 0;

  let recommendedLevel: CefrLevel = 'B2';
  let estimatedIeltsBand = 'Band 7.0';
  let diagnosis =
    'Strong B2 core with emerging academic control. ATLAS has configured your curriculum for the B2 + C2 Bridge.';

  if (weightedScorePercent >= 86) {
    recommendedLevel = 'C2';
    estimatedIeltsBand = 'Band 8.5 – 9.0';
    diagnosis =
      'Near-native lexical precision and C2 syntactic mastery. Your curriculum focuses on Band 9 stylistic nuance.';
  } else if (weightedScorePercent >= 68) {
    recommendedLevel = 'C1';
    estimatedIeltsBand = 'Band 7.5 – 8.0';
    diagnosis =
      'Advanced operational proficiency. ATLAS will pair C1 consolidation with high-density C2 idiomatic structures.';
  } else if (weightedScorePercent >= 42) {
    recommendedLevel = 'B2';
    estimatedIeltsBand = 'Band 6.5 – 7.5';
    diagnosis =
      'Solid upper-intermediate foundation. ATLAS activates the B2 + C2 Combined Bridge to accelerate your jump to Band 8+.';
  } else {
    recommendedLevel = 'B1';
    estimatedIeltsBand = 'Band 5.5 – 6.0';
    diagnosis =
      'Developing academic fluency. ATLAS starts with high-yield B1/B2 structural accuracy and core collocations.';
  }

  return {
    recommendedLevel,
    estimatedIeltsBand,
    totalCorrect,
    totalQuestions: questions.length,
    weightedScorePercent,
    diagnosis,
  };
}

// Pure calculation: Weekly (7-day) and Monthly (30-day) Spaced Repetition Review Builder
export function buildSpacedRepetitionReview(
  lessons: DailyLesson[],
  mode: 'weekly' | 'monthly'
): {
  mode: 'weekly' | 'monthly';
  windowDays: number;
  lessonsIncluded: number;
  vocabPool: VocabItem[];
  grammarPool: GrammarRule[];
  reviewExercises: ExerciseItem[];
} {
  const windowDays = mode === 'weekly' ? 7 : 30;
  const sorted = [...lessons].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const slice = sorted.slice(0, windowDays);

  const seenVocab = new Set<string>();
  const vocabPool: VocabItem[] = [];
  const seenGrammar = new Set<string>();
  const grammarPool: GrammarRule[] = [];
  const reviewExercises: ExerciseItem[] = [];

  slice.forEach((lesson) => {
    lesson.vocab.forEach((v) => {
      if (!seenVocab.has(v.word.toLowerCase())) {
        seenVocab.add(v.word.toLowerCase());
        vocabPool.push(v);
      }
    });
    lesson.grammar.forEach((g) => {
      if (!seenGrammar.has(g.ruleTitle.toLowerCase())) {
        seenGrammar.add(g.ruleTitle.toLowerCase());
        grammarPool.push(g);
      }
    });
    lesson.exercises.forEach((ex) => {
      if (reviewExercises.length < (mode === 'weekly' ? 12 : 20)) {
        reviewExercises.push({
          ...ex,
          id: reviewExercises.length + 1,
        });
      }
    });
  });

  return {
    mode,
    windowDays,
    lessonsIncluded: slice.length,
    vocabPool,
    grammarPool,
    reviewExercises,
  };
}

// Pure calculation: Time-Managed Weekly Research Scheduler check
export function checkResearchSchedule(
  scheduledDayOfWeek: number,
  scheduledHour: number,
  currentDate: Date,
  manualOverride: boolean
): {
  isUnlocked: boolean;
  scheduleDescription: string;
  nextWindowLabel: string;
} {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[scheduledDayOfWeek] || 'Tuesday';
  const formattedHour =
    scheduledHour === 0
      ? '12:00 AM'
      : scheduledHour < 12
      ? `${scheduledHour}:00 AM`
      : scheduledHour === 12
      ? '12:00 PM'
      : `${scheduledHour - 12}:00 PM`;

  const scheduleDescription = `Every ${dayName} at ${formattedHour}`;
  const currentDay = currentDate.getDay();
  const currentHour = currentDate.getHours();

  const naturalUnlock =
    currentDay === scheduledDayOfWeek
      ? currentHour >= scheduledHour
      : currentDay > scheduledDayOfWeek;

  const isUnlocked = manualOverride || naturalUnlock;

  return {
    isUnlocked,
    scheduleDescription,
    nextWindowLabel: isUnlocked
      ? `Unlocked for this week (${scheduleDescription} window)`
      : `Scheduled for ${dayName} at ${formattedHour}`,
  };
}
