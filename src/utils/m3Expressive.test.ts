import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScallopPath, buildWavyPath, clampProgress } from './m3Expressive';

test('clampProgress safely bounds non-finite and out-of-range ratios', () => {
  assert.equal(clampProgress(-0.5), 0);
  assert.equal(clampProgress(0.42), 0.42);
  assert.equal(clampProgress(1.8), 1);
  assert.equal(clampProgress(Number.NaN), 0);
});

test('buildWavyPath produces a valid continuous SVG path within bounds', () => {
  const d = buildWavyPath(120, 14, 24, 3);
  assert.ok(d.startsWith('M0.0,'));
  assert.ok(d.includes('L120.0,'));
  assert.ok(!d.includes('NaN'));
});

test('buildScallopPath generates a closed multi-lobe SVG path', () => {
  const d = buildScallopPath(64, 10, 0.08);
  assert.ok(d.startsWith('M'));
  assert.ok(d.endsWith('Z'));
  assert.ok(!d.includes('NaN'));
});
