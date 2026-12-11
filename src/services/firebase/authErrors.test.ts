import test from 'node:test';
import assert from 'node:assert/strict';
import {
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

test('Firebase auth error mapper formats popup cancellation and domain errors cleanly', () => {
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
});
