import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_VERSION,
  CURRENT_RELEASE_HIGHLIGHTS,
  compareAppVersions,
  computeAndroidVersionCode,
  formatDisplayVersion,
  formatVersionTag,
  parseAppVersion,
  parseReleaseNotesLines,
} from './appVersion';

test('APP_VERSION follows CalVer YYYY.MM.BUILD pattern', () => {
  assert.match(APP_VERSION, /^20\d{2}\.(0[1-9]|1[0-2])\.\d+$/);
  assert.equal(parseAppVersion(APP_VERSION).isCalVer, true);
});

test('compareAppVersions orders CalVer releases and upgrades cleanly past legacy SemVer', () => {
  assert.equal(compareAppVersions('2026.12.1', '1.0.99'), 1);
  assert.equal(compareAppVersions('2026.12.10', '2026.12.2'), 1);
  assert.equal(compareAppVersions('2027.01.1', '2026.12.99'), 1);
  assert.equal(compareAppVersions('v2026.12.1', '2026.12.1'), 0);
  assert.equal(compareAppVersions('2026.12.1-beta.1', '2026.12.1'), -1);
});

test('formatDisplayVersion and formatVersionTag format web and native build badges cleanly', () => {
  assert.equal(formatVersionTag('2026.12.1'), 'v2026.12.1');
  assert.equal(formatVersionTag('v2026.12.2'), 'v2026.12.2');
  assert.equal(formatDisplayVersion('2026.12.1', 'web'), '2026.12.1 · Stable');
  assert.equal(formatDisplayVersion('2026.12.1', '42'), '2026.12.1 · Build 42');
});

test('computeAndroidVersionCode produces strictly monotonic sortable integer codes', () => {
  const c1 = computeAndroidVersionCode(2026, 12, 1);
  const c2 = computeAndroidVersionCode(2026, 12, 2);
  const c3 = computeAndroidVersionCode(2027, 1, 1);
  assert.ok(c2 > c1);
  assert.ok(c3 > c2);
  assert.equal(c1, 202612001);
});

test('CURRENT_RELEASE_HIGHLIGHTS lists changes and parseReleaseNotesLines strips markdown bullets', () => {
  assert.ok(CURRENT_RELEASE_HIGHLIGHTS.length >= 4);
  for (const item of CURRENT_RELEASE_HIGHLIGHTS) {
    assert.ok(item.title.trim().length > 0);
    assert.ok(item.detail.trim().length > 0);
  }
  const parsed = parseReleaseNotesLines('# v2026.12.2\n- Minimal icon\n* Realistic snow\n1. Bouncy UI\n\n');
  assert.deepEqual(parsed, ['Minimal icon', 'Realistic snow', 'Bouncy UI']);
});

