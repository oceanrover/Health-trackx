import React, { useMemo } from 'react';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useHealth } from '../hooks/useHealth';
import {
  calculateBmi,
  computeHealthIntersections,
  formatDistance,
  formatSleepMinutes,
  formatWater,
  formatWeight,
} from '../utils/healthMath';
import { resolveColorPlate, SURFACE_EFFECT_OPTIONS } from '../utils/uiCustomization';

function MiniSparkline({
  values,
  color,
  variant = 'line',
}: {
  values: number[];
  color: string;
  variant?: 'line' | 'bars';
}) {
  const safe = values.length > 0 ? values : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(1, ...safe);

  if (variant === 'bars') {
    return (
      <svg viewBox="0 0 64 24" className="w-[64px] h-[24px] shrink-0" aria-hidden="true">
        {safe.map((val, idx) => {
          const barH = Math.max(3, Math.round((val / max) * 20));
          const x = idx * 9 + 1;
          const y = 22 - barH;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width="6"
              height={barH}
              rx="3"
              fill={color}
              fillOpacity={val > 0 ? 0.85 : 0.2}
            />
          );
        })}
      </svg>
    );
  }

  const hasData = safe.some((v) => v > 0);
  if (!hasData) {
    return (
      <svg viewBox="0 0 64 24" className="w-[64px] h-[24px] shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="19"
          x2="62"
          y2="19"
          stroke={color}
          strokeOpacity={0.28}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
      </svg>
    );
  }

  const stepX = safe.length > 1 ? 60 / (safe.length - 1) : 60;
  const pts = safe.map((v, i) => {
    const x = 2 + i * stepX;
    const y = 20 - Math.round((v / max) * 16);
    return `${x},${y}`;
  });
  const linePath = `M ${pts.join(' L ')}`;
  const areaPath = `${linePath} L ${2 + (safe.length - 1) * stepX},22 L 2,22 Z`;

  return (
    <svg viewBox="0 0 64 24" className="w-[64px] h-[24px] shrink-0" aria-hidden="true">
      <path d={areaPath} fill={color} fillOpacity={0.16} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const InsightsScreen = React.memo(function InsightsScreen() {
  const {
    currentDay,
    weekDays,
    monthDays,
    profile,
    targets,
    settings,
    effectiveTheme,
    stepsDistanceKm,
    bestStepsDay,
    unlockedBadges,
    streakDays,
    permissionMatrix,
    setActiveSheet,
  } = useHealth();

  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const intersections = useMemo(
    () => computeHealthIntersections(monthDays, targets),
    [monthDays, targets]
  );

  const orderedWeek = useMemo(
    () => [...weekDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    [weekDays]
  );

  const isLight = effectiveTheme === 'light';

  const stepsSeries = orderedWeek.map((d) => d.stepsCount);
  const sleepSeries = orderedWeek.map((d) => d.sleepMins);
  const waterSeries = orderedWeek.map((d) => d.waterMl);
  const caloriesSeries = orderedWeek.map((d) => d.calories);
  const hrSeries = orderedWeek.map((d) => d.heartRateBpm ?? 0);

  const cards = [
    {
      id: 'steps' as const,
      category: 'Steps',
      icon: 'footprint',
      color: isLight ? '#059669' : '#30D158',
      value: currentDay.stepsCount.toLocaleString(),
      sub: bestStepsDay
        ? `Best ${bestStepsDay.stepsCount.toLocaleString()} · ${formatDistance(
            stepsDistanceKm,
            settings.units.distance
          )}`
        : 'Hourly & 30-day trends',
      series: stepsSeries,
      chartVariant: 'bars' as const,
    },
    {
      id: 'sleep' as const,
      category: 'Sleep',
      icon: 'bedtime',
      color: isLight ? '#6D28D9' : '#A78BFA',
      value:
        currentDay.sleepMins > 0
          ? formatSleepMinutes(currentDay.sleepMins)
          : 'No data',
      sub:
        currentDay.bedtimeLabel && currentDay.wakeLabel
          ? `${currentDay.bedtimeLabel} – ${currentDay.wakeLabel}`
          : 'Tap to log or connect sleep',
      series: sleepSeries,
      chartVariant: 'bars' as const,
    },
    {
      id: 'heart_body' as const,
      category: 'Heart & Body',
      icon: 'favorite',
      color: isLight ? '#E11D48' : '#FF375F',
      value:
        currentDay.heartRateBpm !== null
          ? `${currentDay.heartRateBpm} bpm`
          : `BMI ${bmi.value}`,
      sub:
        currentDay.heartRateBpm !== null
          ? `BMI ${bmi.value} · ${formatWeight(profile.weightKg, settings.units.weight)}`
          : `${formatWeight(profile.weightKg, settings.units.weight)} · Tap for vitals`,
      series: hrSeries,
      chartVariant: 'line' as const,
    },
    {
      id: 'water' as const,
      category: 'Hydration',
      icon: 'water_drop',
      color: isLight ? '#0284C7' : '#38BDF8',
      value: formatWater(currentDay.waterMl, settings.units.water),
      sub: `Goal ${formatWater(targets.waterMl, settings.units.water)}`,
      series: waterSeries,
      chartVariant: 'bars' as const,
    },
    {
      id: 'nutrition' as const,
      category: 'Nutrition',
      icon: 'restaurant',
      color: isLight ? '#D97706' : '#FF9F0A',
      value: `${currentDay.calories.toLocaleString()} kcal`,
      sub: `${currentDay.proteinG}g / ${targets.proteinG}g protein`,
      series: caloriesSeries,
      chartVariant: 'line' as const,
    },
    {
      id: 'achievements' as const,
      category: 'Badges',
      icon: 'emoji_events',
      color: isLight ? '#B45309' : '#FACC15',
      value: `${unlockedBadges.length} / 6`,
      sub: `Unlocked · ${streakDays}d streak`,
      series: orderedWeek.map((d) => (d.stepsCount >= 1000 ? 1 : 0)),
      chartVariant: 'bars' as const,
    },
    {
      id: 'google_health' as const,
      category: 'Health Connect',
      icon: 'health_and_safety',
      color: isLight ? '#059669' : '#30D158',
      value: currentDay.wearableDeviceName
        ? 'Connected'
        : permissionMatrix.healthConnect === 'granted'
        ? 'Ready'
        : 'Not linked',
      sub: currentDay.wearableDeviceName
        ? `RHR ${currentDay.restingHeartRateBpm ?? '--'} bpm`
        : 'Steps, sleep & wearable sync',
      series: null,
      chartVariant: 'line' as const,
    },
    {
      id: 'customize_home' as const,
      category: 'Appearance',
      icon: 'tune',
      color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)',
      value: resolveColorPlate(settings.colorPlate, settings.accent).name.replace(/^iOS\s+/, ''),
      sub:
        SURFACE_EFFECT_OPTIONS.find((s) => s.id === settings.surfaceEffect)?.label ??
        'Liquid Glass',
      series: null,
      chartVariant: 'line' as const,
    },
  ];

  return (
    <div className="flex flex-col" style={{ gap: 'var(--bento-gap)' }}>
      {/* iOS Health Summary Cards with Crisp Unclipped Headers, Values & Full-Width Subtitles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ gap: 'var(--bento-gap)' }}>
        {cards.map((c, idx) => (
          <RevealOnScroll
            key={c.id}
            delayMs={settings.reduceMotion ? 0 : Math.min(idx * 25, 160)}
            className="h-full"
          >
            <button
              type="button"
              onClick={() => setActiveSheet(c.id)}
              className="ios-glass-card ios-glass-interactive funky-aura-card pebble-spring w-full h-full min-h-[124px] flex flex-col justify-between gap-2.5 text-left"
              style={{
                padding: 'var(--card-padding)',
                '--card-aura-color': c.color,
              } as React.CSSProperties}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span
                    className="material-symbols-rounded text-[16px] shrink-0"
                    style={{ color: c.color }}
                    aria-hidden="true"
                  >
                    {c.icon}
                  </span>
                  <span
                    className="text-[12px] font-semibold truncate"
                    style={{ color: c.color }}
                  >
                    {c.category}
                  </span>
                </span>
                <span className="material-symbols-rounded text-[18px] oneui-text-secondary shrink-0">
                  chevron_right
                </span>
              </div>

              <div className="flex flex-col gap-1 w-full min-w-0">
                <div className="flex items-end justify-between gap-2 w-full">
                  <p className="text-[20px] font-bold oneui-text-primary tabular-nums leading-tight min-w-0 truncate">
                    {c.value}
                  </p>
                  {c.series && (
                    <MiniSparkline values={c.series} color={c.color} variant={c.chartVariant} />
                  )}
                </div>
                <p className="text-[11px] oneui-text-secondary leading-snug truncate">
                  {c.sub}
                </p>
              </div>
            </button>
          </RevealOnScroll>
        ))}
      </div>

      {/* Live Cross-Metric Health Intersection Matrix + Reports Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12" style={{ gap: 'var(--bento-gap)' }}>
        <RevealOnScroll delayMs={settings.reduceMotion ? 0 : 80} className="lg:col-span-7 h-full">
          <section className="ios-glass-card h-full flex flex-col justify-between gap-4" style={{ padding: 'var(--card-padding)' }}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-rounded text-[20px] text-[#38BDF8]" aria-hidden="true">
                  hub
                </span>
                <div>
                  <h2 className="text-[15px] font-bold oneui-text-primary">
                    Health Intersection Matrix
                  </h2>
                  <p className="text-[11px] oneui-text-secondary">
                    30-day overlap across {intersections.sampleDays} logged days
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x oneui-divider border-t border-b oneui-divider py-3.5 text-center">
              <div className="pr-2 flex flex-col items-center">
                <p className="ios-micro-label oneui-text-secondary">All 3 Goals</p>
                <p className="text-[22px] font-bold text-[#30D158] tabular-nums mt-0.5">
                  {intersections.allThreeGoalsDays}d
                </p>
                <p className="text-[11px] oneui-text-secondary mt-0.5">
                  Steps ∩ Water ∩ Sleep
                </p>
              </div>

              <div className="px-2 flex flex-col items-center">
                <p className="ios-micro-label oneui-text-secondary">Rest &amp; Active</p>
                <p className="text-[22px] font-bold text-[#A78BFA] tabular-nums mt-0.5">
                  {intersections.sleepAndStepsGoodDays}d
                </p>
                <p className="text-[11px] oneui-text-secondary mt-0.5">
                  Sleep ∩ Step Goal
                </p>
              </div>

              <div className="pl-2 flex flex-col items-center">
                <p className="ios-micro-label oneui-text-secondary">Hydrated</p>
                <p className="text-[22px] font-bold text-[#38BDF8] tabular-nums mt-0.5">
                  {intersections.hydrationAndActivityDays}d
                </p>
                <p className="text-[11px] oneui-text-secondary mt-0.5">
                  Water ∩ Workout
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-[13px] font-semibold oneui-text-primary">
                  Sleep × Next-Day Steps
                </p>
                <p className="text-[11px] oneui-text-secondary">
                  Next-day activity after ≥{targets.sleepHrs.toFixed(1)}h sleep vs shorter nights
                </p>
              </div>
              <div className="flex items-center gap-4 text-[13px] tabular-nums">
                <div className="text-right">
                  <span className="ios-micro-label oneui-text-secondary block">
                    Goal Sleep
                  </span>
                  <span className="font-bold text-[#30D158]">
                    {intersections.avgStepsAfterGoodSleep !== null
                      ? `${intersections.avgStepsAfterGoodSleep.toLocaleString()} steps`
                      : 'Need data'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="ios-micro-label oneui-text-secondary block">
                    Short Sleep
                  </span>
                  <span className="font-bold oneui-text-primary">
                    {intersections.avgStepsAfterShortSleep !== null
                      ? `${intersections.avgStepsAfterShortSleep.toLocaleString()} steps`
                      : 'Need data'}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </RevealOnScroll>

        {/* Weekly & Monthly Reports Card */}
        <RevealOnScroll delayMs={settings.reduceMotion ? 0 : 120} className="lg:col-span-5 h-full">
          <button
            type="button"
            onClick={() => setActiveSheet('reports')}
            className="ios-glass-card ios-glass-interactive pebble-spring w-full h-full flex items-center justify-between gap-4 text-left"
            style={{ padding: 'var(--card-padding)' }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="icon-badge-surface w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 border"
                style={{
                  background:
                    'linear-gradient(155deg, color-mix(in srgb, var(--accent-primary) 24%, rgba(255,255,255,0.1)) 0%, color-mix(in srgb, var(--accent-primary) 10%, transparent) 100%)',
                  borderColor: 'color-mix(in srgb, var(--accent-primary) 32%, transparent)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px -8px color-mix(in srgb, var(--accent-primary) 55%, transparent)',
                  color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)',
                }}
              >
                <span className="material-symbols-rounded text-[22px]">summarize</span>
              </div>
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold oneui-text-primary">
                  Weekly &amp; Monthly Reports
                </h2>
                <p className="text-[12px] oneui-text-secondary mt-1 leading-relaxed">
                  Compare 7-day vs 30-day averages and export your full health history as CSV.
                </p>
              </div>
            </div>
            <span className="material-symbols-rounded text-[22px] oneui-text-secondary shrink-0">
              chevron_right
            </span>
          </button>
        </RevealOnScroll>
      </div>
    </div>
  );
});
