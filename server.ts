import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  DEFAULT_USER_PROFILE,
  HISTORICAL_LESSONS,
  INITIAL_NEWS_ARTICLES,
  INITIAL_ONE_LINE_BRIEFS,
  INITIAL_CURRENT_WEEK_PAPERS,
  INITIAL_PREVIOUS_PAPERS,
  INITIAL_DAILY_BOOK,
  INITIAL_DAILY_FACTS,
  INITIAL_SAVED_ITEMS,
  INITIAL_POINTS_LEDGER,
  getSeedLessonForLevel,
  generateDynamicSeedEcosystem,
} from './src/lib/seedData.ts';
import {
  getStudyCycleDateKey,
  getCurrentWeekKey,
  awardTaskPoints,
  organizeWeeklyResearchPapers,
  aggregateLessonsForDate,
  applyCurrentVocabToNewsArticles,
  type CefrLevel,
  type DailyLesson,
  type NewsArticle,
  type OneLineBrief,
  type ResearchPaperItem,
  type BookWisdomItem,
  type DailyFact,
  type SavedItem,
  type UserProfile,
  type PointEvent,
  type PointTaskType,
  type DomainInterests,
  type VocabItem,
  type GrammarRule,
} from './src/lib/atlasEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'atlas-store.json');

interface AtlasStore {
  activeCycleDateKey: string;
  activeWeekKey: string;
  syncCounter?: number;
  profile: UserProfile;
  lessons: DailyLesson[]; // Permanent history of all generated vocab, grammar & exercise batches (2 syncs/day = 10 vocab saved)
  newsArticles: NewsArticle[]; // Today's synced news articles (latest sync + previous syncs today)
  oneLineBriefs: OneLineBrief[];
  currentWeekPapers: ResearchPaperItem[]; // Strictly 2 active papers
  previousResearchPapers: ResearchPaperItem[]; // Archive of previous research papers
  dailyBook: BookWisdomItem; // Latest synced book today
  previousBooks?: BookWisdomItem[]; // Previous synced books today
  dailyFacts?: DailyFact[]; // Today's synced facts (3 per sync)
  savedItems: SavedItem[];
  pointsLedger: PointEvent[];
}

function enforceCycleAndMemoryEfficiency(store: AtlasStore): AtlasStore {
  const refreshHour = store?.profile?.dailyRefreshHour ?? 4;
  const nowDateKey = getStudyCycleDateKey(new Date(), refreshHour);
  const nowWeekKey = getCurrentWeekKey(new Date(), refreshHour);
  let dirty = false;

  // Ensure new fields exist if migrating from older store version
  if (!store.profile.domainInterests) {
    store.profile.domainInterests = { ...DEFAULT_USER_PROFILE.domainInterests };
    dirty = true;
  }
  if (!store.profile.generatedCycles) {
    store.profile.generatedCycles = {};
    dirty = true;
  }
  if (!store.profile.journeyStartDate) {
    store.profile.journeyStartDate = nowDateKey;
    dirty = true;
  }
  if (typeof store.profile.dailyRefreshHour !== 'number') {
    store.profile.dailyRefreshHour = 4;
    dirty = true;
  }
  if (typeof store.profile.allowManualRefresh !== 'boolean') {
    store.profile.allowManualRefresh = false;
    dirty = true;
  }
  if (typeof store.syncCounter !== 'number') {
    store.syncCounter = store.lessons?.length || 0;
    dirty = true;
  }
  if (!Array.isArray(store.profile.reminders) || store.profile.reminders.length === 0) {
    store.profile.reminders = [...DEFAULT_USER_PROFILE.reminders];
    dirty = true;
  }
  if (!Array.isArray(store.pointsLedger)) {
    store.pointsLedger = [...INITIAL_POINTS_LEDGER];
    dirty = true;
  }
  if (!Array.isArray(store.currentWeekPapers)) {
    store.currentWeekPapers = [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2);
    dirty = true;
  }
  if (!Array.isArray(store.previousResearchPapers)) {
    store.previousResearchPapers = [...INITIAL_PREVIOUS_PAPERS];
    dirty = true;
  }
  if (!store.dailyBook) {
    store.dailyBook = { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey };
    dirty = true;
  }
  if (!Array.isArray(store.previousBooks)) {
    store.previousBooks = [];
    dirty = true;
  }
  if (!Array.isArray(store.dailyFacts) || store.dailyFacts.length === 0) {
    store.dailyFacts = [...INITIAL_DAILY_FACTS];
    dirty = true;
  }

  // 1. Automatic Daily Rollover at configured refreshHour (4:00 AM default or user's chosen time):
  // Automatically generates and readies the new day's lesson, vocab, grammar, exercises, news, book, and facts even without pressing Teach Me!
  if (store.activeCycleDateKey !== nowDateKey) {
    store.activeCycleDateKey = nowDateKey;
    store.syncCounter = (store.syncCounter || 0) + 1;
    const avoidLeadWords = store.lessons
      .slice(0, 3)
      .map((l) => l.vocab?.[0]?.word)
      .filter((w): w is string => Boolean(w));

    const autoBundle = generateDynamicSeedEcosystem(
      store.profile.cefrLevel,
      nowDateKey,
      nowWeekKey,
      store.syncCounter,
      avoidLeadWords,
      store.profile.domainInterests
    );

    const hasTodayLesson = store.lessons.some(
      (l) => l.dateKey === nowDateKey && l.cefrLevel === store.profile.cefrLevel
    );
    if (!hasTodayLesson) {
      store.lessons.unshift(autoBundle.lesson);
    }

    store.newsArticles = autoBundle.newsArticles;
    store.oneLineBriefs = autoBundle.oneLineBriefs;
    store.dailyBook = autoBundle.dailyBook;
    store.previousBooks = [];
    store.dailyFacts = autoBundle.dailyFacts;

    // Prune generatedCycles keys from older days and record automatic daily generation
    const freshCycles: Record<string, string> = {
      [`${nowDateKey}_${store.profile.cefrLevel}`]: new Date().toISOString(),
    };
    Object.entries(store.profile.generatedCycles).forEach(([k, v]) => {
      if (k.startsWith(nowDateKey)) {
        freshCycles[k] = v;
      }
    });
    store.profile.generatedCycles = freshCycles;
    dirty = true;
  }

  // 2. Weekly Research Rollover: Strictly 2 papers in current week, move older papers to previousResearchPapers
  if (store.activeWeekKey !== nowWeekKey || store.currentWeekPapers.length > 2) {
    store.activeWeekKey = nowWeekKey;
    const organized = organizeWeeklyResearchPapers(
      store.currentWeekPapers,
      store.previousResearchPapers,
      [],
      nowWeekKey
    );
    store.currentWeekPapers =
      organized.currentWeekPapers.length > 0
        ? organized.currentWeekPapers.slice(0, 2)
        : INITIAL_CURRENT_WEEK_PAPERS.map((p) => ({ ...p, weekKey: nowWeekKey })).slice(0, 2);
    store.previousResearchPapers = organized.previousResearchPapers;
    dirty = true;
  }

  // 3. Memory Compaction: Keep lessons compact, max 60 past lessons
  if (store.lessons.length > 60) {
    store.lessons = store.lessons.slice(0, 60);
    dirty = true;
  }

  if (dirty) {
    saveStore(store);
  }
  return store;
}

