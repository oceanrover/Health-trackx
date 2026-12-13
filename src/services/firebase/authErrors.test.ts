import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractSha1Fingerprint,
  mapFirebaseAuthError,
  mapNativeGoogleAuthCancellation,
} from './authErrors';

test('user dismissal resolves as cancelled rather than configuration abort', () => {
  const result = mapNativeGoogleAuthCancellation({
    cancelled: true,
    instantAbort: false,
  });
  assert.equal(result.cancelled, true);
  assert.match(result.error, /cancelled/i);
});

test('instant Play Services abort surfaces actionable SHA-1 diagnostics', () => {
  const result = mapNativeGoogleAuthCancellation({
    cancelled: true,
    instantAbort: true,
    detail: 'activity is cancelled by the user',
    sha1: 'AA:BB:CC:11:22',
  });
  assert.equal(result.cancelled, false);
  assert.match(result.error, /AA:BB:CC:11:22/);
  assert.match(result.error, /com\.aetherhealth\.app/);
});

test('in-progress sign-in guard preserves cancelled flag without scary failure', () => {
  const result = mapNativeGoogleAuthCancellation({
    cancelled: true,
    inProgress: true,
  });
  assert.equal(result.cancelled, true);
  assert.match(result.error, /already open/i);
});

test('Firebase auth error mapper formats popup cancellation, domain, Play Services, and Firebase errors cleanly', () => {
  assert.equal(
    mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }),
    'Google sign-in was cancelled.'
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'app.example.com'),
    /app\.example\.com/
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'localhost'),
    /hosted preview\/shared app URL/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'NO_CREDENTIAL', message: 'NO_CREDENTIAL (APK SHA-1: 12:34)' }),
    /SHA-1: 12:34/
  );
  assert.match(
    mapFirebaseAuthError({
      code: 'DEVELOPER_ERROR',
      message: 'Developer Error (10) (APK SHA-1: 36:82:AF)',
    }),
    /Developer Error \(10\)/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'SIGN_IN_FAILED', message: 'code 12500' }),
    /Support Email/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }),
    /Authentication -> Sign-in method/i
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/invalid-credential' }),
    /Web OAuth Client ID/i
  );
});

test('extractSha1Fingerprint separates 20-byte SHA-1 hash cleanly for mobile UI wrapping', () => {
  const fullSha1 = '6F:6D:E3:4F:24:99:46:E7:07:36:AD:03:E1:A2:3F:7C:7E:32:5B:12';
  const parsed = extractSha1Fingerprint(
    `No Google account credential available (APK SHA-1: ${fullSha1}).`
  );
  assert.equal(parsed.sha1, fullSha1);
  assert.doesNotMatch(parsed.summary, /6F:6D:E3/);
  assert.doesNotMatch(parsed.summary, /\s+\./);
});
