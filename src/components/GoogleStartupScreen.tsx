import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';

export function GoogleStartupScreen() {
  const { signInGoogle, continueWithoutGoogle, cloudError } = useHealth();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localCancelled, setLocalCancelled] = useState(false);

  const errorText = localError || cloudError;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setLocalError(null);
    setLocalCancelled(false);
    const res = await signInGoogle();
    if (!res.ok && res.error) {
      setLocalCancelled(Boolean(res.cancelled));
      setLocalError(res.error);
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen w-full oneui-canvas oneui-text-primary flex flex-col justify-between px-5 py-8 md:px-8 overflow-x-hidden relative">
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-3xl opacity-35 pointer-events-none"
        style={{ backgroundColor: 'var(--accent-glow)' }}
        aria-hidden="true"
      />

      <header className="w-full max-w-[430px] mx-auto flex items-center justify-between">
        <span className="font-display text-[18px] font-bold tracking-tight oneui-text-primary">
          Aether Health
        </span>
        <span
          className="px-3 py-1 rounded-full font-label text-[11px] font-semibold"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
            color: 'var(--accent-soft)',
          }}
        >
          Google Sync
        </span>
      </header>

      <main className="w-full max-w-[430px] mx-auto my-auto py-6 flex flex-col gap-5 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center gap-3"
        >
          <div className="w-16 h-16 rounded-[24px] oneui-card flex items-center justify-center shadow-lg">
            <svg className="w-9 h-9" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <path
                d="M5 24H13L17 14L22 31L27 18L31 24H39"
                stroke="var(--accent-primary)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-headline text-[28px] leading-[34px] font-bold oneui-text-primary">
              Sign in with Google
            </h1>
            <p className="font-body text-[14px] oneui-text-secondary mt-1.5 leading-relaxed max-w-sm">
              Connect your Google account to save and restore your steps, workouts, sleep, and
              profile across app updates and devices.
            </p>
          </div>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="oneui-card divide-y oneui-divider overflow-hidden"
        >
          <div className="px-4 py-3.5 flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--accent-primary) 15%, transparent)',
              }}
            >
              <span
                className="material-symbols-rounded text-[19px]"
                style={{ color: 'var(--accent-primary)' }}
              >
                cloud_sync
              </span>
            </div>
            <div>
              <p className="font-title text-[13px] font-bold oneui-text-primary">
                Automatic Cloud Backup
              </p>
              <p className="font-label text-[11px] oneui-text-secondary">
                Safely syncs your goals, daily logs &amp; weight records
              </p>
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'color-mix(in srgb, #25C77A 16%, transparent)',
              }}
            >
              <span className="material-symbols-rounded text-[19px] text-[#25C77A]">
                directions_walk
              </span>
            </div>
            <div>
              <p className="font-title text-[13px] font-bold oneui-text-primary">
                Real Hardware Sensors
              </p>
              <p className="font-label text-[11px] oneui-text-secondary">
                Step counter, GPS runs &amp; Google Health Connect ready
              </p>
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'color-mix(in srgb, #8B7CFF 16%, transparent)',
              }}
            >
              <span className="material-symbols-rounded text-[19px] text-[#8B7CFF]">
                verified_user
              </span>
            </div>
            <div>
              <p className="font-title text-[13px] font-bold oneui-text-primary">
                Owner-Only Privacy
              </p>
              <p className="font-label text-[11px] oneui-text-secondary">
                Only your verified Google account can access your health logs
              </p>
            </div>
          </div>
        </motion.section>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-3"
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
            className="pebble-spring w-full min-h-[54px] rounded-full bg-white text-[#111317] font-label text-[15px] font-bold flex items-center justify-center gap-3 shadow-lg disabled:opacity-65"
          >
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
            <span>{busy ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>

          {errorText && (
            <div
              className="rounded-[18px] p-3.5 flex items-start gap-2.5"
              style={{
                backgroundColor: localCancelled
                  ? 'color-mix(in srgb, #F59E0B 12%, transparent)'
                  : 'color-mix(in srgb, #EF4444 12%, transparent)',
              }}
            >
              <span
                className={`material-symbols-rounded text-[18px] shrink-0 mt-0.5 ${
                  localCancelled ? 'text-[#F59E0B]' : 'text-[#EF4444]'
                }`}
              >
                {localCancelled ? 'info' : 'error'}
              </span>
              <p className="font-body text-[12px] oneui-text-primary leading-relaxed">
                {errorText}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={continueWithoutGoogle}
            className="pebble-spring w-full min-h-[44px] rounded-full oneui-subsurface font-label text-[13px] font-semibold oneui-text-secondary hover:oneui-text-primary"
          >
            Continue offline without Google
          </button>
        </motion.div>
      </main>

      <footer className="w-full max-w-[430px] mx-auto text-center">
        <p className="font-label text-[11px] oneui-text-secondary">
          Offline-first storage · Optional cloud sync anytime in Settings
        </p>
      </footer>
    </div>
  );
}
