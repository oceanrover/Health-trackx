import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface StartupSplashProps {
  onComplete: () => void;
}

const OUTER_RADIUS = 56;
const OUTER_CIRCUMFERENCE = 2 * Math.PI * OUTER_RADIUS;

export function StartupSplash({ onComplete }: StartupSplashProps) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 350 : 1850;
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 oneui-canvas flex flex-col items-center justify-center px-6 select-none"
      role="status"
      aria-label="Starting Aether Health"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: [0, 0.72, 0.4], scale: [0.7, 1.14, 1] }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-72 h-72 rounded-full blur-3xl pointer-events-none"
        style={{ backgroundColor: 'var(--accent-glow)' }}
        aria-hidden="true"
      />

      <div className="relative w-36 h-36 flex items-center justify-center mb-7">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
          <defs>
            <linearGradient id="oneUiSplashRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="55%" stopColor="#32B5F9" />
              <stop offset="100%" stopColor="#25C77A" />
            </linearGradient>
          </defs>
          <circle
            cx="66"
            cy="66"
            r={OUTER_RADIUS}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="6"
          />
          <motion.circle
            cx="66"
            cy="66"
            r={OUTER_RADIUS}
            fill="none"
            stroke="url(#oneUiSplashRing)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={OUTER_CIRCUMFERENCE}
            initial={{ strokeDashoffset: OUTER_CIRCUMFERENCE }}
            animate={{ strokeDashoffset: OUTER_CIRCUMFERENCE * 0.12 }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            style={{ filter: 'drop-shadow(0 0 10px var(--accent-glow))' }}
          />
        </svg>

        <motion.div
          initial={{ scale: 0.68, opacity: 0 }}
          animate={{ scale: [0.68, 1.08, 1], opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.34, 1.56, 0.64, 1], delay: 0.08 }}
          className="absolute w-20 h-20 rounded-[26px] oneui-card flex items-center justify-center"
        >
          <svg className="w-11 h-11" viewBox="0 0 44 44" fill="none" aria-hidden="true">
            <motion.path
              d="M5 24H13L17 14L22 31L27 18L31 24H39"
              stroke="var(--accent-soft)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
            />
          </svg>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.32 }}
        className="text-center"
      >
        <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] oneui-text-primary">
          Aether Health
        </h1>
        <p className="font-label text-[13px] leading-[18px] oneui-text-secondary mt-1.5">
          Real sensor wellness
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.3 }}
        className="mt-8 w-28 h-1 rounded-full oneui-subsurface overflow-hidden"
        aria-hidden="true"
      >
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '0%' }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
          className="h-full w-full rounded-full"
          style={{
            background: 'linear-gradient(90deg, var(--accent-primary), #25C77A)',
          }}
        />
      </motion.div>
    </motion.div>
  );
}
