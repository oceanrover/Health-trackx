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
      error: `Google Play Services blocked Sign-In${detail}.${shaHint} Register an Android app for com.aetherhealth.app with this SHA-1 in Firebase Console, or import your google-services.json in Firebase Setup.`,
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
  if (code === 'auth/network-request-failed' || code === 'NETWORK_ERROR') {
    return 'Network error while connecting to Google. Check your internet connection.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Google Sign-In popup is blocked by this browser environment.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is disabled in this Firebase project. Enable Google under Firebase Console -> Authentication -> Sign-in method.';
  }
  if (code === 'auth/invalid-credential' || /invalid[_ ]?id[_ ]?token/i.test(msg)) {
    return 'Google ID token could not be verified by Firebase. Verify your Web OAuth Client ID matches the active Firebase project.';
  }
  const shaMatch = msg.match(/APK SHA-1:\s*([0-9A-F:]+)/i);
  const safeShaSuffix = shaMatch ? ` (APK SHA-1: ${shaMatch[1].toUpperCase()})` : '';

  if (code === 'PROVIDER_CONFIG') {
    return 'Google Play Services is unavailable or needs updating on this phone.';
  }
  if (code === 'SIGN_IN_FAILED' || msg.includes('12500')) {
    return `Google Sign-In failed (code 12500). Enable Google Sign-In and set a Support Email in Firebase Console -> Project Settings.${safeShaSuffix}`;
  }
  if (code === 'NO_CREDENTIAL' || msg.includes('NO_CREDENTIAL')) {
    return shaMatch
      ? `No Google account credential available on this phone${safeShaSuffix}.`
      : 'No Google account credential available on this device.';
  }
  if (
    code === 'DEVELOPER_ERROR' ||
    msg.includes('28444') ||
    /developer[_ ]?error/i.test(msg)
  ) {
    const devCodeMatch = msg.match(/Developer Error\s*\((\d+)\)/i);
    const codeLabel = devCodeMatch ? `Developer Error (${devCodeMatch[1]})` : 'Developer Error';
    return `Google Play Services ${codeLabel}: verify package com.aetherhealth.app, APK SHA-1, and Web OAuth Client ID in Firebase Console.${safeShaSuffix}`;
  }
  if (code === 'auth/api-key-not-valid' || /api-key-not-valid/i.test(msg)) {
    return 'Authentication configuration is invalid. Check your project settings.';
  }
  return 'Service temporarily unavailable. Try again.';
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
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return {
    summary: cleaned || message,
    sha1,
  };
}
