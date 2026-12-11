import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface StartupSplashProps {
  onComplete: () => void;
}

const OUTER_RADIUS = 52;
const OUTER_CIRCUMFERENCE = 2 * Math.PI * OUTER_RADIUS;

export function StartupSplash({ onComplete }: StartupSplashProps) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 320 : 1550;
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 oneui-canvas flex flex-col items-center justify-center px-6 select-none"
      role="status"
      aria-label="Starting Aether Health"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: [0, 0.6, 0.35], scale: [0.8, 1.08, 1] }}
        transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-64 h-64 rounded-full blur-3xl pointer-events-none"
        style={{ backgroundColor: 'var(--accent-glow)' }}
        aria-hidden="true"
      />

      <div className="relative w-32 h-32 flex items-center justify-center mb-6">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
          <defs>
            <linearGradient id="oneUiSplashRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="55%" stopColor="#32B5F9" />
              <stop offset="100%" stopColor="#25C77A" />
            </linearGradient>
          </defs>
          <circle
            cx="62"
            cy="62"
            r={OUTER_RADIUS}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="5"
          />
          <motion.circle
            cx="62"
            cy="62"
            r={OUTER_RADIUS}
            fill="none"
            stroke="url(#oneUiSplashRing)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={OUTER_CIRCUMFERENCE}
            initial={{ strokeDashoffset: OUTER_CIRCUMFERENCE }}
            animate={{ strokeDashoffset: OUTER_CIRCUMFERENCE * 0.14 }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
          />
        </svg>

        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
          className="absolute w-16 h-16 rounded-full oneui-card flex items-center justify-center"
        >
          <svg className="w-9 h-9" viewBox="0 0 44 44" fill="none" aria-hidden="true">
            <motion.path
              d="M6 24H13.5L17.5 14L22 30L26.5 18L30.5 24H38"
              stroke="var(--accent-soft)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            />
          </svg>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
        className="text-center"
      >
        <h1 className="font-display text-[26px] leading-[32px] font-extrabold tracking-tight oneui-text-primary">
          Aether Health
        </h1>
        <p className="font-label text-[12px] oneui-text-secondary mt-1">
          Real sensor wellness
        </p>
      </motion.div>
    </motion.div>
  );
}
