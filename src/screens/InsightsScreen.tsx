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

  const cards = [
    {
      id: 'steps' as const,
      title: 'Steps & Cadence',
      icon: 'footprint',
      color: '#25C77A',
      value: `${currentDay.stepsCount.toLocaleString()} steps`,
      sub: bestStepsDay
        ? `Best day: ${bestStepsDay.stepsCount.toLocaleString()} · ${formatDistance(
            stepsDistanceKm,
            settings.units.distance
          )}`
        : 'Hourly, weekly & 30-day chart',
    },
    {
      id: 'sleep' as const,
      title: 'Sleep & Consistency',
      icon: 'bedtime',
      color: '#8B7CFF',
      value:
        currentDay.sleepMins > 0
          ? formatSleepMinutes(currentDay.sleepMins)
          : 'No sleep data',
      sub:
        currentDay.bedtimeLabel && currentDay.wakeLabel
          ? `${currentDay.bedtimeLabel} – ${currentDay.wakeLabel}`
          : 'Overnight screen-off estimate & bedtime reminder',
    },
    {
      id: 'heart_body' as const,
      title: 'Heart, SpO2 & Body',
      icon: 'favorite',
      color: '#FF5A79',
      value:
        currentDay.heartRateBpm !== null
          ? `${currentDay.heartRateBpm} bpm`
          : 'No device connected',
      sub: `BMI ${bmi.value} (${bmi.category}) · ${formatWeight(
        profile.weightKg,
        settings.units.weight
      )}`,
    },
    {
      id: 'water' as const,
      title: 'Hydration Log',
      icon: 'water_drop',
      color: '#32B5F9',
      value: formatWater(currentDay.waterMl, settings.units.water),
      sub: `Daily target ${formatWater(targets.waterMl, settings.units.water)}`,
    },
    {
      id: 'nutrition' as const,
      title: 'Nutrition & Protein',
      icon: 'restaurant',
      color: '#FF7A45',
      value: `${currentDay.calories.toLocaleString()} kcal`,
      sub: `${currentDay.proteinG}g / ${targets.proteinG}g protein`,
    },
    {
      id: 'achievements' as const,
      title: 'Badges & Streaks',
      icon: 'emoji_events',
      color: '#FACC15',
      value: `${unlockedBadges.length} / 6 badges`,
      sub: `${streakDays} day active streak`,
    },
    {
      id: 'google_health' as const,
      title: 'Google Health Connect',
      icon: 'health_and_safety',
      color: '#25C77A',
      value: currentDay.wearableDeviceName
        ? 'Connected'
        : permissionMatrix.healthConnect === 'granted'
        ? 'Ready'
        : 'Not connected',
      sub: currentDay.wearableDeviceName
        ? `RHR ${currentDay.restingHeartRateBpm ?? '--'} bpm · Last sync ${
            currentDay.lastWearableSyncAt ?? 'today'
          }`
        : 'Read/write Steps, Sleep, Distance, Weight, Water & Vitals',
    },
    {
      id: 'customize_home' as const,
      title: 'Customize Dashboard',
      icon: 'tune',
      color: '#3E91FF',
      value: `${settings.accent.toUpperCase()} · ${settings.cardStyle}`,
      sub: 'Edit Home cards, corner style, text scale & accent',
    },
  ];

  return (
    <div className="flex flex-col gap-3.5">
      {/* Insights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {cards.map((c, idx) => (
          <RevealOnScroll key={c.id} delayMs={Math.min(idx * 35, 220)}>
            <button
              type="button"
              onClick={() => setActiveSheet(c.id)}
              className="oneui-card-interactive w-full h-full p-5 flex items-center justify-between gap-4 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${c.color} 16%, transparent)`,
                    }}
                  >
                    <span
                      className="material-symbols-rounded text-[18px]"
                      style={{ color: c.color }}
                    >
                      {c.icon}
                    </span>
                  </span>
                  <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                    {c.title}
                  </span>
                </div>
                <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums truncate">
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

      {/* Live Cross-Metric Health Intersection Matrix */}
      <RevealOnScroll delayMs={140}>
        <section className="oneui-card p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'color-mix(in srgb, #32B5F9 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[19px] text-[#32B5F9]">
                  hub
                </span>
              </span>
              <div>
                <h2 className="font-title text-[15px] font-bold oneui-text-primary">
                  Health Intersection Matrix
                </h2>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Cross-metric overlap from your last 30 real days ({intersections.sampleDays}{' '}
                  active)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[18px] oneui-subsurface p-3">
              <p className="font-label text-[11px] oneui-text-secondary">
                All 3 Goals
              </p>
              <p className="font-mono text-[20px] font-bold text-[#25C77A] tabular-nums mt-0.5">
                {intersections.allThreeGoalsDays}d
              </p>
              <p className="font-label text-[10px] oneui-text-secondary">
                Steps ∩ Water ∩ Sleep
              </p>
            </div>

            <div className="rounded-[18px] oneui-subsurface p-3">
              <p className="font-label text-[11px] oneui-text-secondary">
                Rested &amp; Active
              </p>
              <p className="font-mono text-[20px] font-bold text-[#8B7CFF] tabular-nums mt-0.5">
                {intersections.sleepAndStepsGoodDays}d
              </p>
              <p className="font-label text-[10px] oneui-text-secondary">
                Sleep ∩ Step Goal
              </p>
            </div>

            <div className="rounded-[18px] oneui-subsurface p-3">
              <p className="font-label text-[11px] oneui-text-secondary">
                Hydrated Motion
              </p>
              <p className="font-mono text-[20px] font-bold text-[#32B5F9] tabular-nums mt-0.5">
                {intersections.hydrationAndActivityDays}d
              </p>
              <p className="font-label text-[10px] oneui-text-secondary">
                Water ∩ 3k+ / Workout
              </p>
            </div>
          </div>

          <div className="rounded-[18px] oneui-subsurface p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="font-title text-[13px] font-semibold oneui-text-primary">
                Sleep × Next-Day Steps
              </p>
              <p className="font-label text-[11px] oneui-text-secondary">
                Compares next-day steps after ≥{targets.sleepHrs.toFixed(1)}h sleep vs shorter
                nights
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[13px] tabular-nums">
              <div className="text-right">
                <span className="font-label text-[10px] oneui-text-secondary block">
                  After Goal Sleep
                </span>
                <span className="font-bold text-[#25C77A]">
                  {intersections.avgStepsAfterGoodSleep !== null
                    ? `${intersections.avgStepsAfterGoodSleep.toLocaleString()} steps`
                    : 'Need data'}
                </span>
              </div>
              <div className="text-right">
                <span className="font-label text-[10px] oneui-text-secondary block">
                  After Short Sleep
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

      {/* Reports & CSV Banner */}
      <RevealOnScroll delayMs={180}>
        <button
          type="button"
          onClick={() => setActiveSheet('reports')}
          className="oneui-card-interactive w-full p-5 flex items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-[18px] flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span className="material-symbols-rounded text-[24px]">summarize</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-title text-[16px] font-bold oneui-text-primary">
                Weekly &amp; Monthly Reports
              </h2>
              <p className="font-body text-[12px] oneui-text-secondary mt-0.5">
                Compare 7-day vs 30-day averages and export full CSV log
              </p>
            </div>
          </div>
          <span className="material-symbols-rounded text-[22px] oneui-text-secondary shrink-0">
            chevron_right
          </span>
        </button>
      </RevealOnScroll>
    </div>
  );
}
