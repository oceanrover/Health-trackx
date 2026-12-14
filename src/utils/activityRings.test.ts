import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActivitySemiRings,
  buildSemiCirclePath,
  computeSemiCircleTip,
  deriveCaloriesTarget,
  SEMI_RING_CX,
  SEMI_RING_CY,
} from './activityRings';

test('buildSemiCirclePath anchors left to right over top center', () => {
  const path = buildSemiCirclePath(132, 134, 112);
  assert.equal(path, 'M 20 134 A 112 112 0 0 1 244 134');
});

test('computeSemiCircleTip maps 0, 0.5, and 1 accurately along the top arch', () => {
  const left = computeSemiCircleTip(132, 134, 100, 0);
  assert.equal(left.x, 32);
  assert.equal(left.y, 134);

  const apex = computeSemiCircleTip(132, 134, 100, 0.5);
  assert.equal(apex.x, 132);
  assert.equal(apex.y, 34);

  const right = computeSemiCircleTip(132, 134, 100, 1);
  assert.equal(right.x, 232);
  assert.equal(right.y, 134);
});

test('buildActivitySemiRings integrates steps, kcal, and active into three distinct liquid colors', () => {
  const rings = buildActivitySemiRings({
    steps: 5000,
    stepsTarget: 10000,
    caloriesKcal: 225,
    activeMinutes: 45,
  });

  assert.equal(rings.length, 3);
  assert.deepEqual(
    rings.map((r) => r.id),
    ['steps', 'kcal', 'active']
  );

  // Distinct liquid palettes
  const starts = new Set(rings.map((r) => r.colorStart));
  const ends = new Set(rings.map((r) => r.colorEnd));
  assert.equal(starts.size, 3);
  assert.equal(ends.size, 3);

  // Concentric ordering (outer steps > middle kcal > inner active)
  assert.ok(rings[0].radius > rings[1].radius);
  assert.ok(rings[1].radius > rings[2].radius);

  // Ratios & percentages
  assert.equal(rings[0].pct, 50);
  assert.equal(rings[1].target, deriveCaloriesTarget(10000));
  assert.equal(rings[1].pct, 50);
  assert.equal(rings[2].pct, 100);
  assert.equal(rings[2].strokeDashoffset, 0);
});

test('buildActivitySemiRings keeps minimum liquid cap at zero and clamps overflow above 100%', () => {
  const zeroRings = buildActivitySemiRings({
    steps: 0,
    stepsTarget: 10000,
    caloriesKcal: 0,
    activeMinutes: 0,
    isLightTheme: true,
  });

  for (const ring of zeroRings) {
    assert.equal(ring.pct, 0);
    assert.ok(ring.visualRatio > 0 && ring.visualRatio < 0.05);
    assert.ok(ring.tipX < SEMI_RING_CX);
    assert.ok(ring.tipY <= SEMI_RING_CY);
  }

  const overRings = buildActivitySemiRings({
    steps: 18500,
    stepsTarget: 10000,
    caloriesKcal: 900,
    activeMinutes: 120,
  });
  for (const ring of overRings) {
    assert.equal(ring.pct, 100);
    assert.equal(ring.ratio, 1);
    assert.equal(ring.strokeDashoffset, 0);
  }
});
