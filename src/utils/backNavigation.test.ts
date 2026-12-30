import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BACK_PRIORITY,
  createBackStack,
  shouldCommitBackSwipe,
  shouldStartEdgeBackSwipe,
} from './backNavigation';

describe('backNavigation helpers', () => {
  it('detects left-edge swipe starts accurately', () => {
    assert.equal(shouldStartEdgeBackSwipe(0), true);
    assert.equal(shouldStartEdgeBackSwipe(18), true);
    assert.equal(shouldStartEdgeBackSwipe(36), true);
    assert.equal(shouldStartEdgeBackSwipe(37), false);
    assert.equal(shouldStartEdgeBackSwipe(-4), false);
    assert.equal(shouldStartEdgeBackSwipe(Number.NaN), false);
  });

  it('commits horizontal back swipes by distance or flick velocity while ignoring vertical scrolls', () => {
    assert.equal(shouldCommitBackSwipe(80, 10, 0.1), true);
    assert.equal(shouldCommitBackSwipe(42, 8, 0.6), true);
    assert.equal(shouldCommitBackSwipe(30, 0, 0.8), false);
    assert.equal(shouldCommitBackSwipe(50, 4, 0.2), false);
    assert.equal(shouldCommitBackSwipe(90, 90, 0.5), false);
    assert.equal(shouldCommitBackSwipe(-80, 0, 0.9), false);
  });

  it('dispatches highest-priority handler first and falls through when declined', () => {
    const stack = createBackStack();
    const calls: string[] = [];

    const unsubTab = stack.register(BACK_PRIORITY.NON_HOME_TAB, () => {
      calls.push('tab');
      return true;
    });
    const unsubSheet = stack.register(BACK_PRIORITY.DETAIL_SHEET, () => {
      calls.push('sheet');
      return true;
    });
    stack.register(BACK_PRIORITY.UPDATE_SHEET, () => {
      calls.push('update-skip');
      return false;
    });

    assert.equal(stack.dispatch(), true);
    assert.deepEqual(calls, ['update-skip', 'sheet']);

    unsubSheet();
    calls.length = 0;
    assert.equal(stack.dispatch(), true);
    assert.deepEqual(calls, ['update-skip', 'tab']);

    unsubTab();
    calls.length = 0;
    assert.equal(stack.dispatch(), false);
    assert.deepEqual(calls, ['update-skip']);
  });
});
