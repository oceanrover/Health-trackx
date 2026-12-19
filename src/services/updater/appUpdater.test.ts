import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareSemver,
  evaluateReleasePayload,
  formatRelativeTime,
  pickBestReleaseFromList,
} from './appUpdater';

test('compareSemver orders major, minor, patch and prereleases cleanly', () => {
  assert.equal(compareSemver('1.0.15', '1.0.14'), 1);
  assert.equal(compareSemver('v1.0.15', '1.0.15'), 0);
  assert.equal(compareSemver('1.0.14', '1.0.15'), -1);
  assert.equal(compareSemver('1.1.0-beta.1', '1.1.0'), -1);
});

test('pickBestReleaseFromList skips drafts and prefers releases containing an APK asset', () => {
  const picked = pickBestReleaseFromList([
    { tag_name: 'v1.0.20', draft: true, assets: [{ name: 'Aether-Health.apk' }] },
    { tag_name: 'v1.0.19', draft: false, assets: [{ name: 'notes.txt' }] },
    {
      tag_name: 'v1.0.18',
      draft: false,
      assets: [{ name: 'Aether-Health.apk', browser_download_url: 'https://example.com/app.apk' }],
    },
  ]);
  assert.equal(picked?.tag_name, 'v1.0.18');
});

test('evaluateReleasePayload detects newer release and extracts APK metadata', () => {
  const res = evaluateReleasePayload(
    {
      tag_name: 'v1.0.18',
      body: 'Fixed Google Sign-In and updater',
      html_url: 'https://github.com/oceanrover/Health-trackx/releases/tag/v1.0.18',
      assets: [
        {
          name: 'Aether-Health.apk',
          browser_download_url:
            'https://github.com/oceanrover/Health-trackx/releases/download/v1.0.18/Aether-Health.apk',
          size: 12_500_000,
        },
      ],
    },
    '1.0.17'
  );
  assert.equal(res.status, 'update_available');
  if (res.status === 'update_available') {
    assert.equal(res.release.versionTag, 'v1.0.18');
    assert.equal(res.release.apkName, 'Aether-Health.apk');
    assert.equal(res.release.apkSizeBytes, 12_500_000);
  }
});

test('evaluateReleasePayload reports up_to_date when installed version matches latest tag', () => {
  const res = evaluateReleasePayload({ tag_name: 'v1.0.18' }, '1.0.18');
  assert.equal(res.status, 'up_to_date');
});

test('formatRelativeTime returns accurate human-readable intervals', () => {
  assert.equal(formatRelativeTime(null), 'Never checked');
  assert.equal(formatRelativeTime(Date.now() - 10_000), 'Just now');
  assert.equal(formatRelativeTime(Date.now() - 5 * 60 * 1000), '5 min ago');
});

test('evaluateReleasePayload detects newer CalVer release over legacy SemVer build', () => {
  const res = evaluateReleasePayload({ tag_name: 'v2026.12.2' }, '2026.12.1');
  assert.equal(res.status, 'update_available');
  const upgradeFromLegacy = evaluateReleasePayload({ tag_name: 'v2026.12.1' }, '1.0.25');
  assert.equal(upgradeFromLegacy.status, 'update_available');
});
