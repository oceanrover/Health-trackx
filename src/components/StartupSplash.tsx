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
      {/* Subtle One UI radial aura */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: [0, 0.65, 0.35], scale: [0.7, 1.12, 1] }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-72 h-72 rounded-full bg-[#0381FE]/18 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Animated Concentric Ring + Pulse Emblem */}
      <div className="relative w-36 h-36 flex items-center justify-center mb-7">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
          <defs>
            <linearGradient id="oneUiSplashRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0381FE" />
              <stop offset="55%" stopColor="#32B5F9" />
              <stop offset="100%" stopColor="#25C77A" />
            </linearGradient>
          </defs>
          <circle
            cx="66"
            cy="66"
            r={OUTER_RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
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
            animate={{ strokeDashoffset: OUTER_CIRCUMFERENCE * 0.14 }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1], delay: 0.12 }}
          />
        </svg>

        {/* Central One UI Squircle Emblem with Animated ECG Trace */}
        <motion.div
          initial={{ scale: 0.72, opacity: 0 }}
          animate={{ scale: [0.72, 1.06, 1], opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.34, 1.56, 0.64, 1], delay: 0.08 }}
          className="absolute w-20 h-20 rounded-[26px] bg-[#17171A] border border-white/[0.08] shadow-[0_14px_34px_rgba(3,129,254,0.28)] flex items-center justify-center"
        >
          <svg className="w-11 h-11" viewBox="0 0 44 44" fill="none" aria-hidden="true">
            <motion.path
              d="M5 24H13L17 14L22 31L27 18L31 24H39"
              stroke="#3E91FF"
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

      {/* Brand Wordmark & Sensor Tagline Reveal */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.32 }}
        className="text-center"
      >
        <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-[#FAFAFC]">
          Aether Health
        </h1>
        <p className="font-label text-[13px] leading-[18px] text-[#9898A2] mt-1.5">
          Hardware sensor wellness
        </p>
      </motion.div>

      {/* Subtle Progress Sweep */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.3 }}
        className="mt-8 w-28 h-1 rounded-full bg-white/[0.08] overflow-hidden"
        aria-hidden="true"
      >
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '0%' }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
          className="h-full w-full rounded-full bg-gradient-to-r from-[#0381FE] to-[#25C77A]"
        />
      </motion.div>
    </motion.div>
  );
}
