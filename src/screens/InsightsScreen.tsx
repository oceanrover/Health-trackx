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

export function InsightsScreen() {
  const {
    currentDay,
    monthDays,
    profile,
    targets,
    settings,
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

  const isLight = settings.theme === 'light';

  const cards = [
    {
      id: 'steps' as const,
      title: 'Steps & Cadence',
      icon: 'footprint',
      color: isLight ? '#047857' : '#25C77A',
      value: `${currentDay.stepsCount.toLocaleString()} steps`,
      sub: bestStepsDay
        ? `Best: ${bestStepsDay.stepsCount.toLocaleString()} · ${formatDistance(
            stepsDistanceKm,
            settings.units.distance
          )}`
        : 'Hourly & 30-day trends',
    },
    {
      id: 'sleep' as const,
      title: 'Sleep',
      icon: 'bedtime',
      color: isLight ? '#6D28D9' : '#9B8CFF',
      value:
        currentDay.sleepMins > 0
          ? formatSleepMinutes(currentDay.sleepMins)
          : 'No data',
      sub:
        currentDay.bedtimeLabel && currentDay.wakeLabel
          ? `${currentDay.bedtimeLabel} – ${currentDay.wakeLabel}`
          : 'Overnight screen estimate',
    },
    {
      id: 'heart_body' as const,
      title: 'Heart & Body',
      icon: 'favorite',
      color: isLight ? '#BE123C' : '#FF5A79',
      value:
        currentDay.heartRateBpm !== null
          ? `${currentDay.heartRateBpm} bpm`
          : 'No wearable',
      sub: `BMI ${bmi.value} · ${formatWeight(
        profile.weightKg,
        settings.units.weight
      )}`,
    },
    {
      id: 'water' as const,
      title: 'Hydration',
      icon: 'water_drop',
      color: isLight ? '#0369A1' : '#38BDF8',
      value: formatWater(currentDay.waterMl, settings.units.water),
      sub: `Goal ${formatWater(targets.waterMl, settings.units.water)}`,
    },
    {
      id: 'nutrition' as const,
      title: 'Nutrition',
      icon: 'restaurant',
      color: isLight ? '#C2410C' : '#FF824E',
      value: `${currentDay.calories.toLocaleString()} kcal`,
      sub: `${currentDay.proteinG}g / ${targets.proteinG}g protein`,
    },
    {
      id: 'achievements' as const,
      title: 'Badges',
      icon: 'emoji_events',
      color: isLight ? '#B45309' : '#FACC15',
      value: `${unlockedBadges.length} / 6 badges`,
      sub: `${streakDays}d active streak`,
    },
    {
      id: 'google_health' as const,
      title: 'Health Connect',
      icon: 'health_and_safety',
      color: isLight ? '#047857' : '#25C77A',
      value: currentDay.wearableDeviceName
        ? 'Connected'
        : permissionMatrix.healthConnect === 'granted'
        ? 'Ready'
        : 'Not linked',
      sub: currentDay.wearableDeviceName
        ? `RHR ${currentDay.restingHeartRateBpm ?? '--'} bpm · ${
            currentDay.lastWearableSyncAt ?? 'Today'
          }`
        : 'Steps, sleep & vitals sync',
    },
    {
      id: 'customize_home' as const,
      title: 'Appearance',
      icon: 'tune',
      color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)',
      value: resolveColorPlate(settings.colorPlate, settings.accent).name,
      sub: `${
        SURFACE_EFFECT_OPTIONS.find((s) => s.id === settings.surfaceEffect)?.label ?? 'Liquid Glass'
      } · Cards & style`,
    },
  ];

  return (
    <div className="flex flex-col gap-3.5">
      {/* Insights Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((c, idx) => (
          <RevealOnScroll key={c.id} delayMs={Math.min(idx * 30, 180)}>
            <button
              type="button"
              onClick={() => setActiveSheet(c.id)}
              className="oneui-card-interactive w-full h-full p-4 md:p-5 flex items-center justify-between gap-2.5 text-left"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${c.color} 14%, transparent)`,
                    }}
                  >
                    <span
                      className="material-symbols-rounded text-[16px]"
                      style={{ color: c.color }}
                      aria-hidden="true"
                    >
                      {c.icon}
                    </span>
                  </span>
                  <span className="font-label text-[12px] font-semibold oneui-text-secondary truncate">
                    {c.title}
                  </span>
                </div>
                <p className="font-mono text-[18px] xl:text-[20px] font-bold oneui-text-primary tabular-nums truncate">
                  {c.value}
                </p>
                <p className="font-body text-[12px] oneui-text-secondary mt-0.5 truncate">
                  {c.sub}
                </p>
              </div>
              <span className="material-symbols-rounded text-[20px] oneui-text-secondary shrink-0">
                chevron_right
              </span>
            </button>
          </RevealOnScroll>
        ))}
      </div>

      {/* Live Cross-Metric Health Intersection Matrix + Reports Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <RevealOnScroll delayMs={100} className="lg:col-span-7">
          <section className="oneui-card h-full p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-rounded text-[20px] text-[#32B5F9]" aria-hidden="true">
                  hub
                </span>
                <div>
                  <h2 className="font-title text-[15px] font-bold oneui-text-primary">
                    Health Intersection Matrix
                  </h2>
                  <p className="font-label text-[11px] oneui-text-secondary">
                    30-day overlap across {intersections.sampleDays} logged days
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x oneui-divider border-t border-b oneui-divider py-3.5">
              <div className="pr-3">
                <p className="font-label text-[11px] oneui-text-secondary">All 3 Goals</p>
                <p className="font-mono text-[22px] font-bold text-[#25C77A] tabular-nums mt-0.5">
                  {intersections.allThreeGoalsDays}d
                </p>
                <p className="font-label text-[10px] oneui-text-secondary mt-0.5">
                  Steps ∩ Water ∩ Sleep
                </p>
              </div>

              <div className="px-3">
                <p className="font-label text-[11px] oneui-text-secondary">Rested &amp; Active</p>
                <p className="font-mono text-[22px] font-bold text-[#8B7CFF] tabular-nums mt-0.5">
                  {intersections.sleepAndStepsGoodDays}d
                </p>
                <p className="font-label text-[10px] oneui-text-secondary mt-0.5">
                  Sleep ∩ Step Goal
                </p>
              </div>

              <div className="pl-3">
                <p className="font-label text-[11px] oneui-text-secondary">Hydrated Motion</p>
                <p className="font-mono text-[22px] font-bold text-[#32B5F9] tabular-nums mt-0.5">
                  {intersections.hydrationAndActivityDays}d
                </p>
                <p className="font-label text-[10px] oneui-text-secondary mt-0.5">
                  Water ∩ Workout
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-title text-[13px] font-semibold oneui-text-primary">
                  Sleep × Next-Day Steps
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Next-day activity after ≥{targets.sleepHrs.toFixed(1)}h sleep vs shorter nights
                </p>
              </div>
              <div className="flex items-center gap-4 font-mono text-[13px] tabular-nums">
                <div className="text-right">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    Goal Sleep
                  </span>
                  <span className="font-bold text-[#25C77A]">
                    {intersections.avgStepsAfterGoodSleep !== null
                      ? `${intersections.avgStepsAfterGoodSleep.toLocaleString()} steps`
                      : 'Need data'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-label text-[10px] oneui-text-secondary block">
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
        <RevealOnScroll delayMs={140} className="lg:col-span-5">
          <button
            type="button"
            onClick={() => setActiveSheet('reports')}
            className="oneui-card-interactive w-full h-full p-5 flex items-center justify-between gap-4 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)',
                  color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)',
                }}
              >
                <span className="material-symbols-rounded text-[22px]">summarize</span>
              </div>
              <div className="min-w-0">
                <h2 className="font-title text-[16px] font-bold oneui-text-primary">
                  Weekly &amp; Monthly Reports
                </h2>
                <p className="font-body text-[12px] oneui-text-secondary mt-1 leading-relaxed">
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
}
