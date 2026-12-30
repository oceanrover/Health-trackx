import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HatchedProgressBar } from './BentoSparkVisuals';

export interface BentoRingHeroProps {
  stepsCount: number;
  stepsTarget: number;
  caloriesKcal: number;
  caloriesTarget: number;
  activeMinutes: number;
  activeTarget: number;
  streakDays: number;
  motionMoving: boolean;
  reduceMotion: boolean;
  isLight: boolean;
  onOpenDetails: () => void;
}

type RingKey = 'steps' | 'burn' | 'active';

interface RingMetric {
  key: RingKey;
  label: string;
  icon: string;
  color: string;
  valueLabel: string;
  goalLabel: string;
  ratio: number;
  pct: number;
  radius: number;
  strokeWidth: number;
}

function getArcPoint(cx: number, cy: number, r: number, ratio: number) {
  // Start at 12 o'clock (-90deg), sweep clockwise
  const angleRad = ((ratio * 360 - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

export const BentoRingHero = React.memo(function BentoRingHero({
  stepsCount,
  stepsTarget,
  caloriesKcal,
  caloriesTarget,
  activeMinutes,
  activeTarget,
  streakDays,
  motionMoving,
  reduceMotion,
  isLight,
  onOpenDetails,
}: BentoRingHeroProps) {
  const [focused, setFocused] = useState<RingKey>('steps');

  const mint = isLight ? '#059669' : '#66DA8E';
  const peach = isLight ? '#C2410C' : '#EC9A6A';
  const sky = isLight ? '#0284C7' : '#70C2FF';

  const metrics: RingMetric[] = useMemo(() => {
    const stepsRatio = Math.max(0, Math.min(1, stepsCount / Math.max(1, stepsTarget)));
    const burnRatio = Math.max(0, Math.min(1, caloriesKcal / Math.max(1, caloriesTarget)));
    const activeRatio = Math.max(0, Math.min(1, activeMinutes / Math.max(1, activeTarget)));

    return [
      {
        key: 'steps',
        label: 'Steps',
        icon: 'footprint',
        color: mint,
        valueLabel: stepsCount.toLocaleString(),
        goalLabel: `/ ${stepsTarget.toLocaleString()}`,
        ratio: stepsRatio,
        pct: Math.round(stepsRatio * 100),
        radius: 50,
        strokeWidth: 8.5,
      },
      {
        key: 'burn',
        label: 'Burn',
        icon: 'local_fire_department',
        color: peach,
        valueLabel: `${caloriesKcal.toLocaleString()}`,
        goalLabel: `/ ${caloriesTarget} kcal`,
        ratio: burnRatio,
        pct: Math.round(burnRatio * 100),
        radius: 38.5,
        strokeWidth: 8.5,
      },
      {
        key: 'active',
        label: 'Active',
        icon: 'bolt',
        color: sky,
        valueLabel: `${activeMinutes}`,
        goalLabel: `/ ${activeTarget} min`,
        ratio: activeRatio,
        pct: Math.round(activeRatio * 100),
        radius: 27,
        strokeWidth: 8.5,
      },
    ];
  }, [
    stepsCount,
    stepsTarget,
    caloriesKcal,
    caloriesTarget,
    activeMinutes,
    activeTarget,
    mint,
    peach,
    sky,
  ]);

  const activeMetric = metrics.find((m) => m.key === focused) ?? metrics[0];
  const overallPct = Math.round(
    ((metrics[0].ratio + metrics[1].ratio + metrics[2].ratio) / 3) * 100
  );
  const statusWord =
    overallPct >= 100
      ? 'Closed'
      : overallPct >= 65
      ? 'Strong'
      : overallPct >= 20
      ? 'Moving'
      : 'Ready';

  const cx = 68;
  const cy = 68;

  const surfaceWash = isLight
    ? undefined
    : `linear-gradient(155deg, rgba(255,255,255,0.02) 0%, transparent 55%, color-mix(in srgb, ${activeMetric.color} 7%, transparent) 100%)`;

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 310, damping: 28, mass: 0.8 }
      }
      className="ios-glass-card w-full overflow-hidden transition-[background-image] duration-300"
      style={{
        padding: 'var(--card-padding)',
        backgroundImage: surfaceWash,
      }}
      aria-label="Daily activity rings summary"
    >
      {/* Clean Reference-Matched Header Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="material-symbols-rounded text-[19px] shrink-0"
            style={{
              color: activeMetric.color,
              fontVariationSettings: "'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20",
            }}
            aria-hidden="true"
          >
            donut_large
          </span>
          <h2 className="text-[14.5px] font-semibold oneui-text-primary leading-none tracking-[-0.015em] whitespace-nowrap">
            Daily rings
          </h2>
          <span
            className="text-[12px] font-semibold leading-none whitespace-nowrap"
            style={{ color: activeMetric.color }}
          >
            {statusWord}
          </span>
          {streakDays > 0 && (
            <span className="text-[11.5px] oneui-text-secondary tabular-nums whitespace-nowrap hidden sm:inline">
              · {streakDays}d streak
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenDetails}
          className="pebble-spring inline-flex items-center gap-0.5 text-[12px] font-medium oneui-text-secondary hover:oneui-text-primary whitespace-nowrap shrink-0 cursor-pointer min-h-[28px] px-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <span>Details</span>
          <span
            className={`material-symbols-rounded text-[16px] ${
              isLight ? 'text-slate-400' : 'text-white/45'
            }`}
            aria-hidden="true"
          >
            chevron_right
          </span>
        </button>
      </div>

      {/* Main Content: Animated Concentric Rings + Tactile Metric Selector */}
      <div className="flex items-center gap-4 sm:gap-6 lg:gap-8">
        {/* Funky Animated Concentric Rings */}
        <motion.button
          type="button"
          onClick={() => {
            const idx = metrics.findIndex((m) => m.key === focused);
            setFocused(metrics[(idx + 1) % metrics.length].key);
          }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          aria-label={`Cycle highlighted ring. Currently showing ${activeMetric.label} at ${activeMetric.pct} percent`}
          className="relative w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] shrink-0 flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <svg
            viewBox="0 0 136 136"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Outer funky rotating orbital tick dial */}
            <motion.circle
              cx={cx}
              cy={cy}
              r={61}
              fill="none"
              stroke={isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)'}
              strokeWidth="1.5"
              strokeDasharray="2 7"
              strokeLinecap="round"
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: motionMoving ? 16 : 38,
                      ease: 'linear',
                      repeat: Infinity,
                    }
              }
            />

            {/* 3 Concentric Progress Rings */}
            {metrics.map((m, idx) => {
              const isFocused = m.key === focused;
              const circumference = 2 * Math.PI * m.radius;
              // Always show a playful visible starter nib when at 0% so rings read alive
              const visualRatio = m.ratio > 0 ? Math.max(0.055, m.ratio) : 0.045;
              const tip = getArcPoint(cx, cy, m.radius, visualRatio);
              const strokeW = isFocused ? m.strokeWidth + 1.2 : m.strokeWidth - 0.6;

              return (
                <g key={m.key}>
                  {/* Subtle matte track */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={m.radius}
                    fill="none"
                    stroke={m.color}
                    strokeOpacity={isLight ? 0.14 : 0.13}
                    strokeWidth={m.strokeWidth}
                    strokeDasharray={m.ratio === 0 ? '4 5' : undefined}
                    strokeLinecap="round"
                  />

                  {/* Animated active sweep arc */}
                  <motion.circle
                    cx={cx}
                    cy={cy}
                    r={m.radius}
                    fill="none"
                    stroke={m.color}
                    strokeOpacity={isFocused ? 1 : 0.72}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    transform={`rotate(-90 ${cx} ${cy})`}
                    initial={
                      reduceMotion
                        ? false
                        : { strokeDashoffset: circumference }
                    }
                    animate={{
                      strokeDashoffset: circumference * (1 - visualRatio),
                      strokeWidth: strokeW,
                      strokeOpacity: isFocused ? 1 : 0.68,
                    }}
                    transition={
                      reduceMotion
                        ? { duration: 0.01 }
                        : {
                            type: 'spring',
                            stiffness: 190 - idx * 18,
                            damping: 21,
                            mass: 0.88,
                            delay: idx * 0.06,
                          }
                    }
                  />

                  {/* Playful orbiting leading bead dot on focused ring */}
                  {isFocused && (
                    <motion.circle
                      cx={tip.x}
                      cy={tip.y}
                      r={2.9}
                      fill={isLight ? '#FFFFFF' : '#0B0F0E'}
                      stroke={m.color}
                      strokeWidth="2.1"
                      initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
                      animate={
                        reduceMotion
                          ? { scale: 1, opacity: 1 }
                          : { scale: 1, opacity: 1 }
                      }
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : {
                              type: 'spring',
                              stiffness: 340,
                              damping: 20,
                              delay: 0.12,
                            }
                      }
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Animated Center Stat Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeMetric.key}
                initial={reduceMotion ? false : { opacity: 0, y: 5, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -5, scale: 0.92 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center"
              >
                <span className="text-[19px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                  {activeMetric.pct}%
                </span>
                <span
                  className="text-[9.5px] font-semibold mt-0.5 leading-none"
                  style={{ color: activeMetric.color }}
                >
                  {activeMetric.label}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.button>

        {/* Right Side: Interactive Metric Selector List (Stacked Mobile / 3-Col Desktop) */}
        <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-3 gap-1.5 lg:gap-3">
          {metrics.map((m) => {
            const isFocused = m.key === focused;
            return (
              <motion.button
                key={m.key}
                type="button"
                onClick={() => setFocused(m.key)}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                aria-pressed={isFocused}
                className="relative flex flex-col justify-center gap-1 rounded-[16px] px-2.5 py-2 lg:px-4 lg:py-3.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors"
              >
                {isFocused && (
                  <motion.span
                    layoutId="bento-ring-focus-bg"
                    aria-hidden="true"
                    transition={
                      reduceMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 420, damping: 30, mass: 0.65 }
                    }
                    className="absolute inset-0 rounded-[16px] pointer-events-none"
                    style={{
                      backgroundColor: isLight
                        ? 'rgba(15, 23, 42, 0.045)'
                        : 'rgba(255, 255, 255, 0.048)',
                      border: isLight
                        ? '1px solid rgba(15, 23, 42, 0.06)'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                    }}
                  />
                )}

                <div className="relative z-10 flex items-center justify-between gap-2 w-full">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="material-symbols-rounded text-[15px] shrink-0"
                      style={{
                        color: m.color,
                        fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 20",
                      }}
                      aria-hidden="true"
                    >
                      {m.icon}
                    </span>
                    <span
                      className={`text-[12px] leading-none truncate ${
                        isFocused
                          ? 'font-semibold oneui-text-primary'
                          : 'font-medium oneui-text-secondary'
                      }`}
                    >
                      {m.label}
                    </span>
                  </span>

                  <span
                    className="text-[11px] font-semibold tabular-nums leading-none shrink-0"
                    style={{ color: m.color }}
                  >
                    {m.pct}%
                  </span>
                </div>

                <div className="relative z-10 flex items-baseline gap-1 min-w-0">
                  <span className="text-[15.5px] lg:text-[22px] font-bold oneui-text-primary tabular-nums leading-tight tracking-[-0.02em]">
                    {m.valueLabel}
                  </span>
                  <span className="text-[11px] lg:text-[12px] oneui-text-secondary tabular-nums truncate">
                    {m.goalLabel}
                  </span>
                </div>

                <div className="relative z-10 hidden lg:block w-full mt-1.5">
                  <HatchedProgressBar
                    ratio={m.ratio}
                    color={m.color}
                    trackColor={
                      isLight
                        ? 'rgba(15, 23, 42, 0.12)'
                        : 'rgba(255, 255, 255, 0.14)'
                    }
                    height={6}
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
});
