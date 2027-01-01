import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NEW_YEAR_PALETTE_DARK,
  NEW_YEAR_PALETTE_LIGHT,
  computeFireworkBurstParticles,
  computeNewYearSparkleCount,
  formatCountdownUnit,
  getNewYear2027Countdown,
  getNewYearPalette,
  isNewYear2027Window,
  shouldAutoLaunchFirework,
} from './newYear2027';

test('isNewYear2027Window identifies seasonal dates accurately', () => {
  assert.equal(isNewYear2027Window(new Date(2026, 11, 27, 23, 59, 59)), false);
  assert.equal(isNewYear2027Window(new Date(2026, 11, 28, 0, 0, 0)), true);
  assert.equal(isNewYear2027Window(new Date(2026, 11, 31, 22, 22, 0)), true);
  assert.equal(isNewYear2027Window(new Date(2027, 0, 1, 0, 0, 1)), true);
  assert.equal(isNewYear2027Window(new Date(2027, 0, 7, 23, 59, 59)), true);
  assert.equal(isNewYear2027Window(new Date(2027, 0, 8, 0, 0, 0)), false);
});

test('getNewYear2027Countdown computes remaining time before midnight and flips on 2027', () => {
  const before = getNewYear2027Countdown(new Date(2026, 11, 31, 22, 22, 15));
  assert.equal(before.isNewYear, false);
  assert.equal(before.days, 0);
  assert.equal(before.hours, 1);
  assert.equal(before.minutes, 37);
  assert.equal(before.seconds, 45);
  assert.equal(before.title, 'New Year 2027');

  const multiDay = getNewYear2027Countdown(new Date(2026, 11, 29, 12, 0, 0));
  assert.equal(multiDay.isNewYear, false);
  assert.equal(multiDay.days, 2);
  assert.equal(multiDay.hours, 12);

  const atMidnight = getNewYear2027Countdown(new Date(2027, 0, 1, 0, 0, 0));
  assert.equal(atMidnight.isNewYear, true);
  assert.equal(atMidnight.totalRemainingMs, 0);
  assert.equal(atMidnight.title, 'Happy New Year 2027');

  const after = getNewYear2027Countdown(new Date(2027, 0, 2, 9, 30, 0));
  assert.equal(after.isNewYear, true);
  assert.equal(after.seconds, 0);
});

test('formatCountdownUnit pads safely', () => {
  assert.equal(formatCountdownUnit(0), '00');
  assert.equal(formatCountdownUnit(7), '07');
  assert.equal(formatCountdownUnit(23), '23');
  assert.equal(formatCountdownUnit(-4), '00');
  assert.equal(formatCountdownUnit(Number.NaN), '00');
});

test('computeFireworkBurstParticles produces bounded radial chrysanthemum and willow particles', () => {
  let seed = 0.27;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const particles = computeFireworkBurstParticles(180, 200, 40, NEW_YEAR_PALETTE_DARK, rng);
  assert.equal(particles.length, 40);
  const willowCount = particles.filter((p) => p.isWillow).length;
  assert.ok(willowCount > 0 && willowCount < particles.length);
  for (const p of particles) {
    assert.equal(p.x, 180);
    assert.equal(p.y, 200);
    assert.ok(Number.isFinite(p.vx) && Number.isFinite(p.vy));
    assert.ok(p.maxLife > 0 && p.life === p.maxLife);
    assert.ok(NEW_YEAR_PALETTE_DARK.includes(p.color));
  }
  assert.deepEqual(getNewYearPalette('light'), NEW_YEAR_PALETTE_LIGHT);
  assert.deepEqual(getNewYearPalette('dark'), NEW_YEAR_PALETTE_DARK);
});

test('computeNewYearSparkleCount and shouldAutoLaunchFirework guard bounds cleanly', () => {
  assert.equal(computeNewYearSparkleCount(390, 844), 17);
  assert.equal(computeNewYearSparkleCount(1920, 1080), 34);
  assert.equal(computeNewYearSparkleCount(0, -100), 17);

  assert.equal(shouldAutoLaunchFirework(5000, 4000, 1, 3), true);
  assert.equal(shouldAutoLaunchFirework(3000, 4000, 0, 3), false);
  assert.equal(shouldAutoLaunchFirework(5000, 4000, 3, 3), false);
});
