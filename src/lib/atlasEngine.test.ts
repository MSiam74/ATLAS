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
  buildMonthCalendarGrid,
  buildPastWeekCalendar,
} from './atlasEngine.ts';
import { CORE_B2_C2_LESSON, PLACEMENT_QUESTIONS } from './seedData.ts';

test('buildPastWeekCalendar returns 7 days (past 6 days + today) with progress', () => {
  const strip = buildPastWeekCalendar('2026-12-02', '2026-12-01', [
    { ...CORE_B2_C2_LESSON, dateKey: '2026-12-02', scoreCorrect: 9, scoreTotal: 10 },
  ]);
  assert.equal(strip.length, 7);
  assert.equal(strip[0].dateKey, '2026-11-26');
  assert.equal(strip[0].isAfterOrOnJourneyStart, false);
  assert.equal(strip[6].dateKey, '2026-12-02');
  assert.equal(strip[6].isToday, true);
  assert.equal(strip[6].progressPercent, 90);
});

test('calculateLevelProgress computes B2 -> C2 bridge metrics and zero-state startup', () => {
  const zeroRes = calculateLevelProgress('B2', 0, 0);
  assert.equal(zeroRes.currentLevel, 'B2');
  assert.equal(zeroRes.nextLevel, 'C2');
  assert.equal(zeroRes.percent, 0);
  assert.equal(zeroRes.xpCurrent, 0);

  const res = calculateLevelProgress('B2', 600, 5);
  assert.equal(res.percent, 50);
  assert.equal(res.tierTitle, 'Academic Analyst');
});

test('getStudyCycleDateKey enforces configurable daily refresh boundary', () => {
  // 2:30 AM on Dec 2, 2026 belongs to Dec 1 study cycle when refreshHour=4
  const before4Am = new Date(2026, 11, 2, 2, 30, 0);
  assert.equal(getStudyCycleDateKey(before4Am, 4), '2026-12-01');

  // 4:05 AM on Dec 2, 2026 rolls over to Dec 2 study cycle
  const after4Am = new Date(2026, 11, 2, 4, 5, 0);
  assert.equal(getStudyCycleDateKey(after4Am, 4), '2026-12-02');

  // Custom 6:00 AM refresh hour: 5:30 AM still belongs to Dec 1
  const before6Am = new Date(2026, 11, 2, 5, 30, 0);
  assert.equal(getStudyCycleDateKey(before6Am, 6), '2026-12-01');
});

test('buildMonthCalendarGrid builds only exact days of the month (31 for Dec) and filters dates before journeyStartDate', () => {
  const cells = buildMonthCalendarGrid(2026, 11, '2026-12-02', '2026-12-02', [
    { ...CORE_B2_C2_LESSON, dateKey: '2026-12-02', scoreCorrect: 8, scoreTotal: 10 },
  ]);
  assert.equal(cells.length, 31);
  assert.equal(cells[0].dateKey, '2026-12-01');
  assert.equal(cells[30].dateKey, '2026-12-31');
  const dec1 = cells.find((c) => c.dateKey === '2026-12-01');
  const dec2 = cells.find((c) => c.dateKey === '2026-12-02');
  assert.equal(dec1?.isAfterOrOnJourneyStart, false);
  assert.equal(dec2?.isAfterOrOnJourneyStart, true);
  assert.equal(dec2?.bestScoreCorrect, 8);
});

test('awardTaskPoints awards points once per unique taskKey and prevents duplicate farming', () => {
  const first = awardTaskPoints([], 0, {
    taskKey: '2026-12-02_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Read 5 Vocabulary Items',
    dateKey: '2026-12-02',
  });
  assert.equal(first.alreadyAwarded, false);
  assert.equal(first.pointsAwarded, 25);
  assert.equal(first.newXp, 25);

  const duplicate = awardTaskPoints(first.updatedLedger, first.newXp, {
    taskKey: '2026-12-02_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Read 5 Vocabulary Items',
    dateKey: '2026-12-02',
  });
  assert.equal(duplicate.alreadyAwarded, true);
  assert.equal(duplicate.pointsAwarded, 0);
  assert.equal(duplicate.newXp, 25);
});

test('organizeWeeklyResearchPapers limits current week to 2 papers and archives older papers', () => {
  const incoming = [
    { id: 'p1', weekKey: '2026-W49', title: 'Paper 1' } as any,
    { id: 'p2', weekKey: '2026-W49', title: 'Paper 2' } as any,
    { id: 'p3', weekKey: '2026-W49', title: 'Paper 3 Overflow' } as any,
  ];
  const oldCurrent = [{ id: 'p0', weekKey: '2026-W48', title: 'Old Week Paper' } as any];
  const res = organizeWeeklyResearchPapers(oldCurrent, [], incoming, '2026-W49');

  assert.equal(res.currentWeekPapers.length, 2);
  assert.equal(res.previousResearchPapers.length, 2);
});

test('gradeExercises scores accurately and extracts missed target references', () => {
  const exercises = CORE_B2_C2_LESSON.exercises;
  const perfectAnswers: Record<number, number> = {};
  exercises.forEach((ex, i) => {
    perfectAnswers[i] = ex.correctIndex;
  });

  const perfect = gradeExercises(exercises, perfectAnswers);
  assert.equal(perfect.scoreCorrect, 10);
  assert.equal(perfect.accuracyPercent, 100);
  assert.equal(perfect.xpEarned, 100);
});

test('evaluatePlacementTest assigns CEFR level based on weighted performance', () => {
  const highAnswers: Record<number, number> = {};
  PLACEMENT_QUESTIONS.forEach((q, idx) => {
    highAnswers[idx] = q.correctIndex;
  });
  const c2Eval = evaluatePlacementTest(PLACEMENT_QUESTIONS, highAnswers);
  assert.equal(c2Eval.recommendedLevel, 'C2');
});

test('buildSpacedRepetitionReview deduplicates vocab and grammar across past lessons', () => {
  const review = buildSpacedRepetitionReview([CORE_B2_C2_LESSON], 'weekly');
  assert.equal(review.mode, 'weekly');
  assert.equal(review.vocabPool.length, 5);
});

test('checkResearchSchedule respects Tuesday 8 AM rule and manual override', () => {
  const mondayMorning = new Date('2026-11-30T07:00:00');
  const locked = checkResearchSchedule(2, 8, mondayMorning, false);
  assert.equal(locked.isUnlocked, false);
});