function loadStore(): AtlasStore {
  const nowDateKey = getStudyCycleDateKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4);
  const nowWeekKey = getCurrentWeekKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as AtlasStore;
      if (parsed && parsed.profile && Array.isArray(parsed.lessons)) {
        return enforceCycleAndMemoryEfficiency(parsed);
      }
    }
  } catch (err) {
    console.warn('Initializing fresh local store:', err);
  }

  const initial: AtlasStore = {
    activeCycleDateKey: nowDateKey,
    activeWeekKey: nowWeekKey,
    profile: { ...DEFAULT_USER_PROFILE },
    lessons: [...HISTORICAL_LESSONS],
    newsArticles: [...INITIAL_NEWS_ARTICLES],
    oneLineBriefs: [...INITIAL_ONE_LINE_BRIEFS],
    currentWeekPapers: [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2),
    previousResearchPapers: [...INITIAL_PREVIOUS_PAPERS],
    dailyBook: { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey },
    savedItems: [...INITIAL_SAVED_ITEMS],
    pointsLedger: [...INITIAL_POINTS_LEDGER],
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: AtlasStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    // Compact JSON serialization for memory efficiency
    fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf-8');
  } catch (err) {
    console.error('Failed to write store:', err);
  }
}

function getStorageStats(store: AtlasStore) {
  let sizeBytes = 0;
  try {
    if (fs.existsSync(STORE_PATH)) {
      sizeBytes = fs.statSync(STORE_PATH).size;
    } else {
      sizeBytes = Buffer.byteLength(JSON.stringify(store), 'utf-8');
    }
  } catch {
    sizeBytes = Buffer.byteLength(JSON.stringify(store), 'utf-8');
  }
  return {
    sizeKb: Number((sizeBytes / 1024).toFixed(1)),
    permanentLessonsCount: store.lessons.length,
    savedItemsCount: store.savedItems.length,
    currentWeekPapersCount: store.currentWeekPapers.length,
    previousResearchCount: store.previousResearchPapers.length,
    ephemeralNewsCount: store.newsArticles.length,
    activeCycleDateKey: store.activeCycleDateKey,
    activeWeekKey: store.activeWeekKey,
  };
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLevelInstruction(level: CefrLevel): string {
  if (level === 'B2') {
    return 'Target CEFR B2 transitioning to C2 (IELTS Band 7.5–8.5 Combined Bridge): Combine 2–3 B2 items and 2–3 C1/C2 stretch items across vocabulary, grammar rules, and exercises.';
  }
  if (level === 'C1') {
    return 'Target CEFR C1 transitioning to C2 (IELTS Band 8.0–9.0): Focus on C1 academic precision paired with C2 syntactic nuance.';
  }
  if (level === 'C2') {
    return 'Target CEFR C2 Mastery (IELTS Band 9.0): Focus on high-level scholarly, literary, and analytical precision.';
  }
  return 'Target CEFR B1 transitioning to B2 (IELTS Band 6.0–7.0): Focus on solid academic foundations and clear structural control.';
}

async function fetchTwoArxivPapersForTopics(
  topics: string[],
  weekKey: string
): Promise<ResearchPaperItem[]> {
  try {
    const primaryTopic = topics[0] || 'AI agent sandbox safety';
    const secondaryTopic = topics[1] || 'mathematics theorem proving';
    const searchQ = encodeURIComponent(`all:"${primaryTopic}" OR all:"${secondaryTopic}"`);
    const arxivUrl = `https://export.arxiv.org/api/query?search_query=${searchQ}&sortBy=submittedDate&sortOrder=descending&max_results=2`;
    const resp = await fetch(arxivUrl);
    const xml = await resp.text();

    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .slice(0, 2)
      .map((m, idx) => {
        const block = m[1];
        const title =
          block.match(/<title>([\s\S]*?)<\/title>/)?.[1].replace(/\s+/g, ' ').trim() ||
          `Frontier Paper on ${idx === 0 ? primaryTopic : secondaryTopic}`;
        const absUrl =
          block.match(/<id>([\s\S]*?)<\/id>/)?.[1].trim() || 'https://arxiv.org/abs/2412.04984';
        const pdfUrl = absUrl.replace('/abs/', '/pdf/') + '.pdf';
        const summary =
          block.match(/<summary>([\s\S]*?)<\/summary>/)?.[1].replace(/\s+/g, ' ').trim() || '';
        const authors = [...block.matchAll(/<name>([\s\S]*?)<\/name>/g)]
          .map((a) => a[1].trim())
          .slice(0, 4)
          .join(', ');

        const paper: ResearchPaperItem = {
          id: `arxiv-${weekKey}-${idx + 1}`,
          weekKey,
          topic: idx === 0 ? primaryTopic : secondaryTopic,
          title,
          authors: authors || 'arXiv Research Collective',
          publishedDate: `Weekly Slot #${idx + 1} of 2`,
          pdfUrl,
          abstractUrl: absUrl,
          isWildcard:
            title.toLowerCase().includes('sandbox') ||
            title.toLowerCase().includes('agent') ||
            idx === 0,
          executiveSummary: summary.slice(0, 500) + (summary.length > 500 ? '...' : ''),
          keyFindings: [
            'Direct PDF and abstract indexed from official arXiv repository for your weekly 2-paper quota.',
            'Selected based on your custom Research Interests profile.',
          ],
          methodologyNote: 'Empirical & theoretical pre-print retrieved via arXiv API.',
          academicVocab: [
            { word: 'Empirical', meaning: 'Verifiable by observation or experiment.', bengali: 'অভিজ্ঞতালব্ধ' },
            { word: 'Formalism', meaning: 'Strict adherence to symbolic and mathematical rules.', bengali: 'আনুষ্ঠানিক কাঠামো' },
          ],
          isRead: false,
        };
        return paper;
      });

    return entries;
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  let store = loadStore();

  // 1. Get complete application state (automatically enforces 4:00 AM daily cycle & memory pruning)
  app.get('/api/state', (_req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    res.json({
      ...store,
      storageStats: getStorageStats(store),
    });
  });

  // 2. Update user profile & domain interests
  app.post('/api/profile', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const updates = req.body as Partial<UserProfile>;
    store.profile = {
      ...store.profile,
      ...updates,
      domainInterests: updates.domainInterests
        ? { ...store.profile.domainInterests, ...updates.domainInterests }
        : store.profile.domainInterests,
    };
    if (updates.domainInterests?.news) {
      store.profile.interests = updates.domainInterests.news;
    } else if (updates.interests) {
      store.profile.domainInterests.news = updates.interests;
    }
    saveStore(store);
    res.json({
      profile: store.profile,
      storageStats: getStorageStats(store),
    });
  });

  // 3. MASTER "Teach Me Today's Lesson" Daily Cycle Endpoint:
  // Brings ALL LLM-assisted data (5 Vocab, 5 Grammar, 10 Exercises, Rewritten News, Daily Book Knowledge, & Weekly 2 Research Papers)
  // Once per day (4:00 AM boundary) for every CEFR level!
  app.post('/api/daily-cycle/teach-me', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      cefrLevel = store.profile.cefrLevel,
      forceRegenerate = false,
      batchMode = 'sync',
      currentDisplayedWord,
      avoidLeadWords: clientAvoidWords,
      domainInterests: incomingInterests,
      dateKey: clientDateKey,
      dailyRefreshHour: clientRefreshHour,
    } = req.body as {
      cefrLevel?: CefrLevel;
      forceRegenerate?: boolean;
      batchMode?: 'sync' | 'more';
      currentDisplayedWord?: string;
      avoidLeadWords?: string[];
      domainInterests?: DomainInterests;
      dateKey?: string;
      dailyRefreshHour?: number;
    };

    if (typeof clientRefreshHour === 'number') {
      store.profile.dailyRefreshHour = clientRefreshHour;
    }
    const dateKey = clientDateKey || store.activeCycleDateKey;
    store.activeCycleDateKey = dateKey;
    const weekKey = store.activeWeekKey;
    const cycleKey = `${dateKey}_${cefrLevel}`;

    store.profile.cefrLevel = cefrLevel;
    if (incomingInterests) {
      store.profile.domainInterests = {
        ...store.profile.domainInterests,
        ...incomingInterests,
      };
      if (Array.isArray(incomingInterests.news) && incomingInterests.news.length > 0) {
        store.profile.interests = incomingInterests.news;
      }
    }

    const existingLessonsTodayForLevel = store.lessons.filter(
      (l) => l.dateKey === dateKey && l.cefrLevel === cefrLevel
    );
    const totalLessonsToday = store.lessons.filter((l) => l.dateKey === dateKey).length;
    const alreadyGeneratedForLevelToday =
      Boolean(store.profile.generatedCycles[cycleKey]) && existingLessonsTodayForLevel.length > 0;
    const canForceRefresh = Boolean(forceRegenerate || store.profile.allowManualRefresh);

    if (alreadyGeneratedForLevelToday && !canForceRefresh) {
      return res.json({
        alreadyGeneratedToday: true,
        cycleKey,
        dateKey,
        cefrLevel,
        lesson: existingLessonsTodayForLevel[0],
        lessons: store.lessons,
        newsArticles: store.newsArticles,
        oneLineBriefs: store.oneLineBriefs,
        dailyBook: store.dailyBook,
        previousBooks: store.previousBooks || [],
        dailyFacts: store.dailyFacts || INITIAL_DAILY_FACTS,
        currentWeekPapers: store.currentWeekPapers,
        previousResearchPapers: store.previousResearchPapers,
        profile: store.profile,
        storageStats: getStorageStats(store),
        notice: `Synced ${cefrLevel}. Enable Manual in Settings to generate another batch.`,
      });
    }

    store.syncCounter = (store.syncCounter || 0) + 1;
    const syncBatchIndex = store.syncCounter;
    const avoidLeadWords = Array.from(
      new Set(
        [
          ...(Array.isArray(clientAvoidWords) ? clientAvoidWords : []),
          currentDisplayedWord,
          ...store.lessons.slice(0, 4).flatMap((l) => l.vocab.map((v) => v.word)),
        ].filter((w): w is string => Boolean(w))
      )
    );

    const ai = getGenAIClient();
    const di: DomainInterests =
      store.profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests;

    const applyLocalSeedSync = () => {
      const bundle = generateDynamicSeedEcosystem(
        cefrLevel,
        dateKey,
        weekKey,
        syncBatchIndex,
        avoidLeadWords,
        di,
        batchMode
      );

      // 1. Prepend new lesson with batchMode ('sync' replaces active and pushes old to earlier; 'more' adds +5 to active)
      store.lessons.unshift(bundle.lesson);

      // 2. Update news articles
      if (batchMode === 'more') {
        store.newsArticles = [...store.newsArticles, ...bundle.newsArticles].slice(0, 15);
      } else {
        store.newsArticles = bundle.newsArticles;
      }
      store.oneLineBriefs = bundle.oneLineBriefs;

      // 3. Set new daily book and push old daily book to previousBooks if syncing again
      if (totalLessonsToday > 0 && store.dailyBook && batchMode === 'sync') {
        store.previousBooks = [
          store.dailyBook,
          ...(store.previousBooks || []).filter((b) => b.bookTitle !== store.dailyBook.bookTitle),
        ].slice(0, 10);
      }
      store.dailyBook = bundle.dailyBook;

      // 4. Update daily facts
      if (batchMode === 'more') {
        store.dailyFacts = [...(store.dailyFacts || []), ...bundle.dailyFacts].slice(0, 15);
      } else {
        store.dailyFacts = bundle.dailyFacts;
      }

      // 5. Rotate research papers on manual refresh / multi-sync
      if (totalLessonsToday > 0 || incomingInterests) {
        const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
        const uniqueArchive = Array.from(
          new Map(archived.map((item) => [item.title, item])).values()
        ).slice(0, 30);
        store.currentWeekPapers = bundle.researchPapers.slice(0, 2);
        store.previousResearchPapers = uniqueArchive.filter(
          (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
        );
      }

      if (store.profile.streakDays === 0) {
        store.profile.streakDays = 1;
      }
      store.profile.generatedCycles[cycleKey] = new Date().toISOString();
      saveStore(store);

      const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, cefrLevel);

      return {
        alreadyGeneratedToday: false,
        cycleKey,
        dateKey,
        cefrLevel,
        lesson: bundle.lesson,
        lessons: store.lessons,
        newsArticles: store.newsArticles,
        oneLineBriefs: store.oneLineBriefs,
        dailyBook: store.dailyBook,
        previousBooks: store.previousBooks || [],
        dailyFacts: store.dailyFacts,
        currentWeekPapers: store.currentWeekPapers,
        previousResearchPapers: store.previousResearchPapers,
        profile: store.profile,
        storageStats: getStorageStats(store),
        notice:
          batchMode === 'more'
            ? `Added +5 More ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab saved in Calendar).`
            : `Synced 5 new ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab · ${dayAgg.earlierVocab.length} in collapsed Earlier Data).`,
      };
    };

    if (!ai) {
      return res.json(applyLocalSeedSync());
    }

    try {
      const previousWords = store.lessons
        .slice(0, 14)
        .flatMap((l) => l.vocab.map((v) => v.word));
      const yesterdayLesson = store.lessons.find((l) => l.dateKey !== dateKey);
      const yesterdayVocab = yesterdayLesson
        ? yesterdayLesson.vocab.map((v) => v.word).join(', ')
        : 'Empirical, Proliferate, Ostensibly, Resilient, Conundrum';

      const prompt = `You are ATLAS, an elite IELTS & Knowledge OS engine.
Study Cycle Date (4:00 AM boundary): ${dateKey}.
Target Level: ${getLevelInstruction(cefrLevel)}

User's Custom Interests across domains:
- English Academy Themes: ${di.academy.join(', ')}
- News Topics: ${di.news.join(', ')}
- Research Topics: ${di.research.join(', ')}
- Books & Mental Model Themes: ${di.books.join(', ')}
- Custom Focus Note: ${di.customNote}

Avoid repeating these recent vocabulary words: ${previousWords.slice(0, 25).join(', ')}.
Yesterday's learned words (blend with today's new words in the News section): ${yesterdayVocab}.

Generate TODAY'S COMPLETE DAILY ECOSYSTEM in one structured JSON response:
1. "lesson":
   - "title": Crisp academic theme title
   - "vocab": Exactly 5 vocabulary items (word, partOfSpeech, bengaliMeaning, cefrTag, definition, 3 collocations, 4 synonyms, 2 academic examples tailored to user's Academy interests)
   - "grammar": Exactly 5 grammar rules (ruleTitle, levelTag, explanation, structureFormula, 3 examples, comparison: { title, optionA: {label, example, note}, optionB: {label, example, note} }, commonMistake: { incorrect, correct, explanation })
   - "phrases": Exactly 3 IELTS academic idioms/phrases (phrase, meaning, bengaliHint, combinedExample)
   - "exercises": Exactly 10 multiple-choice exercises testing today's 5 vocab and 5 grammar rules (id 1-10, category "VOCAB"|"GRAMMAR"|"COMBINED", targetRef, question, 4 options, correctIndex 0-3, explanation)
2. "newsArticles":
   - 3 concise, zero-fluff news articles (110-145 words each) matching the user's News Topics (${di.news.join(', ')}).
   - Naturally weave 2-4 of today's & yesterday's vocabulary words and 1-2 grammar rules into each article without forcing all into one article. Wrap used target words/phrases in **bold**.
   - Include "vocabUsed" and "grammarUsed" review arrays at the bottom of each article.
3. "oneLineBriefs":
   - 5 strictly ONE-LINE knowledge briefs (max 18 words each) for Bangladesh and outside-topic global developments.
4. "dailyBook":
   - Today's book synthesis matching user's Book Interests (${di.books.join(', ')}): bookTitle, bookAuthor, category ("Wealth & High-Agency" | "Cognitive Mastery" | "Survival & Resilience" | "Strategic Thinking"), quote, quoteAuthor, coreThesis, 2 mentalModels ({title, explanation}), and survivalAndMoneyPrinciple.`;

      const geminiPromise = ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lesson: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  vocab: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        word: { type: Type.STRING },
                        partOfSpeech: { type: Type.STRING },
                        bengaliMeaning: { type: Type.STRING },
                        cefrTag: { type: Type.STRING },
                        definition: { type: Type.STRING },
                        collocations: { type: Type.ARRAY, items: { type: Type.STRING } },
                        synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                        examples: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: [
                        'word',
                        'partOfSpeech',
                        'bengaliMeaning',
                        'cefrTag',
                        'definition',
                        'collocations',
                        'synonyms',
                        'examples',
                      ],
                    },
                  },
                  grammar: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        ruleTitle: { type: Type.STRING },
                        levelTag: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                        structureFormula: { type: Type.STRING },
                        examples: { type: Type.ARRAY, items: { type: Type.STRING } },
                        comparison: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            optionA: {
                              type: Type.OBJECT,
                              properties: {
                                label: { type: Type.STRING },
                                example: { type: Type.STRING },
                                note: { type: Type.STRING },
                              },
                              required: ['label', 'example', 'note'],
                            },
                            optionB: {
                              type: Type.OBJECT,
                              properties: {
                                label: { type: Type.STRING },
                                example: { type: Type.STRING },
                                note: { type: Type.STRING },
                              },
                              required: ['label', 'example', 'note'],
                            },
                          },
                          required: ['title', 'optionA', 'optionB'],
                        },
                        commonMistake: {
                          type: Type.OBJECT,
                          properties: {
                            incorrect: { type: Type.STRING },
                            correct: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                          },
                          required: ['incorrect', 'correct', 'explanation'],
                        },
                      },
                      required: [
                        'ruleTitle',
                        'levelTag',
                        'explanation',
                        'structureFormula',
                        'examples',
                        'comparison',
                        'commonMistake',
                      ],
                    },
                  },
                  phrases: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        phrase: { type: Type.STRING },
                        meaning: { type: Type.STRING },
                        bengaliHint: { type: Type.STRING },
                        combinedExample: { type: Type.STRING },
                      },
                      required: ['phrase', 'meaning', 'bengaliHint', 'combinedExample'],
                    },
                  },
                  exercises: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.INTEGER },
                        category: { type: Type.STRING },
                        targetRef: { type: Type.STRING },
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctIndex: { type: Type.INTEGER },
                        explanation: { type: Type.STRING },
                      },
                      required: [
                        'id',
                        'category',
                        'targetRef',
                        'question',
                        'options',
                        'correctIndex',
                        'explanation',
                      ],
                    },
                  },
                },
                required: ['title', 'vocab', 'grammar', 'phrases', 'exercises'],
              },
              newsArticles: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    title: { type: Type.STRING },
                    source: { type: Type.STRING },
                    publishedAt: { type: Type.STRING },
                    readTime: { type: Type.STRING },
                    content: { type: Type.STRING },
                    vocabUsed: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          word: { type: Type.STRING },
                          cefrTag: { type: Type.STRING },
                          bengaliMeaning: { type: Type.STRING },
                          contextNote: { type: Type.STRING },
                        },
                        required: ['word', 'cefrTag', 'bengaliMeaning', 'contextNote'],
                      },
                    },
                    grammarUsed: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          ruleTitle: { type: Type.STRING },
                          levelTag: { type: Type.STRING },
                          sentenceUsed: { type: Type.STRING },
                        },
                        required: ['ruleTitle', 'levelTag', 'sentenceUsed'],
                      },
                    },
                  },
                  required: [
                    'id',
                    'topic',
                    'title',
                    'source',
                    'publishedAt',
                    'readTime',
                    'content',
                    'vocabUsed',
                    'grammarUsed',
                  ],
                },
              },
              oneLineBriefs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    regionOrCategory: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    timestamp: { type: Type.STRING },
                  },
                  required: ['id', 'regionOrCategory', 'headline', 'timestamp'],
                },
              },
              dailyBook: {
                type: Type.OBJECT,
                properties: {
                  bookTitle: { type: Type.STRING },
                  bookAuthor: { type: Type.STRING },
                  category: { type: Type.STRING },
                  quote: { type: Type.STRING },
                  quoteAuthor: { type: Type.STRING },
                  coreThesis: { type: Type.STRING },
                  mentalModels: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                      },
                      required: ['title', 'explanation'],
                    },
                  },
                  survivalAndMoneyPrinciple: { type: Type.STRING },
                },
                required: [
                  'bookTitle',
                  'bookAuthor',
                  'category',
                  'quote',
                  'quoteAuthor',
                  'coreThesis',
                  'mentalModels',
                  'survivalAndMoneyPrinciple',
                ],
              },
            },
            required: ['lesson', 'newsArticles', 'oneLineBriefs', 'dailyBook'],
          },
        },
      });

      const response = await Promise.race([
        geminiPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Fast local sync fallback')), 1200)
        ),
      ]);

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const seedBundle = generateDynamicSeedEcosystem(
        cefrLevel,
        dateKey,
        weekKey,
        syncBatchIndex,
        avoidLeadWords,
        di,
        batchMode
      );

      // 1. Save Permanent Lesson batch for (dateKey, cefrLevel) with batchMode
      const newLesson: DailyLesson = {
        id: `lesson-${dateKey}-${cefrLevel}-${batchMode}-${syncBatchIndex + 1}-${Date.now()}`,
        dateKey,
        cefrLevel,
        title: parsed.lesson?.title || seedBundle.lesson.title,
        vocab:
          Array.isArray(parsed.lesson?.vocab) && parsed.lesson.vocab.length === 5
            ? parsed.lesson.vocab
            : seedBundle.lesson.vocab,
        grammar:
          Array.isArray(parsed.lesson?.grammar) && parsed.lesson.grammar.length === 5
            ? parsed.lesson.grammar
            : seedBundle.lesson.grammar,
        phrases: parsed.lesson?.phrases || seedBundle.lesson.phrases,
        exercises:
          Array.isArray(parsed.lesson?.exercises) && parsed.lesson.exercises.length > 0
            ? parsed.lesson.exercises
            : seedBundle.lesson.exercises,
        scoreCorrect: null,
        scoreTotal: parsed.lesson?.exercises?.length || 10,
        vocabCompleted: false,
        grammarCompleted: false,
        completedAt: null,
        source: 'ai',
        batchMode,
      };

      store.lessons.unshift(newLesson);

      // 2. Save Today's News
      if (Array.isArray(parsed.newsArticles) && parsed.newsArticles.length > 0) {
        const incomingNews = parsed.newsArticles.map((a: any, i: number) => ({
          ...a,
          id: `news-${dateKey}-${batchMode}-${syncBatchIndex + 1}-${i + 1}`,
          dateKey,
          cefrLevel,
          isRead: false,
          batchMode,
        }));
        store.newsArticles =
          batchMode === 'more'
            ? [...store.newsArticles, ...incomingNews].slice(0, 15)
            : incomingNews;
      } else {
        store.newsArticles =
          batchMode === 'more'
            ? [...store.newsArticles, ...seedBundle.newsArticles].slice(0, 15)
            : seedBundle.newsArticles;
      }
      if (Array.isArray(parsed.oneLineBriefs) && parsed.oneLineBriefs.length > 0) {
        store.oneLineBriefs = parsed.oneLineBriefs;
      }

      // 3. Save Today's Book Knowledge (move old book to previousBooks on repeat sync)
      if (syncBatchIndex > 0 && store.dailyBook && batchMode === 'sync') {
        store.previousBooks = [
          store.dailyBook,
          ...(store.previousBooks || []).filter((b) => b.bookTitle !== store.dailyBook.bookTitle),
        ].slice(0, 10);
      }
      if (parsed.dailyBook) {
        store.dailyBook = {
          id: `book-${dateKey}-${batchMode}-${syncBatchIndex + 1}`,
          dateKey,
          bookTitle: parsed.dailyBook.bookTitle,
          bookAuthor: parsed.dailyBook.bookAuthor,
          category: (parsed.dailyBook.category as any) || 'Survival & Resilience',
          quote: parsed.dailyBook.quote,
          quoteAuthor: parsed.dailyBook.quoteAuthor,
          coreThesis: parsed.dailyBook.coreThesis,
          mentalModels: parsed.dailyBook.mentalModels || [],
          survivalAndMoneyPrinciple: parsed.dailyBook.survivalAndMoneyPrinciple,
          isRead: false,
          batchMode,
        };
      } else {
        store.dailyBook = seedBundle.dailyBook;
      }

      // 4. Update daily facts
      if (batchMode === 'more') {
        store.dailyFacts = [...(store.dailyFacts || []), ...seedBundle.dailyFacts].slice(0, 15);
      } else {
        store.dailyFacts = seedBundle.dailyFacts;
      }

      // 5. Refresh Weekly 2 Research Papers (archive old 2 into previousResearchPapers)
      if (syncBatchIndex > 0 && batchMode === 'sync') {
        const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
        const uniqueArchive = Array.from(
          new Map(archived.map((item) => [item.title, item])).values()
        ).slice(0, 30);
        store.currentWeekPapers = seedBundle.researchPapers.slice(0, 2);
        store.previousResearchPapers = uniqueArchive.filter(
          (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
        );
      }

      if (store.profile.streakDays === 0) {
        store.profile.streakDays = 1;
      }
      store.profile.generatedCycles[cycleKey] = new Date().toISOString();
      saveStore(store);

      const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, cefrLevel);

      return res.json({
        alreadyGeneratedToday: false,
        cycleKey,
        dateKey,
        cefrLevel,
        lesson: newLesson,
        lessons: store.lessons,
        newsArticles: store.newsArticles,
        oneLineBriefs: store.oneLineBriefs,
        dailyBook: store.dailyBook,
        previousBooks: store.previousBooks || [],
        dailyFacts: store.dailyFacts || INITIAL_DAILY_FACTS,
        currentWeekPapers: store.currentWeekPapers,
        previousResearchPapers: store.previousResearchPapers,
        profile: store.profile,
        storageStats: getStorageStats(store),
        notice:
          batchMode === 'more'
            ? `Added +5 More ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab saved in Calendar).`
            : `Synced 5 new ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab · ${dayAgg.earlierVocab.length} in collapsed Earlier Data).`,
      });
    } catch (_error: any) {
      return res.json(applyLocalSeedSync());
    }
  });

  // Legacy lesson generate route routed to same store logic
  app.post('/api/lesson/generate', async (req, res) => {
    const { cefrLevel = store.profile.cefrLevel } = req.body;
    const dateKey = store.activeCycleDateKey;
    const existing = store.lessons.find(
      (l) => l.dateKey === dateKey && l.cefrLevel === cefrLevel
    );
    if (existing) {
      return res.json({ lesson: existing, cached: true });
    }
    const seeded = getSeedLessonForLevel(cefrLevel, dateKey);
    store.lessons.unshift(seeded);
    saveStore(store);
    return res.json({ lesson: seeded, cached: true });
  });

  // 4. Award Task Points (Reading Vocab, Reading Grammar, Exercises, News, Research, Book)
  app.post('/api/points/award', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { taskKey, taskType, label, bonusPoints = 0 } = req.body as {
      taskKey: string;
      taskType: PointTaskType;
      label: string;
      bonusPoints?: number;
    };

    const result = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey,
      taskType,
      label,
      dateKey: store.activeCycleDateKey,
      bonusPoints,
    });

    store.pointsLedger = result.updatedLedger;
    store.profile.xpPoints = result.newXp;

    // Mark domain flags if applicable
    const todayLesson = store.lessons.find(
      (l) =>
        l.dateKey === store.activeCycleDateKey && l.cefrLevel === store.profile.cefrLevel
    );
    if (todayLesson) {
      if (taskType === 'READ_VOCAB') todayLesson.vocabCompleted = true;
      if (taskType === 'READ_GRAMMAR') todayLesson.grammarCompleted = true;
    }
    if (taskType === 'READ_BOOK') {
      store.dailyBook.isRead = true;
    }

    saveStore(store);
    res.json({
      ...result,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      dailyBook: store.dailyBook,
      storageStats: getStorageStats(store),
    });
  });

  // 5. Submit Exercise Score & Update Calendar + Points Ledger
  app.post('/api/lesson/score', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { lessonId, scoreCorrect, scoreTotal, userAnswers } = req.body as {
      lessonId: string;
      scoreCorrect: number;
      scoreTotal: number;
      userAnswers?: Record<number, number>;
    };

    const lesson = store.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      lesson.scoreCorrect = scoreCorrect;
      lesson.scoreTotal = scoreTotal;
      lesson.userAnswers = userAnswers;
      lesson.completedAt = new Date().toISOString();
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_${store.profile.cefrLevel}_COMPLETE_EXERCISES`,
      taskType: 'COMPLETE_EXERCISES',
      label: `Completed 10 Exercises (${scoreCorrect}/${scoreTotal} Correct)`,
      dateKey: store.activeCycleDateKey,
      bonusPoints: scoreCorrect * 5,
    });

    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    res.json({
      lesson,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded: ptResult.pointsAwarded,
    });
  });

  // 6. Mark News Article Read & Award Points
  app.post('/api/news/read', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { articleId } = req.body as { articleId: string };
    const article = store.newsArticles.find((a) => a.id === articleId);
    if (article) {
      article.isRead = true;
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_READ_NEWS_${articleId}`,
      taskType: 'READ_NEWS',
      label: `Read News: ${article?.title.slice(0, 48) || articleId}...`,
      dateKey: store.activeCycleDateKey,
    });

    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    res.json({
      newsArticles: store.newsArticles,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded: ptResult.pointsAwarded,
    });
  });

  // 6b. Sync Current Academy Vocabulary onto News Articles
  app.post('/api/news/sync-vocab', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { vocab, grammar } = req.body as {
      vocab?: VocabItem[];
      grammar?: GrammarRule[];
    };
    const dayAgg = aggregateLessonsForDate(
      store.lessons,
      store.activeCycleDateKey,
      store.profile.cefrLevel
    );
    const activeVocab =
      Array.isArray(vocab) && vocab.length > 0 ? vocab : dayAgg.allVocab;
    const activeGrammar =
      Array.isArray(grammar) && grammar.length > 0 ? grammar : dayAgg.allGrammar;

    store.newsArticles = applyCurrentVocabToNewsArticles(
      store.newsArticles,
      activeVocab,
      activeGrammar
    );
    saveStore(store);
    res.json({
      newsArticles: store.newsArticles,
      storageStats: getStorageStats(store),
    });
  });

  // 6c. Search Updated News on a Topic and Weave in Current Academy Vocabulary
  app.post('/api/news/search', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      query = 'Global Technology & Economy',
      vocab,
      grammar,
      cefrLevel = store.profile.cefrLevel,
      dateKey = store.activeCycleDateKey,
    } = req.body as {
      query?: string;
      vocab?: VocabItem[];
      grammar?: GrammarRule[];
      cefrLevel?: CefrLevel;
      dateKey?: string;
    };

    const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, cefrLevel);
    const activeVocab =
      Array.isArray(vocab) && vocab.length > 0 ? vocab : dayAgg.allVocab;
    const activeGrammar =
      Array.isArray(grammar) && grammar.length > 0 ? grammar : dayAgg.allGrammar;

    store.syncCounter = (store.syncCounter || 0) + 1;
    const baseBundle = generateDynamicSeedEcosystem(
      cefrLevel,
      dateKey,
      store.activeWeekKey,
      store.syncCounter,
      [],
      {
        ...(store.profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests),
        news: [query, `${query} · Market & Policy`, `${query} · Frontier`],
      },
      'sync'
    );
    const searchedArticles = applyCurrentVocabToNewsArticles(
      baseBundle.newsArticles,
      activeVocab,
      activeGrammar,
      query
    );
    store.newsArticles = searchedArticles;
    saveStore(store);

    res.json({
      newsArticles: store.newsArticles,
      storageStats: getStorageStats(store),
    });
  });

  // 7. Weekly Research Rotation (Sync replaces 2 active & moves old to previousResearchPapers; More adds +2 to active)
  app.post('/api/research/rotate-week', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { queryTopic, batchMode = 'sync' } = req.body as {
      queryTopic?: string;
      batchMode?: 'sync' | 'more';
    };
    const topics = queryTopic
      ? [queryTopic, ...(store.profile.domainInterests?.research || [])]
      : store.profile.domainInterests?.research || ['AI agent sandbox safety', 'mathematics'];

    const fetched = await fetchTwoArxivPapersForTopics(topics, store.activeWeekKey);
    const fallbackPapers = generateDynamicSeedEcosystem(
      store.profile.cefrLevel,
      store.activeCycleDateKey,
      store.activeWeekKey,
      store.previousResearchPapers.length + store.currentWeekPapers.length + 1,
      [],
      store.profile.domainInterests,
      batchMode
    ).researchPapers;

    const incoming = (fetched.length >= 2 ? fetched.slice(0, 2) : fallbackPapers.slice(0, 2)).map(
      (p, i) => ({
        ...p,
        id: `${p.id}-${batchMode}-${Date.now()}-${i}`,
        batchMode,
      })
    );

    if (batchMode === 'more') {
      store.currentWeekPapers = [...store.currentWeekPapers, ...incoming];
    } else {
      const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
      const uniqueArchive = Array.from(
        new Map(archived.map((item) => [item.title, item])).values()
      ).slice(0, 30);
      store.currentWeekPapers = incoming;
      store.previousResearchPapers = uniqueArchive.filter(
        (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
      );
    }
    saveStore(store);

    res.json({
      currentWeekPapers: store.currentWeekPapers,
      previousResearchPapers: store.previousResearchPapers,
      storageStats: getStorageStats(store),
    });
  });

  // 8. Toggle Research Paper Read Status & Award Points
  app.post('/api/research/toggle-read', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { paperId } = req.body as { paperId: string };
    let targetPaper =
      store.currentWeekPapers.find((p) => p.id === paperId) ||
      store.previousResearchPapers.find((p) => p.id === paperId);

    let pointsAwarded = 0;
    if (targetPaper) {
      targetPaper.isRead = !targetPaper.isRead;
      if (targetPaper.isRead) {
        const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
          taskKey: `READ_RESEARCH_${targetPaper.id}`,
          taskType: 'READ_RESEARCH',
          label: `Completed Research Paper: ${targetPaper.title.slice(0, 45)}...`,
          dateKey: store.activeCycleDateKey,
        });
        store.pointsLedger = ptResult.updatedLedger;
        store.profile.xpPoints = ptResult.newXp;
        pointsAwarded = ptResult.pointsAwarded;
      }
      saveStore(store);
    }

    res.json({
      currentWeekPapers: store.currentWeekPapers,
      previousResearchPapers: store.previousResearchPapers,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded,
    });
  });

  // 9. Active Production Check: Grade user's custom sentence & award points
  app.post('/api/sentence/evaluate', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { sentence, targetWordOrRule } = req.body as {
      sentence: string;
      targetWordOrRule: string;
    };

    if (!sentence || !sentence.trim()) {
      return res.status(400).json({ error: 'Please write a sentence to evaluate.' });
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_DRILL_${targetWordOrRule}`,
      taskType: 'SENTENCE_DRILL',
      label: `Active Sentence Production: "${targetWordOrRule}"`,
      dateKey: store.activeCycleDateKey,
    });
    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    const buildLocalEvaluation = () => {
      const hasTarget = sentence
        .toLowerCase()
        .includes(targetWordOrRule.split(' ')[0].toLowerCase());
      return {
        bandEstimate: hasTarget ? 'IELTS Band 8.0' : 'IELTS Band 7.0',
        feedback: hasTarget
          ? `Strong active usage of "${targetWordOrRule}". Your clause structure is clear and academically grounded.`
          : `Good effort, though try incorporating "${targetWordOrRule}" explicitly with an academic collocation.`,
        c2Upgrade: `Not only has this ${targetWordOrRule.toLowerCase()} framework been mitigating systemic friction, but it has also substantiated long-term efficiency.`,
        pointsAwarded: ptResult.pointsAwarded,
        profile: store.profile,
        pointsLedger: store.pointsLedger,
      };
    };

    const ai = getGenAIClient();
    if (!ai) {
      return res.json(buildLocalEvaluation());
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Evaluate this IELTS candidate's practice sentence targeting "${targetWordOrRule}":
Sentence: "${sentence}"
Return JSON with:
- "bandEstimate": e.g. "IELTS Band 8.0"
- "feedback": 1-2 crisp sentences assessing collocation accuracy and grammar
- "c2Upgrade": A Band 9.0 C2 rewritten version of their sentence.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bandEstimate: { type: Type.STRING },
              feedback: { type: Type.STRING },
              c2Upgrade: { type: Type.STRING },
            },
            required: ['bandEstimate', 'feedback', 'c2Upgrade'],
          },
        },
      });
      const result = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        ...result,
        pointsAwarded: ptResult.pointsAwarded,
        profile: store.profile,
        pointsLedger: store.pointsLedger,
      });
    } catch (_error: any) {
      return res.json(buildLocalEvaluation());
    }
  });

  // 10. Saved Bookmarks CRUD (Permanent User Vault for News, Books, Vocab, Grammar, Research)
  app.post('/api/saved', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const item = req.body as SavedItem;
    const exists = store.savedItems.some((s) => s.title === item.title);
    if (!exists) {
      store.savedItems.unshift({
        ...item,
        id: item.id || `saved-${Date.now()}`,
        savedAt: item.savedAt || store.activeCycleDateKey,
      });
      saveStore(store);
    }
    res.json({
      savedItems: store.savedItems,
      storageStats: getStorageStats(store),
    });
  });

  app.delete('/api/saved/:id', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    store.savedItems = store.savedItems.filter((s) => s.id !== req.params.id);
    saveStore(store);
    res.json({
      savedItems: store.savedItems,
      storageStats: getStorageStats(store),
    });
  });

  // 11. Reset All Progress to Zero (Fresh Local Journey Start)
  app.post('/api/reset', (_req, res) => {
    const refreshHour = 4;
    const nowDateKey = getStudyCycleDateKey(new Date(), refreshHour);
    const nowWeekKey = getCurrentWeekKey(new Date(), refreshHour);
    store = {
      activeCycleDateKey: nowDateKey,
      activeWeekKey: nowWeekKey,
      profile: {
        ...DEFAULT_USER_PROFILE,
        xpPoints: 0,
        streakDays: 0,
        journeyStartDate: nowDateKey,
        generatedCycles: {},
      },
      lessons: [],
      newsArticles: [...INITIAL_NEWS_ARTICLES],
      oneLineBriefs: [...INITIAL_ONE_LINE_BRIEFS],
      currentWeekPapers: [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2),
      previousResearchPapers: [],
      dailyBook: { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey, isRead: false },
      savedItems: [],
      pointsLedger: [],
    };
    saveStore(store);
    res.json({
      ...store,
      storageStats: getStorageStats(store),
      notice: 'Reset all progress to zero. Your journey starts fresh today!',
    });
  });

  // Mount Vite or Static Build
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ATLAS server listening on http://localhost:${PORT}`);
  });
}

startServer();
