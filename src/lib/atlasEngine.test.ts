import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevelProgress,
  gradeExercises,
  evaluatePlacementTest,
  buildSpacedRepetitionReview,
  checkResearchSchedule,
  getStudyCycleDateKey,
  awardTaskPoints,
  organizeWeeklyResearchPapers,
  type ExerciseItem,
  type PlacementQuestion,
  type DailyLesson,
  type ResearchPaperItem,
} from './atlasEngine';

test('calculateLevelProgress computes B2 -> C2 bridge metrics and tier rank', () => {
  const res = calculateLevelProgress('B2', 720, 8);
  assert.equal(res.currentLevel, 'B2');
  assert.equal(res.nextLevel, 'C2');
  assert.equal(res.percent, 60);
  assert.equal(res.xpCurrent, 720);
  assert.equal(res.xpTarget, 1200);
  assert.equal(res.tierTitle, 'Band 8.0+ Synthesist');
});

test('getStudyCycleDateKey enforces 4:00 AM daily refresh boundary', () => {
  // At 3:30 AM on Dec 2, study day is still Dec 1
  const before4Am = new Date(2026, 11, 2, 3, 30, 0);
  assert.equal(getStudyCycleDateKey(before4Am), '2026-12-01');

  // At 4:05 AM on Dec 2, study day refreshes to Dec 2
  const after4Am = new Date(2026, 11, 2, 4, 5, 0);
  assert.equal(getStudyCycleDateKey(after4Am), '2026-12-02');
});

test('awardTaskPoints awards points once per unique taskKey and prevents duplicate farming', () => {
  const first = awardTaskPoints([], 500, {
    taskKey: '2026-12-01_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Completed 5 Vocabulary Cards',
    dateKey: '2026-12-01',
  });
  assert.equal(first.alreadyAwarded, false);
  assert.equal(first.pointsAwarded, 25);
  assert.equal(first.newXp, 525);
  assert.equal(first.updatedLedger.length, 1);

  const duplicate = awardTaskPoints(first.updatedLedger, first.newXp, {
    taskKey: '2026-12-01_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Completed 5 Vocabulary Cards',
    dateKey: '2026-12-01',
  });
  assert.equal(duplicate.alreadyAwarded, true);
  assert.equal(duplicate.pointsAwarded, 0);
  assert.equal(duplicate.newXp, 525);
});

test('organizeWeeklyResearchPapers limits current week to 2 papers and archives older papers', () => {
  const makePaper = (id: string, weekKey: string, title: string): ResearchPaperItem => ({
    id,
    weekKey,
    topic: 'AI',
    title,
    authors: 'Authors',
    publishedDate: weekKey,
    pdfUrl: 'https://arxiv.org/pdf/1.pdf',
    abstractUrl: 'https://arxiv.org/abs/1',
    isWildcard: false,
    executiveSummary: 'Sum',
    keyFindings: ['F1'],
    methodologyNote: 'M1',
    academicVocab: [],
    isRead: false,
  });

  const p1 = makePaper('1', '2026-W49', 'Paper 1');
  const p2 = makePaper('2', '2026-W49', 'Paper 2');
  const p3 = makePaper('3', '2026-W49', 'Paper 3');
  const oldPaper = makePaper('4', '2026-W48', 'Old Week Paper');

  const organized = organizeWeeklyResearchPapers([p1, p2, p3], [oldPaper], [], '2026-W49');
  assert.equal(organized.currentWeekPapers.length, 2);
  assert.equal(organized.previousResearchPapers.length, 2); // Paper 3 overflow + Old Week Paper
});

test('gradeExercises scores accurately and extracts missed target references', () => {
  const sampleExercises: ExerciseItem[] = [
    {
      id: 1,
      category: 'VOCAB',
      targetRef: 'Pragmatic',
      question: 'Sample Q1',
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 1,
      explanation: 'Exp 1',
    },
    {
      id: 2,
      category: 'GRAMMAR',
      targetRef: 'Present Perfect Continuous',
      question: 'Sample Q2',
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 2,
      explanation: 'Exp 2',
    },
  ];

  const graded = gradeExercises(sampleExercises, { 0: 1, 1: 0 });
  assert.equal(graded.scoreCorrect, 1);
  assert.equal(graded.scoreTotal, 2);
  assert.equal(graded.accuracyPercent, 50);
  assert.deepEqual(graded.missedTargets, ['Present Perfect Continuous']);
  assert.equal(graded.xpEarned, 55);
});

