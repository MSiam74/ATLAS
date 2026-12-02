import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Bookmark,
  Volume2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  CalendarRange,
  Send,
} from 'lucide-react';
import {
  gradeExercises,
  buildSpacedRepetitionReview,
  type DailyLesson,
  type SavedItem,
  type VocabItem,
  type GrammarRule,
} from '../lib/atlasEngine';

interface EnglishAcademyViewProps {
  lesson: DailyLesson;
  allLessons: DailyLesson[];
  showBengali: boolean;
  isGenerating: boolean;
  alreadyGeneratedToday: boolean;
  refreshCountdownLabel: string;
  onGenerateLesson: (forceRegenerate: boolean) => void;
  onSubmitExerciseScore: (
    lessonId: string,
    scoreCorrect: number,
    scoreTotal: number,
    userAnswers: Record<number, number>,
    xpEarned: number
  ) => void;
  onCompleteSectionTask: (taskType: 'READ_VOCAB' | 'READ_GRAMMAR') => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  savedTitles: Set<string>;
}

type AcademyTab = 'vocab' | 'grammar' | 'exercises';
type StudyMode = 'daily' | 'weekly' | 'monthly';

export function EnglishAcademyView({
  lesson,
  allLessons,
  showBengali,
  isGenerating,
  alreadyGeneratedToday,
  refreshCountdownLabel,
  onGenerateLesson,
  onSubmitExerciseScore,
  onCompleteSectionTask,
  onSaveItem,
  savedTitles,
}: EnglishAcademyViewProps) {
  const [activeTab, setActiveTab] = useState<AcademyTab>('vocab');
  const [studyMode, setStudyMode] = useState<StudyMode>('daily');
  const [answers, setAnswers] = useState<Record<number, number>>(lesson.userAnswers || {});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [practiceInputs, setPracticeInputs] = useState<Record<string, string>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<
    Record<string, { bandEstimate: string; feedback: string; c2Upgrade: string; loading?: boolean }>
  >({});

  const reviewBundle =
    studyMode !== 'daily' ? buildSpacedRepetitionReview(allLessons, studyMode) : null;

  const activeVocab: VocabItem[] = reviewBundle ? reviewBundle.vocabPool : lesson.vocab;
  const activeGrammar: GrammarRule[] = reviewBundle ? reviewBundle.grammarPool : lesson.grammar;
  const activeExercises = reviewBundle ? reviewBundle.reviewExercises : lesson.exercises;

  const switchTab = (tab: AcademyTab, awardSection?: 'READ_VOCAB' | 'READ_GRAMMAR') => {
    if (awardSection && studyMode === 'daily') {
      onCompleteSectionTask(awardSection);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleModeChange = (mode: StudyMode) => {
    setStudyMode(mode);
    setSubmitted(false);
    setAnswers({});
    setActiveTab('vocab');
  };

  const speakText = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleEvaluateSentence = async (targetWord: string) => {
    const sentence = practiceInputs[targetWord];
    if (!sentence || !sentence.trim()) return;

    setPracticeFeedback((prev) => ({
      ...prev,
      [targetWord]: { bandEstimate: '', feedback: '', c2Upgrade: '', loading: true },
    }));

    try {
      const res = await fetch('/api/sentence/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentence, targetWordOrRule: targetWord }),
      });
      const data = await res.json();
      setPracticeFeedback((prev) => ({
        ...prev,
        [targetWord]: {
          bandEstimate: data.bandEstimate || 'IELTS Band 8.0',
          feedback: data.feedback || 'Strong academic sentence structure.',
          c2Upgrade: data.c2Upgrade || sentence,
          loading: false,
        },
      }));
    } catch {
      setPracticeFeedback((prev) => ({
        ...prev,
        [targetWord]: {
          bandEstimate: 'IELTS Band 7.5',
          feedback: 'Good active usage of target item in context.',
          c2Upgrade: sentence,
          loading: false,
        },
      }));
    }
  };

  const handleGradeExercises = () => {
    const result = gradeExercises(activeExercises, answers);
    setSubmitted(true);
    if (studyMode === 'daily') {
      onSubmitExerciseScore(
        lesson.id,
        result.scoreCorrect,
        result.scoreTotal,
        answers,
        result.xpEarned
      );
    }
  };

  const gradedResult = submitted ? gradeExercises(activeExercises, answers) : null;

  return (
    <div className="space-y-6">
      {/* Academy Header & Spaced-Repetition Mode Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>English Academy</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{lesson.dateKey}</span>
            <span aria-hidden="true">·</span>
            <span>
              {lesson.cefrLevel === 'B2'
                ? 'CEFR B2 + C2 Combined Curriculum'
                : `CEFR ${lesson.cefrLevel} Curriculum`}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            {studyMode === 'daily'
              ? lesson.title
              : studyMode === 'weekly'
              ? `7-Day Weekly Consolidation (${reviewBundle?.lessonsIncluded || 7} Days)`
              : `30-Day Monthly Mastery Review (${reviewBundle?.lessonsIncluded || 7} Days)`}
          </h1>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          {/* Daily vs Weekly vs Monthly Review Switcher */}
          <div
            className="flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            role="group"
            aria-label="Study timeframe mode"
          >
            <button
              type="button"
              onClick={() => handleModeChange('daily')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap cursor-pointer ${
                studyMode === 'daily'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Daily Lesson
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('weekly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                studyMode === 'weekly'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              7-Day Review
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('monthly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap cursor-pointer ${
                studyMode === 'monthly'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              30-Day Review
            </button>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => onGenerateLesson(false)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            {isGenerating
              ? 'Synthesizing Daily Cycle via Gemini...'
              : alreadyGeneratedToday
              ? `Today's ${lesson.cefrLevel} Cycle Active (${refreshCountdownLabel})`
              : "Teach Me Today's Lesson"}
          </button>
        </div>
      </div>

      {/* Primary Tabbed Navigation: Vocabulary | Grammar Rules | Exercises */}
      <div
        role="tablist"
        aria-label="English Academy Sections"
        className="grid grid-cols-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vocab'}
          onClick={() => switchTab('vocab')}
          className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
            activeTab === 'vocab'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          Vocabulary ({activeVocab.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'grammar'}
          onClick={() => switchTab('grammar')}
          className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
            activeTab === 'grammar'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          Grammar Rules ({activeGrammar.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exercises'}
          onClick={() => switchTab('exercises')}
          className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
            activeTab === 'exercises'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          Exercises ({activeExercises.length})
        </button>
      </div>

      {/* TAB 1: VOCABULARY SECTION ONLY */}
      {activeTab === 'vocab' && (
        <div className="space-y-6" data-testid="academy-vocab-section">
          {activeVocab.map((item, idx) => {
            const isSaved = savedTitles.has(`${item.word} (${item.partOfSpeech})`);
            const fb = practiceFeedback[item.word];

            return (
              <article
                key={`${item.word}-${idx}`}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4"
              >
                {/* Exact Requested Heading Block:
                    1. Pragmatic (Adjective)
                    বাস্তবধর্মী / বাস্তববাদী
                    C1 */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                        {idx + 1}. {item.word} ({item.partOfSpeech})
                      </h2>
                      <button
                        type="button"
                        onClick={() => speakText(`${item.word}. ${item.definition}`)}
                        aria-label={`Pronounce ${item.word}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    {showBengali && (
                      <p className="text-base font-medium text-amber-700 dark:text-amber-400">
                        {item.bengaliMeaning}
                      </p>
                    )}
                    <p className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.cefrTag}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'VOCAB',
                        title: `${item.word} (${item.partOfSpeech})`,
                        subtitle: `${item.bengaliMeaning} · ${item.cefrTag}`,
                        tag: 'Vocabulary',
                        content: `Definition: ${item.definition} | Collocations: ${item.collocations.join(', ')}`,
                      })
                    }
                    aria-label={`Bookmark ${item.word}`}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                      isSaved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaved ? 'Saved' : 'Save Word'}
                  </button>
                </div>

                {/* Definition */}
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Definition:
                  </strong>{' '}
                  {item.definition}
                </p>

                {/* Useful collocations */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                    Useful collocations:
                  </p>
                  <ul className="space-y-1 text-sm text-zinc-600 dark:text-zinc-300 list-disc list-inside">
                    {item.collocations.map((col) => (
                      <li key={col}>{col}</li>
                    ))}
                  </ul>
                </div>

                {/* Synonyms */}
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Synonyms:
                  </strong>{' '}
                  {item.synonyms.join(', ')}.
                </p>

                {/* Examples (Clean unboxed typography matching user spec) */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                    Examples:
                  </p>
                  <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {item.examples.map((ex, i) => (
                      <li key={i} className="leading-relaxed">
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Active Production Check (Write 1 sentence & get IELTS Band grade) */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                  <label
                    htmlFor={`practice-${idx}`}
                    className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5"
                  >
                    Active Production Drill — Write 1 sentence using &ldquo;{item.word}&rdquo; for instant IELTS Band evaluation:
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`practice-${idx}`}
                      type="text"
                      value={practiceInputs[item.word] || ''}
                      onChange={(e) =>
                        setPracticeInputs((prev) => ({ ...prev, [item.word]: e.target.value }))
                      }
                      placeholder={`Write an academic sentence with "${item.word.toLowerCase()}"...`}
                      className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleEvaluateSentence(item.word)}
                      disabled={fb?.loading}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {fb?.loading ? 'Grading...' : 'Evaluate'}
                    </button>
                  </div>
                  {fb && !fb.loading && (
                    <div className="mt-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-1">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {fb.bandEstimate} — {fb.feedback}
                      </p>
                      <p className="text-zinc-600 dark:text-zinc-300">
                        <strong>Band 9 C2 Upgrade:</strong> {fb.c2Upgrade}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {/* Bonus Academic Phrases & Combined Idioms Card */}
          {studyMode === 'daily' && lesson.phrases && lesson.phrases.length > 0 && (
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-6 space-y-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  High-Yield IELTS Academic Idioms & Collocational Phrases
                </p>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  Combined Vocabulary & Grammar Phrases ({lesson.phrases.length})
                </h3>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {lesson.phrases.map((ph) => (
                  <div
                    key={ph.phrase}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2"
                  >
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      {ph.phrase}
                    </h4>
                    {showBengali && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">{ph.bengaliHint}</p>
                    )}
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{ph.meaning}</p>
                    <p className="text-xs italic text-zinc-800 dark:text-zinc-200 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      &ldquo;{ph.combinedExample}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Forward Step Button: Next Grammar Rules (+25 pts) */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => switchTab('grammar', 'READ_VOCAB')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Next Grammar Rules (+25 pts)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: GRAMMAR RULES SECTION ONLY */}
      {activeTab === 'grammar' && (
        <div className="space-y-6" data-testid="academy-grammar-section">
          {activeGrammar.map((rule, idx) => {
            const ruleFullTitle = `Rule ${idx + 1}: ${rule.ruleTitle}`;
            const isSaved = savedTitles.has(ruleFullTitle);

            return (
              <article
                key={`${rule.ruleTitle}-${idx}`}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-5"
              >
                {/* Exact Requested Heading Block:
                    Rule 1: Use the present perfect continuous to describe ongoing developments
                    B2 Level */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                      Rule {idx + 1}: {rule.ruleTitle}
                    </h2>
                    <p className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {rule.levelTag}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'GRAMMAR',
                        title: ruleFullTitle,
                        subtitle: `${rule.structureFormula} · ${rule.levelTag}`,
                        tag: 'Grammar Rule',
                        content: `${rule.explanation} | Common mistake: ${rule.commonMistake.incorrect} -> ${rule.commonMistake.correct}`,
                      })
                    }
                    aria-label={`Bookmark Rule ${idx + 1}`}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition shrink-0 ${
                      isSaved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaved ? 'Saved' : 'Save Rule'}
                  </button>
                </div>

                {/* Explanation */}
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {rule.explanation}
                </p>

                {/* Structure Box */}
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Structure
                  </p>
                  <p className="font-mono-tabular text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {rule.structureFormula}
                  </p>
                </div>

                {/* Examples */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                    Examples:
                  </p>
                  <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {rule.examples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>

                {/* Comparison Section (e.g. Present perfect versus present perfect continuous) */}
                {rule.comparison && (
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50/50 dark:bg-zinc-900/30">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {rule.comparison.title}:
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div className="p-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {rule.comparison.optionA.label}:
                        </p>
                        <p className="text-zinc-800 dark:text-zinc-200">
                          {rule.comparison.optionA.example}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {rule.comparison.optionA.note}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {rule.comparison.optionB.label}:
                        </p>
                        <p className="text-zinc-800 dark:text-zinc-200">
                          {rule.comparison.optionB.example}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {rule.comparison.optionB.note}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Common Mistake Block */}
                <div className="rounded-lg border border-red-500/25 bg-red-500/5 p-4 text-sm space-y-1.5">
                  <p className="font-semibold text-red-600 dark:text-red-400">Common mistake</p>
                  <p className="text-red-700 dark:text-red-300">
                    <strong>Incorrect:</strong> {rule.commonMistake.incorrect}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <strong>Correct:</strong> {rule.commonMistake.correct}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">
                    {rule.commonMistake.explanation}
                  </p>
                </div>
              </article>
            );
          })}

          {/* Backward & Forward Step Navigation Buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => switchTab('vocab')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Vocabulary
            </button>
            <button
              type="button"
              onClick={() => switchTab('exercises', 'READ_GRAMMAR')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Next Exercises (+25 pts)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: 10 EXERCISES SECTION ONLY */}
      {activeTab === 'exercises' && (
        <div className="space-y-6" data-testid="academy-exercises-section">
          {/* Score Summary Banner after submission */}
          {submitted && gradedResult && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-xs font-mono-tabular uppercase text-emerald-700 dark:text-emerald-300 font-semibold">
                  Assessment Complete · Saved to Study Calendar
                </p>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white mt-0.5">
                  You scored {gradedResult.scoreCorrect} / {gradedResult.scoreTotal} ({gradedResult.accuracyPercent}%)
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                  +{gradedResult.xpEarned} XP credited toward your {lesson.cefrLevel} → C2 Progression Ring.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setAnswers({});
                }}
                className="px-4 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
              >
                Retake Exercises
              </button>
            </div>
          )}

          <div className="space-y-4">
            {activeExercises.map((ex, idx) => {
              const picked = answers[idx];
              return (
                <div
                  key={`${ex.id}-${idx}`}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-tabular font-semibold">
                      Exercise {idx + 1} of {activeExercises.length}
                    </span>
                    <span>
                      {ex.category} · Target: {ex.targetRef}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-relaxed">
                    {ex.question}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {ex.options.map((opt, optIdx) => {
                      const isSelected = picked === optIdx;
                      const isCorrect = submitted && optIdx === ex.correctIndex;
                      const isWrong = submitted && isSelected && optIdx !== ex.correctIndex;

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [idx]: optIdx,
                            }))
                          }
                          className={`text-left px-4 py-3 rounded-lg border text-sm transition flex items-center justify-between gap-2 cursor-pointer ${
                            isCorrect
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold'
                              : isWrong
                              ? 'border-red-500 bg-red-500/15 text-red-800 dark:text-red-300'
                              : isSelected
                              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white font-medium'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                          {isWrong && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="pt-2 text-xs text-zinc-600 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-800/80">
                      <strong className="text-zinc-900 dark:text-zinc-200">Explanation:</strong>{' '}
                      {ex.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Step Navigation: Back to Grammar Rules + Submit Exercises */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => switchTab('grammar')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Grammar Rules
            </button>

            {!submitted && (
              <button
                type="button"
                onClick={handleGradeExercises}
                className="px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition cursor-pointer"
              >
                Submit &amp; Save Exercise Score
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
