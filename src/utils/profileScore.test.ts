import test from 'node:test';
import assert from 'node:assert/strict';
import { BADGE_CATALOG, computeProfileScoreSummary } from './profileScore';

test('returns clean starter baseline when user has zero activity', () => {
  const res = computeProfileScoreSummary({
    unlockedBadges: [],
    streakDays: 0,
    bestStepsCount: 0,
    todayReadiness: null,
    totalWorkouts: 0,
  });

  assert.equal(res.score, 0);
  assert.equal(res.level, 1);
  assert.equal(res.tier, 'Starter');
  assert.equal(res.unlockedCount, 0);
  assert.equal(res.totalBadges, BADGE_CATALOG.length);
  assert.equal(res.levelProgress, 0);
  assert.equal(res.pointsToNextLevel, 200);
});

test('deduplicates unlocked badges and adds activity bonuses accurately', () => {
  const res = computeProfileScoreSummary({
    unlockedBadges: ['steps_first_5k', 'steps_first_5k', 'water_goal', 'unknown_badge'],
    streakDays: 2,
    bestStepsCount: 6500,
    todayReadiness: 70,
    totalWorkouts: 1,
  });

  // medals: 120 + 150 = 270
  // activity: streak 70 + steps (13*10=130) + workout 25 + readiness 70 = 295
  assert.equal(res.unlockedCount, 2);
  assert.equal(res.medalPoints, 270);
  assert.equal(res.activityPoints, 295);
  assert.equal(res.score, 565);
  assert.equal(res.tier, 'Steady');
  assert.equal(res.level, 3);
  assert.equal(res.pointsToNextLevel, 35);
});

test('reaches Peak tier when all badges and strong consistency are earned', () => {
  const res = computeProfileScoreSummary({
    unlockedBadges: BADGE_CATALOG.map((b) => b.id),
    streakDays: 14,
    bestStepsCount: 15000,
    todayReadiness: 95,
    totalWorkouts: 10,
  });

  assert.equal(res.unlockedCount, BADGE_CATALOG.length);
  assert.equal(res.medalPoints, 1000);
  assert.equal(res.tier, 'Peak');
  assert.ok(res.levelProgress >= 0 && res.levelProgress <= 1);
});

test('clamps negative or out-of-range inputs safely', () => {
  const res = computeProfileScoreSummary({
    unlockedBadges: [],
    streakDays: -4,
    bestStepsCount: -200,
    todayReadiness: 140,
    totalWorkouts: -2,
  });

  assert.equal(res.activityPoints, 100);
  assert.equal(res.score, 100);
  assert.equal(res.tier, 'Starter');
});
