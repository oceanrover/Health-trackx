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
      ? ` Add SHA-1 ${nativeResult.sha1} for com.aetherhealth.app in Firebase Console.`
      : ' Check that com.aetherhealth.app and its signing SHA-1 are added in Firebase Console.';
    const detail = nativeResult.detail ? ` (${nativeResult.detail})` : '';
    return {
      cancelled: false,
      error: `Google Play Services aborted Sign-In before account selection${detail}.${shaHint}`,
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
  return msg || 'Google Sign-In failed.';
}
