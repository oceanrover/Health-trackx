export interface GoogleAuthNativeErrorShape {
  cancelled?: boolean;
  inProgress?: boolean;
  instantAbort?: boolean;
  detail?: string;
  sha1?: string;
}

export function mapNativeGoogleAuthCancellation(
  nativeResult: GoogleAuthNativeErrorShape
): { cancelled: boolean; error: string } {
  if (nativeResult.inProgress) {
    return {
      cancelled: true,
      error: 'Google Sign-In is already open. Finish or dismiss the active prompt.',
    };
  }
  if (nativeResult.instantAbort) {
    const shaHint = nativeResult.sha1
      ? ` APK SHA-1: ${nativeResult.sha1} (package com.aetherhealth.app).`
      : ' Check that com.aetherhealth.app and its signing SHA-1 are registered in your Firebase project.';
    const detail = nativeResult.detail ? ` (${nativeResult.detail})` : '';
    return {
      cancelled: false,
      error: `Google Play Services blocked Sign-In${detail}.${shaHint} Android APKs require an Android app + SHA-1 registered in Firebase Console (AI Studio's default web backend does not include Android SHA-1 keys). Use your own Firebase project config for APK cloud sync, or use the web app / offline mode.`,
    };
  }
  return {
    cancelled: true,
    error: 'Google sign-in was cancelled. Tap Continue with Google anytime to retry.',
  };
}

export function mapFirebaseAuthError(error: unknown, hostname = 'this domain'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  const rawMsg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : String(error ?? '');
  const msg = rawMsg;

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled.';
  }
  if (code === 'auth/unauthorized-domain') {
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `Domain "${hostname}" is not authorized in this Firebase project. Open the hosted preview/shared app URL for Google Sign-In, or continue offline.`;
    }
    return `Domain "${hostname}" is not authorized in Firebase Auth settings.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google. Check your internet connection.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Google Sign-In popup is blocked by this browser environment.';
  }
  if (code === 'NO_CREDENTIAL' || msg.includes('NO_CREDENTIAL')) {
    return msg.includes('SHA-1')
      ? msg
      : 'No Google account credential available on this phone, or your APK SHA-1 fingerprint is not yet added in Firebase Console.';
  }
  if (msg.includes('28444') || /developer[_ ]?error/i.test(msg)) {
    return `Google Play Services Developer Error (28444): package com.aetherhealth.app, APK SHA-1, or Web OAuth Client ID do not match in Firebase Console. ${msg}`;
  }
  if (code === 'auth/api-key-not-valid' || /api-key-not-valid/i.test(msg)) {
    return 'Firebase API key is invalid for this project. Check your Firebase configuration in Profile & Settings.';
  }
  return msg || 'Google Sign-In failed.';
}

export function extractSha1Fingerprint(message: string | null | undefined): {
  summary: string;
  sha1: string | null;
} {
  if (!message) return { summary: '', sha1: null };
  const match = message.match(/\b([0-9A-F]{2}(?::[0-9A-F]{2}){19})\b/i);
  if (!match) {
    return { summary: message, sha1: null };
  }
  const sha1 = match[1].toUpperCase();
  const cleaned = message
    .replace(/\(\s*APK SHA-1:\s*[0-9A-F:]+\s*\)/gi, '')
    .replace(/APK SHA-1:\s*[0-9A-F:]+\s*(?:\([^)]*\))?\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return {
    summary: cleaned || message,
    sha1,
  };
}
