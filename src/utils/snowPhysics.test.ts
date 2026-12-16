import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SNOW_COLLECTION_INITIAL_DUSTING,
  advanceSnowCollection,
  createInitialShakeState,
  createSnowScatterParticles,
  evaluateMotionShake,
} from './snowPhysics.ts';

test('advanceSnowCollection accumulates smoothly from dusting toward full cap 1.0', () => {
  const s1 = advanceSnowCollection(SNOW_COLLECTION_INITIAL_DUSTING, 1.5, false);
  assert.ok(s1 > SNOW_COLLECTION_INITIAL_DUSTING, 'should grow over elapsed time');
  assert.ok(s1 < 1, 'should not instantaneously hit full cap');

  let level = 0;
  for (let i = 0; i < 40; i++) {
    level = advanceSnowCollection(level, 1.0, false);
  }
  assert.equal(level, 1, 'should clamp cleanly at 1.0');
});

test('advanceSnowCollection honors reduceMotion with gentle static frost', () => {
  const reduced = advanceSnowCollection(0.1, 1.0, true);
  assert.equal(reduced, 0.1);
  const initialReduced = advanceSnowCollection(0, 1.0, true);
  assert.equal(initialReduced, 0.28);
});

test('evaluateMotionShake ignores stationary gravity & gentle walking steps', () => {
  let state = createInitialShakeState();
  // Resting phone on table (gravity only along Z)
  const r1 = evaluateMotionShake({ x: 0.1, y: 0.2, z: 9.81 }, state, 1000);
  assert.equal(r1.triggered, false);
  state = r1.nextState;

  // Normal gentle step oscillation
  const r2 = evaluateMotionShake({ x: 1.4, y: -1.1, z: 11.2 }, state, 1250);
  assert.equal(r2.triggered, false);
});

test('evaluateMotionShake triggers on strong linear or gravity-included mobile shake and respects cooldown', () => {
  let state = createInitialShakeState();
  const base = evaluateMotionShake({ x: 0, y: 0, z: 9.81 }, state, 1000);
  state = base.nextState;

  // Rapid wrist shake spike
  const shake1 = evaluateMotionShake({ x: 18.5, y: -12.0, z: 14.2 }, state, 1180);
  assert.equal(shake1.triggered, true);
  assert.ok(shake1.impulseMagnitude >= 16.5);
  state = shake1.nextState;

  // Subsequent rebound inside 700ms cooldown should not double-trigger
  const rebound = evaluateMotionShake({ x: -19.2, y: 11.0, z: 6.0 }, state, 1360);
  assert.equal(rebound.triggered, false);
  state = rebound.nextState;

  // Linear acceleration shake after cooldown triggers again
  const shake2 = evaluateMotionShake({ x: 16.2, y: 4.5, z: -3.2, linear: true }, state, 2100);
  assert.equal(shake2.triggered, true);
});

test('createSnowScatterParticles returns deterministic non-empty burst offsets across nav width', () => {
  const particles = createSnowScatterParticles(12);
  assert.equal(particles.length, 12);
  assert.ok(particles.every((p) => p.dy < 0 && p.leftPct >= 4 && p.leftPct <= 96));
});
