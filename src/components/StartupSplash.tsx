import React, { useEffect, useId, useRef } from 'react';
import { motion } from 'motion/react';
import type { ResolvedThemeMode } from '../types/health';
import { getSplashDurationMs } from '../utils/uiCustomization';

interface StartupSplashProps {
  onComplete: () => void;
  effectiveTheme?: ResolvedThemeMode;
  reduceMotion?: boolean;
}

const BRAND_LETTERS = 'Aether'.split('');

export function StartupSplash({
  onComplete,
  effectiveTheme = 'dark',
  reduceMotion = false,
}: StartupSplashProps) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `splash-bg-${uid}`;
  const rimGradId = `splash-rim-${uid}`;
  const arcGradId = `splash-arc-${uid}`;
  const dotGradId = `splash-dot-${uid}`;
  const sheenGradId = `splash-sheen-${uid}`;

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

  const canvasBg = isLight
    ? 'radial-gradient(circle at 50% 34%, #F8FBFF 0%, #E6F0FE 54%, #D9E6FA 100%)'
    : isOled
    ? 'radial-gradient(circle at 50% 38%, #0C1528 0%, #03060D 60%, #000000 100%)'
    : 'radial-gradient(circle at 50% 35%, #11203D 0%, #080F20 55%, #040812 100%)';

  const titleColor = isLight ? '#0F172A' : '#F8FAFC';
  const subtitleColor = isLight ? '#475569' : '#94A3B8';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReduced ? 1 : 1.045,
      }}
      transition={{
        duration: prefersReduced ? 0.1 : 0.28,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onCompleteRef.current()}
      style={{ background: canvasBg }}
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-center px-6 select-none cursor-pointer"
      role="status"
      aria-label="Starting Aether Health"
    >
      {/* Dynamic Dual Glass Aura Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          initial={prefersReduced ? false : { scale: 0.72, opacity: 0.24 }}
          animate={
            prefersReduced
              ? { opacity: 0.5 }
              : { scale: [0.72, 1.18, 1.04], opacity: [0.24, 0.68, 0.52] }
          }
          transition={{ duration: prefersReduced ? 0.01 : 1.05, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.42) 0%, rgba(10, 132, 255, 0.14) 44%, transparent 72%)',
          }}
          className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[490px] sm:h-[490px] rounded-full"
        />

        <motion.div
          initial={prefersReduced ? false : { scale: 0.68, opacity: 0.2 }}
          animate={
            prefersReduced
              ? { opacity: 0.38 }
              : { scale: [0.68, 1.2, 1.02], opacity: [0.2, 0.52, 0.36] }
          }
          transition={{ duration: prefersReduced ? 0.01 : 1.1, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background:
              'radial-gradient(circle, rgba(48, 209, 88, 0.32) 0%, rgba(56, 189, 248, 0.08) 48%, transparent 72%)',
          }}
          className="absolute left-[54%] top-[54%] -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full"
        />
      </div>

      {/* Minimal Squircle Hero with Squash-and-Stretch Bounce */}
      <div className="relative flex items-center justify-center mb-7">
        {/* Expanding Glass Ripple Rings */}
        {!prefersReduced && (
          <>
            <motion.div
              initial={{ scale: 0.72, opacity: 0.58 }}
              animate={{ scale: 1.85, opacity: 0 }}
              transition={{ duration: 0.92, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{
                border: `1.5px solid ${
                  isLight ? 'rgba(10, 132, 255, 0.28)' : 'rgba(125, 211, 252, 0.34)'
                }`,
              }}
              className="pointer-events-none absolute w-28 h-28 rounded-[34px]"
              aria-hidden="true"
            />
            <motion.div
              initial={{ scale: 0.65, opacity: 0.45 }}
              animate={{ scale: 2.15, opacity: 0 }}
              transition={{ duration: 1.0, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{
                border: `1px solid ${
                  isLight ? 'rgba(48, 209, 88, 0.26)' : 'rgba(74, 222, 128, 0.28)'
                }`,
              }}
              className="pointer-events-none absolute w-28 h-28 rounded-[34px]"
              aria-hidden="true"
            />
          </>
        )}

        {/* Bouncy Drop-in Minimal Icon Container */}
        <motion.div
          initial={
            prefersReduced
              ? false
              : { y: -38, scaleX: 0.74, scaleY: 1.24, opacity: 0, rotate: -6 }
          }
          animate={
            prefersReduced
              ? { opacity: 1 }
              : {
                  y: [-38, 6, -4, 0],
                  scaleX: [0.74, 1.18, 0.94, 1],
                  scaleY: [1.24, 0.84, 1.06, 1],
                  rotate: [-6, 3, -1, 0],
                  opacity: [0, 1, 1, 1],
                }
          }
          transition={{
            duration: prefersReduced ? 0.01 : 0.76,
            times: [0, 0.44, 0.74, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            boxShadow: isLight
              ? '0 24px 48px -18px rgba(10, 132, 255, 0.38), 0 0 0 1px rgba(255, 255, 255, 0.72)'
              : '0 28px 60px -16px rgba(10, 132, 255, 0.48), 0 0 38px rgba(56, 189, 248, 0.22)',
          }}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[32px] overflow-hidden"
        >
          {/* Specular Sweep Across Squircle */}
          {!prefersReduced && (
            <motion.div
              initial={{ x: '-145%', opacity: 0 }}
              animate={{ x: '230%', opacity: [0, 0.72, 0] }}
              transition={{ duration: 0.7, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background:
                  'linear-gradient(108deg, transparent 22%, rgba(255,255,255,0.42) 50%, transparent 78%)',
              }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 z-10"
              aria-hidden="true"
            />
          )}

          <svg viewBox="0 0 512 512" fill="none" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id={bgGradId} x1="16%" y1="0%" x2="84%" y2="100%">
                <stop offset="0%" stopColor="#162238" />
                <stop offset="52%" stopColor="#0A101E" />
                <stop offset="100%" stopColor="#050811" />
              </linearGradient>
              <linearGradient id={rimGradId} x1="12%" y1="4%" x2="88%" y2="96%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
                <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id={arcGradId} x1="112" y1="384" x2="400" y2="160" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0A84FF" />
                <stop offset="48%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#30D158" />
              </linearGradient>
              <radialGradient id={dotGradId} cx="35%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#F0FDF4" />
                <stop offset="38%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#30D158" />
              </radialGradient>
              <linearGradient id={sheenGradId} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="512" height="512" fill={`url(#${bgGradId})`} />
            <rect
              x="36"
              y="18"
              width="440"
              height="198"
              rx="98"
              fill={`url(#${sheenGradId})`}
              opacity="0.48"
            />
            <rect
              x="6"
              y="6"
              width="500"
              height="500"
              rx="124"
              stroke={`url(#${rimGradId})`}
              strokeWidth="12"
            />

            {/* Animated Sculptural A-Arch Sweep */}
            <motion.path
              d="M148 364L234 156C243 134 269 134 278 156L364 364"
              stroke={`url(#${arcGradId})`}
              strokeWidth="52"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={prefersReduced ? false : { pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.62,
                delay: prefersReduced ? 0 : 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            {/* Bouncy Vitality Dot Pop */}
            <motion.circle
              cx="256"
              cy="306"
              r="34"
              fill={`url(#${dotGradId})`}
              style={{ transformOrigin: '256px 306px' }}
              initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
              animate={prefersReduced ? { scale: 1, opacity: 1 } : { scale: [0, 1.32, 0.9, 1], opacity: 1 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.5,
                delay: prefersReduced ? 0 : 0.34,
                times: [0, 0.52, 0.78, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </svg>
        </motion.div>
      </div>

      {/* Staggered Bouncy Wordmark */}
      <div className="text-center flex flex-col items-center">
        <h1
          style={{ color: titleColor }}
          className="ios-display-title text-[32px] sm:text-[36px] leading-[1.08] font-extrabold tracking-[-0.04em] flex items-baseline justify-center gap-2"
        >
          <span className="inline-flex">
            {BRAND_LETTERS.map((ch, idx) => (
              <motion.span
                key={`${ch}-${idx}`}
                initial={prefersReduced ? false : { y: 14, opacity: 0, scaleY: 0.7 }}
                animate={{ y: 0, opacity: 1, scaleY: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 520,
                  damping: 22,
                  delay: prefersReduced ? 0 : 0.2 + idx * 0.032,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
          <motion.span
            initial={prefersReduced ? false : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 24,
              delay: prefersReduced ? 0 : 0.42,
            }}
            style={{
              background: 'linear-gradient(120deg, #0A84FF 0%, #38BDF8 52%, #30D158 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
            className="inline-block"
          >
            Health
          </motion.span>
        </h1>

        <motion.p
          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.34, delay: prefersReduced ? 0 : 0.48 }}
          style={{ color: subtitleColor }}
          className="text-[13px] font-medium mt-1.5 tracking-[0.01em]"
        >
          Move light · Feel alive
        </motion.p>

        {/* Glowing Capsule Progress Track */}
        <div
          className="mt-6 h-1.5 w-40 rounded-full overflow-hidden p-[1px]"
          style={{
            backgroundColor: isLight
              ? 'rgba(15, 23, 42, 0.09)'
              : 'rgba(255, 255, 255, 0.1)',
          }}
          aria-hidden="true"
        >
          <motion.div
            initial={{ scaleX: prefersReduced ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReduced ? 0.01 : 1.05,
              delay: prefersReduced ? 0 : 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              transformOrigin: 'left center',
              background:
                'linear-gradient(90deg, #0A84FF 0%, #38BDF8 55%, #30D158 100%)',
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.55)',
            }}
            className="h-full w-full rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );
}