test('evaluatePlacementTest assigns CEFR level based on weighted performance', () => {
  const questions: PlacementQuestion[] = [
    { id: 1, bandWeight: 1, cefrTag: 'B1', question: 'Q1', options: ['a', 'b'], correctIndex: 0, explanation: '' },
    { id: 2, bandWeight: 2, cefrTag: 'B2', question: 'Q2', options: ['a', 'b'], correctIndex: 0, explanation: '' },
    { id: 3, bandWeight: 3, cefrTag: 'C1', question: 'Q3', options: ['a', 'b'], correctIndex: 0, explanation: '' },
    { id: 4, bandWeight: 4, cefrTag: 'C2', question: 'Q4', options: ['a', 'b'], correctIndex: 0, explanation: '' },
  ];

  const b2Result = evaluatePlacementTest(questions, { 0: 0, 1: 0, 2: 0, 3: 1 });
  assert.equal(b2Result.recommendedLevel, 'B2');
  assert.equal(b2Result.weightedScorePercent, 60);

  const c2Result = evaluatePlacementTest(questions, { 0: 0, 1: 0, 2: 0, 3: 0 });
  assert.equal(c2Result.recommendedLevel, 'C2');
  assert.equal(c2Result.weightedScorePercent, 100);
});

test('buildSpacedRepetitionReview deduplicates vocab and grammar across past lessons', () => {
  const mockLesson: DailyLesson = {
    id: 'l1',
    dateKey: '2026-12-01',
    cefrLevel: 'B2',
    title: 'Precision & Synthesis',
    vocab: [
      {
        word: 'Pragmatic',
        partOfSpeech: 'Adjective',
        bengaliMeaning: 'বাস্তবধর্মী',
        cefrTag: 'C1',
        definition: 'Practical',
        collocations: ['pragmatic approach'],
        synonyms: ['sensible'],
        examples: ['Ex'],
      },
    ],
    grammar: [
      {
        ruleTitle: 'Present perfect continuous',
        levelTag: 'B2 Level',
        explanation: 'Ongoing',
        structureFormula: 'have been + verb-ing',
        examples: ['Ex'],
        comparison: {
          title: 'Comp',
          optionA: { label: 'A', example: 'A', note: 'A' },
          optionB: { label: 'B', example: 'B', note: 'B' },
        },
        commonMistake: { incorrect: 'a', correct: 'b', explanation: 'c' },
      },
    ],
    phrases: [],
    exercises: [
      {
        id: 1,
        category: 'VOCAB',
        targetRef: 'Pragmatic',
        question: 'Q',
        options: ['A', 'B'],
        correctIndex: 0,
        explanation: 'E',
      },
    ],
    scoreCorrect: 1,
    scoreTotal: 1,
    completedAt: null,
    source: 'curated',
  };

  const review = buildSpacedRepetitionReview([mockLesson, { ...mockLesson, id: 'l2', dateKey: '2026-11-30' }], 'weekly');
  assert.equal(review.lessonsIncluded, 2);
  assert.equal(review.vocabPool.length, 1);
  assert.equal(review.grammarPool.length, 1);
  assert.equal(review.reviewExercises.length, 2);
});

test('checkResearchSchedule respects Tuesday 8 AM rule and manual override', () => {
  const tueMorning = new Date('2026-12-01T09:00:00');
  const unlockedCheck = checkResearchSchedule(2, 8, tueMorning, false);
  assert.equal(unlockedCheck.isUnlocked, true);

  const monMorning = new Date('2026-11-30T09:00:00');
  const lockedCheck = checkResearchSchedule(2, 8, monMorning, false);
  assert.equal(lockedCheck.isUnlocked, false);

  const overrideCheck = checkResearchSchedule(2, 8, monMorning, true);
  assert.equal(overrideCheck.isUnlocked, true);
});
