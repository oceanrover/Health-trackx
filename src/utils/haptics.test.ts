import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPTIC_THROTTLE_MS,
  createHapticGate,
  getHapticSpec,
  isHapticsEnabled,
  setHapticsEnabled,
  shouldFireHaptic,
} from './haptics';

describe('haptics helpers', () => {
  it('returns distinct native and web vibration specs per navigation action', () => {
    assert.deepEqual(getHapticSpec('section_open'), { impact: 'light', vibrateMs: 12 });
    assert.deepEqual(getHapticSpec('tab_switch'), { impact: 'selection', vibrateMs: 8 });
    assert.deepEqual(getHapticSpec('back'), { impact: 'light', vibrateMs: 7 });
    assert.deepEqual(getHapticSpec('light_tap'), { impact: 'light', vibrateMs: 10 });
    assert.deepEqual(getHapticSpec('long_press'), { impact: 'medium', vibrateMs: 22 });
    assert.deepEqual(getHapticSpec('reorder_tick'), { impact: 'selection', vibrateMs: 9 });
  });

  it('throttles duplicate haptics inside the same cooldown window', () => {
    const gate = createHapticGate(HAPTIC_THROTTLE_MS);
    assert.equal(gate.shouldTrigger(1000), true);
    assert.equal(gate.shouldTrigger(1055), false);
    assert.equal(gate.shouldTrigger(1119), false);
    assert.equal(gate.shouldTrigger(1120), true);
    assert.equal(gate.shouldTrigger(Number.NaN), false);
    gate.reset();
    assert.equal(gate.shouldTrigger(1130), true);
  });

  it('respects global haptics enabled/disabled preference', () => {
    setHapticsEnabled(false);
    assert.equal(isHapticsEnabled(), false);
    assert.equal(shouldFireHaptic(isHapticsEnabled(), true), false);
    setHapticsEnabled(true);
    assert.equal(isHapticsEnabled(), true);
    assert.equal(shouldFireHaptic(isHapticsEnabled(), true), true);
    assert.equal(shouldFireHaptic(isHapticsEnabled(), false), false);
  });
});
