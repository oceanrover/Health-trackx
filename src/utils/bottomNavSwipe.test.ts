import assert from 'node:assert/strict';
import test from 'node:test';
import { computeDragFraction, resolveSwipeTargetIndex } from './bottomNavSwipe.ts';

test('computeDragFraction maps pointer X cleanly across 4 nav tabs and clamps bounds', () => {
  assert.equal(computeDragFraction(50, 0, 400, 4), 0);
  assert.equal(computeDragFraction(150, 0, 400, 4), 1);
  assert.equal(computeDragFraction(250, 0, 400, 4), 2);
  assert.equal(computeDragFraction(350, 0, 400, 4), 3);

  assert.equal(computeDragFraction(-40, 0, 400, 4), 0);
  assert.equal(computeDragFraction(460, 0, 400, 4), 3);
});

test('resolveSwipeTargetIndex prevents velocity overshoot and advances short quick flicks cleanly', () => {
  // Fast drag from tab 3 stopping at 0.96 (right on tab 1) must NOT overshoot to 0
  assert.equal(
    resolveSwipeTargetIndex({
      startIndex: 3,
      currentFraction: 0.96,
      velocityPxPerMs: -3.5,
      totalDeltaX: -200,
      itemCount: 4,
    }),
    1
  );

  // Fast drag from tab 0 stopping at 1.06 (right on tab 1) must NOT overshoot to 2
  assert.equal(
    resolveSwipeTargetIndex({
      startIndex: 0,
      currentFraction: 1.06,
      velocityPxPerMs: 3.5,
      totalDeltaX: 106,
      itemCount: 4,
    }),
    1
  );

  // Fast short flick from tab 0 advances to tab 1 even if finger lifted before midpoint
  assert.equal(
    resolveSwipeTargetIndex({
      startIndex: 0,
      currentFraction: 0.32,
      velocityPxPerMs: 0.45,
      totalDeltaX: 32,
      itemCount: 4,
    }),
    1
  );

  // Fast short leftward flick from tab 2 returns to tab 1
  assert.equal(
    resolveSwipeTargetIndex({
      startIndex: 2,
      currentFraction: 1.72,
      velocityPxPerMs: -0.42,
      totalDeltaX: -28,
      itemCount: 4,
    }),
    1
  );

  // Flick past edges clamps cleanly
  assert.equal(
    resolveSwipeTargetIndex({
      startIndex: 3,
      currentFraction: 3,
      velocityPxPerMs: 0.8,
      totalDeltaX: 50,
      itemCount: 4,
    }),
    3
  );
});
