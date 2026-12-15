import React, { useId } from 'react';
import { motion } from 'motion/react';

interface FitnessRadialRingProps {
  stepsCount: number;
  stepsTarget: number;
  caloriesKcal: number;
  caloriesTarget: number;
  activeMinutes: number;
  activeTarget: number;
  isLight: boolean;
  motionMoving: boolean;
  reduceMotion: boolean;
}

export function FitnessRadialRing({
  stepsCount,
  stepsTarget,
  caloriesKcal,
  caloriesTarget,
  activeMinutes,
  activeTarget,
  isLight,
  motionMoving,
  reduceMotion,
}: FitnessRadialRingProps) {
  const uid = useId().replace(/:/g, '');
  const stepRatio = Math.max(0, Math.min(1, stepsCount / Math.max(1, stepsTarget)));
  const kcalRatio = Math.max(0, Math.min(1, caloriesKcal / Math.max(1, caloriesTarget)));
  const activeRatio = Math.max(0, Math.min(1, activeMinutes / Math.max(1, activeTarget)));
  const stepPct = Math.round(stepRatio * 100);

  const rings = [
    {
      id: 'steps',
      r: 86,
      stroke: 15,
      ratio: stepsCount > 0 ? Math.max(0.03, stepRatio) : 0,
      gradId: `steps-grad-${uid}`,
      cStart: 'var(--accent-primary)',
      cEnd: 'var(--accent-secondary)',
      track: isLight ? 'rgba(10, 132, 255, 0.14)' : 'rgba(255, 255, 255, 0.08)',
      glow: 'color-mix(in srgb, var(--accent-primary) 55%, transparent)',
    },
    {
      id: 'kcal',
      r: 67,
      stroke: 10,
      ratio: caloriesKcal > 0 ? Math.max(0.03, kcalRatio) : 0,
      gradId: `kcal-grad-${uid}`,
      cStart: '#FF375F',
      cEnd: '#FF7A59',
      track: isLight ? 'rgba(255, 55, 95, 0.13)' : 'rgba(255, 55, 95, 0.14)',
      glow: 'rgba(255, 55, 95, 0.42)',
    },
    {
      id: 'active',
      r: 53,
      stroke: 9,
      ratio: activeMinutes > 0 ? Math.max(0.03, activeRatio) : 0,
      gradId: `active-grad-${uid}`,
      cStart: '#30D158',
      cEnd: '#A3E635',
      track: isLight ? 'rgba(48, 209, 88, 0.14)' : 'rgba(48, 209, 88, 0.14)',
      glow: 'rgba(48, 209, 88, 0.4)',
    },
  ];

  const transitionSpec = reduceMotion
    ? { duration: 0.01 }
    : { duration: 0.85, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="relative flex items-center justify-center w-[212px] h-[212px] shrink-0 mx-auto md:mx-0">
      <svg
        viewBox="0 0 212 212"
        className="w-full h-full -rotate-90 overflow-visible"
        role="img"
        aria-label={`Daily activity ring: ${stepsCount.toLocaleString()} of ${stepsTarget.toLocaleString()} steps`}
      >
        <defs>
          {rings.map((ring) => (
            <linearGradient key={ring.gradId} id={ring.gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={ring.cStart} />
              <stop offset="100%" stopColor={ring.cEnd} />
            </linearGradient>
          ))}
        </defs>

        {rings.map((ring) => {
          const circumference = 2 * Math.PI * ring.r;
          const dashOffset = circumference * (1 - ring.ratio);
          return (
            <g key={ring.id}>
              {/* Track */}
              <circle
                cx="106"
                cy="106"
                r={ring.r}
                fill="none"
                stroke={ring.track}
                strokeWidth={ring.stroke}
              />
              {/* Lightweight vector halo instead of expensive SVG feGaussianBlur */}
              {ring.id === 'steps' && !isLight && ring.ratio > 0 && (
                <motion.circle
                  cx="106"
                  cy="106"
                  r={ring.r}
                  fill="none"
                  stroke={`url(#${ring.gradId})`}
                  strokeWidth={ring.stroke + 5}
                  strokeOpacity={0.16}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={reduceMotion ? false : { strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={transitionSpec}
                />
              )}
              {/* Specular Filled Arc */}
              {ring.ratio > 0 && (
                <motion.circle
                  cx="106"
                  cy="106"
                  r={ring.r}
                  fill="none"
                  stroke={`url(#${ring.gradId})`}
                  strokeWidth={ring.stroke}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={reduceMotion ? false : { strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={transitionSpec}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Center KPI Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
        <div className="flex items-center gap-1 mb-0.5">
          {motionMoving && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] animate-pulse" />
          )}
          <span className="ios-micro-label oneui-text-secondary">
            {stepPct}% Goal
          </span>
        </div>
        <span className="ios-display-title text-[26px] font-extrabold oneui-text-primary tabular-nums leading-none">
          {stepsCount.toLocaleString()}
        </span>
        <span className="text-[11px] font-medium oneui-text-secondary tabular-nums mt-1">
          / {stepsTarget.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
