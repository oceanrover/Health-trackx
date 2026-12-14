import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { extractSha1Fingerprint } from '../services/firebase/authErrors';
import { CustomFirebaseSheet } from './CustomFirebaseSheet';

export function GoogleStartupScreen() {
  const { signInGoogle, continueWithoutGoogle, cloudError, activeFirebaseSummary } = useHealth();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localCancelled, setLocalCancelled] = useState(false);
  const [copiedSha1, setCopiedSha1] = useState(false);
  const [firebaseSheetOpen, setFirebaseSheetOpen] = useState(false);

  const errorText = localError || cloudError;
  const parsedError = useMemo(() => extractSha1Fingerprint(errorText), [errorText]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setLocalError(null);
    setLocalCancelled(false);
    setCopiedSha1(false);
    const res = await signInGoogle();
    if (!res.ok && res.error) {
      setLocalCancelled(Boolean(res.cancelled));
      setLocalError(res.error);
    }
    setBusy(false);
  };

  const handleCopySha1 = async () => {
    if (!parsedError.sha1) return;
    try {
      await navigator.clipboard?.writeText(parsedError.sha1);
      setCopiedSha1(true);
      window.setTimeout(() => setCopiedSha1(false), 2000);
    } catch {
      // Clipboard unavailable in restricted WebView
    }
  };

  return (
    <div className="min-h-screen w-full oneui-canvas oneui-text-primary flex flex-col justify-between px-5 py-4 md:px-10 md:py-8 overflow-x-hidden relative">
      {/* Minimal Header — zero pill clutter */}
      <header className="w-full max-w-[440px] md:max-w-4xl mx-auto flex items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[11px] oneui-card flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path
                d="M4 17H10.5L13.5 9.5L17 22.5L20.5 13.5L23 17H28"
                stroke="var(--accent-soft)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="font-display text-[17px] font-bold tracking-tight oneui-text-primary whitespace-nowrap">
            Aether Health
          </span>
        </div>
        <span className="font-label text-[12px] oneui-text-secondary whitespace-nowrap">
          Private · Cloud optional
        </span>
      </header>

      {/* Main Content — single centered column on mobile, balanced 2-column studio on desktop */}
      <main className="w-full max-w-[440px] md:max-w-4xl mx-auto my-auto py-4 md:py-8 relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-12 items-center">
        {/* Left / Hero Column */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="md:col-span-6 flex flex-col items-center md:items-start text-center md:text-left gap-3 md:gap-4"
        >
          <div className="relative w-16 h-16 md:w-[72px] md:h-[72px] rounded-full oneui-card oneui-card-hero flex items-center justify-center">
            <svg className="w-9 h-9" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M8 34H18.5L23.5 19L30.5 45L37.5 24L42.5 34H56"
                stroke="var(--accent-primary)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="space-y-1.5 md:space-y-2">
            <h1 className="font-headline text-[28px] md:text-[38px] leading-[1.12] font-extrabold tracking-tight oneui-text-primary">
              Your daily vitals, synced cleanly
            </h1>
            <p className="font-body text-[13px] md:text-[15px] oneui-text-secondary leading-relaxed max-w-md">
              Connect your Google account to back up steps, workouts, sleep, and body metrics across updates, or track everything privately on your device.
            </p>
          </div>

          {/* Primary & Secondary Actions placed neatly below hero on desktop */}
          <div className="w-full hidden md:flex flex-col gap-3 pt-2 max-w-sm">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="pebble-spring w-full min-h-[50px] px-5 rounded-full bg-white/95 text-[#0F172A] font-label text-[14px] font-bold flex items-center justify-center gap-3 shadow-lg border border-white/80 disabled:opacity-65 whitespace-nowrap"
            >
              <GoogleMark />
              <span>{busy ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={continueWithoutGoogle}
              className="pebble-spring w-full min-h-[46px] px-5 rounded-full oneui-card font-label text-[13px] font-semibold oneui-text-primary hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              Continue offline without Google
            </button>
          </div>
        </motion.div>

        {/* Right / Architectural Capabilities + Mobile Actions */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="md:col-span-6 flex flex-col gap-3.5 md:gap-4 min-w-0"
        >
          <section className="oneui-card oneui-card-hero divide-y oneui-divider overflow-hidden">
            <div className="px-4 py-3.5 md:py-4 flex items-start gap-3">
              <span
                className="w-9 h-9 rounded-[12px] oneui-subsurface flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <span
                  className="material-symbols-rounded text-[19px]"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  cloud_sync
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-[14px] font-bold oneui-text-primary">
                  Encrypted Cloud Restore
                </p>
                <p className="font-body text-[12px] oneui-text-secondary mt-0.5 leading-snug md:leading-relaxed">
                  Syncs goals, daily activity logs, and weight history to your private account.
                </p>
              </div>
            </div>

            <div className="px-4 py-3.5 md:py-4 flex items-start gap-3">
              <span
                className="w-9 h-9 rounded-[12px] oneui-subsurface flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <span className="material-symbols-rounded text-[19px] text-[#25C77A]">
                  directions_walk
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-[14px] font-bold oneui-text-primary">
                  Real Hardware Telemetry
                </p>
                <p className="font-body text-[12px] oneui-text-secondary mt-0.5 leading-snug md:leading-relaxed">
                  Hardware step counter, live GPS workout routes, and Health Connect support.
                </p>
              </div>
            </div>

            <div className="px-4 py-3.5 md:py-4 flex items-start gap-3">
              <span
                className="w-9 h-9 rounded-[12px] oneui-subsurface flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <span className="material-symbols-rounded text-[19px] text-[#8B7CFF]">
                  verified_user
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-[14px] font-bold oneui-text-primary">
                  Local-First Ownership
                </p>
                <p className="font-body text-[12px] oneui-text-secondary mt-0.5 leading-snug md:leading-relaxed">
                  Works 100% offline with JSON backup export and zero third-party ad trackers.
                </p>
              </div>
            </div>
          </section>

          {/* Mobile Actions */}
          <div className="flex md:hidden flex-col gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="pebble-spring w-full min-h-[50px] px-5 rounded-full bg-white/95 text-[#0F172A] font-label text-[14px] font-bold flex items-center justify-center gap-3 shadow-lg border border-white/80 disabled:opacity-65 whitespace-nowrap"
            >
              <GoogleMark />
              <span>{busy ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={continueWithoutGoogle}
              className="pebble-spring w-full min-h-[46px] px-5 rounded-full oneui-card font-label text-[13px] font-semibold oneui-text-primary hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              Continue offline without Google
            </button>
          </div>

          {/* Non-overflowing Error & Diagnostic Card */}
          {errorText && (
            <div
              role="alert"
              className="w-full min-w-0 overflow-hidden rounded-[20px] p-3.5 border flex flex-col gap-2.5"
              style={{
                backgroundColor: localCancelled
                  ? 'color-mix(in srgb, #F59E0B 10%, var(--bg-card))'
                  : 'color-mix(in srgb, #EF4444 10%, var(--bg-card))',
                borderColor: localCancelled
                  ? 'color-mix(in srgb, #F59E0B 28%, transparent)'
                  : 'color-mix(in srgb, #EF4444 28%, transparent)',
              }}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className={`material-symbols-rounded text-[18px] shrink-0 mt-0.5 ${
                    localCancelled ? 'text-[#F59E0B]' : 'text-[#EF4444]'
                  }`}
                  aria-hidden="true"
                >
                  {localCancelled ? 'info' : 'error'}
                </span>
                <p className="font-body text-[12px] oneui-text-primary leading-relaxed min-w-0 flex-1 break-words">
                  {parsedError.summary}
                </p>
              </div>

              {parsedError.sha1 && (
                <div className="rounded-[14px] oneui-subsurface px-3 py-2.5 flex items-center justify-between gap-2.5 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-label text-[10px] oneui-text-secondary block">
                      APK Signing SHA-1 (com.aetherhealth.app)
                    </span>
                    <code className="font-mono text-[11px] oneui-text-primary break-all block mt-0.5 select-all">
                      {parsedError.sha1}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySha1()}
                    className="pebble-spring shrink-0 px-3 py-1.5 rounded-full oneui-card font-label text-[11px] font-semibold oneui-text-primary whitespace-nowrap"
                  >
                    {copiedSha1 ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}

              {!localCancelled && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-label text-[11px] oneui-text-secondary truncate">
                    Project: <span className="font-mono">{activeFirebaseSummary.projectId}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFirebaseSheetOpen(true)}
                    className="pebble-spring shrink-0 px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold whitespace-nowrap"
                    style={{ color: 'var(--accent-soft)' }}
                  >
                    Configure Firebase
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </main>

      <footer className="w-full max-w-[440px] md:max-w-4xl mx-auto flex flex-wrap items-center justify-center md:justify-between gap-2 relative z-10">
        <p className="font-label text-[11px] oneui-text-secondary">
          Offline-first storage · Optional cloud sync anytime in Profile &amp; Settings
        </p>
        <button
          type="button"
          onClick={() => setFirebaseSheetOpen(true)}
          className="font-label text-[11px] font-semibold hover:underline"
          style={{ color: 'var(--accent-soft)' }}
        >
          Firebase Setup ({activeFirebaseSummary.isCustom ? activeFirebaseSummary.projectId : 'Default'})
        </button>
      </footer>

      <CustomFirebaseSheet
        open={firebaseSheetOpen}
        onClose={() => {
          setFirebaseSheetOpen(false);
          setLocalError(null);
        }}
        fallbackSha1={parsedError.sha1}
      />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02A7.2 7.2 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.16l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.84l4 3.14c.98-2.94 3.73-5.23 6.97-5.23Z"
      />
    </svg>
  );
}
