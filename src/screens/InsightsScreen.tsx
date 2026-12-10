import React from 'react';
import { useHealth } from '../hooks/useHealth';
import {
  calculateBmi,
  formatDistance,
  formatSleepMinutes,
  formatWater,
  formatWeight,
} from '../utils/healthMath';

export function InsightsScreen() {
  const {
    currentDay,
    profile,
    targets,
    settings,
    stepsDistanceKm,
    bestStepsDay,
    unlockedBadges,
    streakDays,
    setActiveSheet,
  } = useHealth();

  const bmi = calculateBmi(profile.weightKg, profile.heightCm);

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
  ];

  return (
    <div className="flex flex-col gap-3.5">
      {/* Insights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveSheet(c.id)}
            className="oneui-card-interactive rounded-[26px] p-5 flex items-center justify-between gap-4 text-left"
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
        ))}
      </div>

      {/* Reports & CSV Banner */}
      <button
        type="button"
        onClick={() => setActiveSheet('reports')}
        className="oneui-card-interactive rounded-[26px] p-5 flex items-center justify-between gap-4 text-left"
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
    </div>
  );
}
