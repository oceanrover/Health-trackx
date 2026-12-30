import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { HomeCardConfig } from '../types/health';
import {
  findCardIdAtPoint,
  isLongPressCanceled,
  reorderHomeCards,
} from './homeLayout';

const SAMPLE_CARDS: HomeCardConfig[] = [
  { id: 'steps_hero', label: 'Daily Steps Ring', visible: true },
  { id: 'activity', label: 'Today Activity', visible: true },
  { id: 'water', label: 'Hydration', visible: false },
  { id: 'sleep', label: 'Sleep', visible: true },
];

describe('homeLayout helpers', () => {
  it('reorders cards cleanly without mutating input or dropping hidden widgets', () => {
    const originalIds = SAMPLE_CARDS.map((c) => c.id);
    const movedForward = reorderHomeCards(SAMPLE_CARDS, 'steps_hero', 'sleep');
    assert.deepEqual(
      movedForward.map((c) => c.id),
      ['activity', 'water', 'sleep', 'steps_hero']
    );
    assert.deepEqual(
      SAMPLE_CARDS.map((c) => c.id),
      originalIds
    );
    assert.equal(movedForward.find((c) => c.id === 'water')?.visible, false);

    const movedBack = reorderHomeCards(movedForward, 'steps_hero', 'activity');
    assert.deepEqual(
      movedBack.map((c) => c.id),
      ['steps_hero', 'activity', 'water', 'sleep']
    );

    assert.equal(reorderHomeCards(SAMPLE_CARDS, 'sleep', 'sleep'), SAMPLE_CARDS);
  });

  it('detects when pointer movement cancels a pending long press', () => {
    assert.equal(isLongPressCanceled(0, 0), false);
    assert.equal(isLongPressCanceled(6, 8), false);
    assert.equal(isLongPressCanceled(13, 0), true);
    assert.equal(isLongPressCanceled(0, -15), true);
    assert.equal(isLongPressCanceled(Number.NaN, 0), true);
  });

  it('hit-tests widget rects reliably at viewport coordinates', () => {
    const rects = [
      { id: 'activity' as const, left: 0, top: 0, right: 180, bottom: 170 },
      { id: 'sleep' as const, left: 196, top: 0, right: 376, bottom: 170 },
    ];
    assert.equal(findCardIdAtPoint(rects, 90, 80), 'activity');
    assert.equal(findCardIdAtPoint(rects, 250, 120), 'sleep');
    assert.equal(findCardIdAtPoint(rects, 188, 80), null);
    assert.equal(findCardIdAtPoint(rects, 90, 220), null);
  });
});
