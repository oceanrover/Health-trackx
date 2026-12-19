import React, { useEffect, useId, useRef } from 'react';
import { motion } from 'motion/react';
import type { ResolvedThemeMode } from '../types/health';
import { getSplashDurationMs } from '../utils/uiCustomization';

interface StartupSplashProps {
  onComplete: () => void;
  effectiveTheme?: ResolvedThemeMode;
  reduceMotion?: boolean;
}

const OUTER_RADIUS = 66;
const MID_RADIUS = 55;
const INNER_RADIUS = 44;

const OUTER_C = 2 * Math.PI * OUTER_RADIUS;
const MID_C = 2 * Math.PI * MID_RADIUS;
const INNER_C = 2 * Math.PI * INNER_RADIUS;

export function StartupSplash({
  onComplete,
  effectiveTheme = 'dark',
  reduceMotion = false,
}: StartupSplashProps) {
  const ringGradOuterId = useId();
  const ringGradMidId = useId();
  const ringGradInnerId = useId();
  const waveGradId = useId();

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const prefersReduced =
    Boolean(reduceMotion) ||
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const durationMs = getSplashDurationMs(prefersReduced);
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  const isLight = effectiveTheme === 'light';
  const isOled = effectiveTheme === 'amoled';

  const trackStroke = isLight
    ? 'rgba(15, 23, 42, 0.11)'
    : 'rgba(255, 255, 255, 0.11)';

  const canvasBg = isLight
    ? 'radial-gradient(circle at 50% 35%, #F8FBFF 0%, #E7EFFC 55%, #DCE7F8 100%)'
    : isOled
    ? 'radial-gradient(circle at 50% 38%, #0B1222 0%, #03050B 62%, #000000 100%)'
    : 'radial-gradient(circle at 50% 36%, #101B33 0%, #080E1D 56%, #050914 100%)';

  const titleColor = isLight ? '#0F172A' : '#F8FAFC';
  const subtitleColor = isLight ? '#475569' : '#94A3B8';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReduced ? 1 : 1.025,
      }}
      transition={{
        duration: prefersReduced ? 0.1 : 0.24,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onCompleteRef.current()}
      style={{ background: canvasBg }}
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-center px-6 select-none cursor-pointer"
      role="status"
      aria-label="Starting Aether Health"
    >
      {/* Subtle Ambient Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          initial={prefersReduced ? false : { scale: 0.88, opacity: 0.38 }}
          animate={
            prefersReduced
              ? { opacity: 0.5 }
              : { scale: [0.88, 1.08], opacity: [0.38, 0.62] }
          }
          transition={{ duration: prefersReduced ? 0.01 : 1.05, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--accent-primary) 40%, transparent) 0%, color-mix(in srgb, var(--accent-primary) 14%, transparent) 42%, transparent 72%)',
          }}
          className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[480px] sm:h-[480px] rounded-full"
        />

        <motion.div
          initial={prefersReduced ? false : { scale: 0.82, opacity: 0.28 }}
          animate={
            prefersReduced
              ? { opacity: 0.4 }
              : { scale: [0.82, 1.06], opacity: [0.28, 0.52] }
          }
          transition={{ duration: prefersReduced ? 0.01 : 1.05, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--accent-secondary) 32%, transparent) 0%, transparent 70%)',
          }}
          className="absolute left-[48%] top-[52%] -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[400px] sm:h-[400px] rounded-full"
        />
      </div>

      {/* Crisp Center Stage */}
      <motion.div
        initial={prefersReduced ? false : { scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: prefersReduced ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-40 h-40 flex items-center justify-center mb-6"
      >
        {/* Single Outer Ripple Ring */}
        {!prefersReduced && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0.45 }}
            animate={{ scale: 1.14, opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{
              border: `1px solid ${
                isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.2)'
              }`,
            }}
            className="absolute inset-0 rounded-full pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* Frosted Circular Disc */}
        <div className="relative w-36 h-36 rounded-full ios-glass-card ios-glass-hero overflow-hidden flex items-center justify-center">
          {/* Quick Single Glass Shimmer Sweep */}
          {!prefersReduced && (
            <motion.div
              initial={{ x: '-140%', opacity: 0 }}
              animate={{ x: '220%', opacity: [0, 0.65, 0] }}
              transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background:
                  'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.28) 50%, transparent 80%)',
              }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12"
              aria-hidden="true"
            />
          )}

          {/* 3 Concentric Fitness Rings */}
          <svg
            className="w-32 h-32 -rotate-90"
            viewBox="0 0 160 160"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={ringGradOuterId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-primary)" />
                <stop offset="100%" stopColor="var(--accent-secondary)" />
              </linearGradient>
              <linearGradient id={ringGradMidId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF375F" />
                <stop offset="100%" stopColor="#FF7A59" />
              </linearGradient>
              <linearGradient id={ringGradInnerId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#30D158" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>

            <circle cx="80" cy="80" r={OUTER_RADIUS} fill="none" stroke={trackStroke} strokeWidth="6" />
            <circle cx="80" cy="80" r={MID_RADIUS} fill="none" stroke={trackStroke} strokeWidth="6" />
            <circle cx="80" cy="80" r={INNER_RADIUS} fill="none" stroke={trackStroke} strokeWidth="6" />

            <motion.circle
              cx="80"
              cy="80"
              r={OUTER_RADIUS}
              fill="none"
              stroke={`url(#${ringGradOuterId})`}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={OUTER_C}
              initial={{ strokeDashoffset: OUTER_C }}
              animate={{ strokeDashoffset: OUTER_C * 0.14 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.85,
                delay: prefersReduced ? 0 : 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            <motion.circle
              cx="80"
              cy="80"
              r={MID_RADIUS}
              fill="none"
              stroke={`url(#${ringGradMidId})`}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={MID_C}
              initial={{ strokeDashoffset: MID_C }}
              animate={{ strokeDashoffset: MID_C * 0.22 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.8,
                delay: prefersReduced ? 0 : 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            <motion.circle
              cx="80"
              cy="80"
              r={INNER_RADIUS}
              fill="none"
              stroke={`url(#${ringGradInnerId})`}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={INNER_C}
              initial={{ strokeDashoffset: INNER_C }}
              animate={{ strokeDashoffset: INNER_C * 0.18 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.75,
                delay: prefersReduced ? 0 : 0.16,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </svg>

          {/* Inner Core + ECG Pulse */}
          <motion.div
            initial={prefersReduced ? false : { scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.01 : 0.34,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute w-[72px] h-[72px] rounded-full ios-glass-card overflow-hidden flex items-center justify-center"
          >
            <motion.div
              initial={prefersReduced ? { height: '78%' } : { height: '24%' }}
              animate={{ height: '78%' }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.88,
                delay: prefersReduced ? 0 : 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden"
              aria-hidden="true"
            >
              <svg
                className="w-[200%] h-full water-wave-animate opacity-90"
                viewBox="0 0 200 60"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={waveGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-secondary)" stopOpacity="0.68" />
                    <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.92" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,14 C25,4 50,24 75,14 C100,4 125,24 150,14 C175,4 200,24 200,14 L200,60 L0,60 Z"
                  fill={`url(#${waveGradId})`}
                />
              </svg>
            </motion.div>

            <svg className="relative z-10 w-9 h-9" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <motion.path
                d="M6 24H13.5L17.5 14L22 30L26.5 18L30.5 24H38"
                stroke={isLight ? '#0F172A' : '#FFFFFF'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.5 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: prefersReduced ? 0.01 : 0.65,
                  delay: prefersReduced ? 0 : 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </svg>
          </motion.div>
        </div>
      </motion.div>

      {/* Brand Wordmark & Brisk Launch Progress Bar */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReduced ? 0.01 : 0.28, delay: prefersReduced ? 0 : 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="text-center flex flex-col items-center"
      >
        <h1
          style={{ color: titleColor }}
          className="ios-display-title text-[28px] sm:text-[32px] leading-[1.12] font-extrabold"
        >
          Aether Health
        </h1>
        <p
          style={{ color: subtitleColor }}
          className="text-[13px] font-medium mt-1 tracking-[0.01em]"
        >
          Real sensor wellness
        </p>

        <div
          className="mt-6 h-1.5 w-36 rounded-full overflow-hidden p-[1px]"
          style={{
            backgroundColor: isLight
              ? 'rgba(15, 23, 42, 0.1)'
              : 'rgba(255, 255, 255, 0.1)',
          }}
          aria-hidden="true"
        >
          <motion.div
            initial={{ scaleX: prefersReduced ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReduced ? 0.01 : 1.08,
              delay: prefersReduced ? 0 : 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              transformOrigin: 'left center',
              background:
                'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 58%, #30D158 100%)',
            }}
            className="h-full w-full rounded-full"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
