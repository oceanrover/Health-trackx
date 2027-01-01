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
  const ringGradId = `splash-ring-${uid}`;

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
              'radial-gradient(circle, rgba(56, 189, 248, 0.2) 0%, rgba(10, 132, 255, 0.06) 44%, transparent 72%)',
          }}
          className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[490px] sm:h-[490px] rounded-full"
        />

        <motion.div
          initial={prefersReduced ? false : { scale: 0.68, opacity: 0.2 }}
          animate={
            prefersReduced
              ? { opacity: 0.38 }
              : { scale: [0.68, 1.2, 1.02], opacity: [0.2, 0.42, 0.28] }
          }
          transition={{ duration: prefersReduced ? 0.01 : 1.1, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background:
              'radial-gradient(circle, rgba(48, 209, 88, 0.16) 0%, rgba(56, 189, 248, 0.04) 48%, transparent 72%)',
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
              ? '0 20px 42px -18px rgba(10, 132, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.65)'
              : '0 24px 48px -18px rgba(10, 132, 255, 0.24), 0 0 18px rgba(56, 189, 248, 0.08)',
          }}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[32px] overflow-hidden"
        >
          {/* Specular Sweep Across Squircle */}
          {!prefersReduced && (
            <motion.div
              initial={{ x: '-145%', opacity: 0 }}
              animate={{ x: '230%', opacity: [0, 0.34, 0] }}
              transition={{ duration: 0.7, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background:
                  'linear-gradient(108deg, transparent 24%, rgba(255,255,255,0.22) 50%, transparent 76%)',
              }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 z-10"
              aria-hidden="true"
            />
          )}

          <svg viewBox="0 0 512 512" fill="none" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id={bgGradId} x1="12%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor="#121C2E" />
                <stop offset="55%" stopColor="#0B1220" />
                <stop offset="100%" stopColor="#070B14" />
              </linearGradient>
              <linearGradient id={rimGradId} x1="10%" y1="0%" x2="90%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
                <stop offset="50%" stopColor="#94A3B8" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={ringGradId} x1="120" y1="140" x2="392" y2="372" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="52%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="512" height="512" fill={`url(#${bgGradId})`} />
            <rect
              x="6"
              y="6"
              width="500"
              height="500"
              rx="124"
              stroke={`url(#${rimGradId})`}
              strokeWidth="10"
            />

            {/* Subtle matte full ring track */}
            <circle
              cx="256"
              cy="256"
              r="138"
              stroke="#94A3B8"
              strokeOpacity="0.16"
              strokeWidth="30"
            />

            {/* Animated open vitality ring arc */}
            <motion.circle
              cx="256"
              cy="256"
              r="138"
              stroke={`url(#${ringGradId})`}
              strokeWidth="30"
              strokeLinecap="round"
              transform="rotate(-135 256 256)"
              initial={prefersReduced ? false : { pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 0.726, opacity: 1 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.65,
                delay: prefersReduced ? 0 : 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            {/* Animated crisp pulse line */}
            <motion.path
              d="M170 264H202L236 196L276 318L306 264H342"
              stroke="#F1F5F9"
              strokeWidth="26"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: prefersReduced ? 0.01 : 0.56,
                delay: prefersReduced ? 0 : 0.28,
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
              boxShadow: '0 0 6px rgba(56, 189, 248, 0.2)',
            }}
            className="h-full w-full rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );
}
