import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useHealth } from '../hooks/useHealth';
import type { HomeCardId } from '../types/health';
import {
  computeHealthIntersections,
  formatDistance,
  formatSleepMinutes,
  formatWater,
} from '../utils/healthMath';

const HERO_RADIUS = 72;
const HERO_CIRCUMFERENCE = 2 * Math.PI * HERO_RADIUS;

const WIDE_HOME_CARDS = new Set<HomeCardId>([
  'google_health',
  'intersection',
  'weekly_chart',
]);

export function HomeScreen() {
  const {
    currentDay,
    weekDays,
    monthDays,
    targets,
    settings,
    stepsDistanceKm,
    stepsCaloriesKcal,
    activeMinutesToday,
    sensorStatus,
    stepSource,
    motionMoving,
    liveWorkout,
    streakDays,
    permissionMatrix,
    enableMotionSensors,
    connectHealthConnect,
    syncHealthConnect,
    logWater,
    setActiveTab,
    setActiveSheet,
    selectDate,
  } = useHealth();

  const [hcStatusMsg, setHcStatusMsg] = useState<string | null>(null);

  const stepProgress = Math.min(1, currentDay.stepsCount / Math.max(1, targets.steps));
  const stepPct = Math.round(stepProgress * 100);
  const strokeOffset = HERO_CIRCUMFERENCE * (1 - stepProgress);

  const waterProgress = Math.min(1, currentDay.waterMl / Math.max(1, targets.waterMl));
  const quickWaterAmount = settings.quickWaterMl;
  const quickWaterLabel = `+${formatWater(quickWaterAmount, settings.units.water)}`;

  const orderedWeekDays = useMemo(() => {
    const startOffset = settings.weekStart === 'sun' ? 0 : 1;
    return [...weekDays].sort((a, b) => {
      const da = new Date(`${a.dateKey}T12:00:00`).getDay();
      const db = new Date(`${b.dateKey}T12:00:00`).getDay();
      return ((da - startOffset + 7) % 7) - ((db - startOffset + 7) % 7);
    });
  }, [weekDays, settings.weekStart]);

  const weeklyMaxSteps = Math.max(
    targets.steps,
    ...weekDays.map((d) => d.stepsCount),
    1000
  );

  const intersections = useMemo(
    () => computeHealthIntersections(monthDays, targets),
    [monthDays, targets]
  );

  const handleConnectHr = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await connectHealthConnect();
    if (!res.opened && res.error) {
      setHcStatusMsg(res.error);
      const syncRes = await syncHealthConnect();
      if (!syncRes.connected && syncRes.message) {
        setHcStatusMsg(syncRes.message);
      }
    } else {
      setHcStatusMsg('Checking Google Health Connect...');
    }
  };

  const visibleCards = settings.homeCards.filter((c) => c.visible);

  const renderCard = (id: HomeCardId) => {
    switch (id) {
      case 'activity':
        return (
          <div
            onClick={() => setActiveTab('activity')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab('activity');
              }
            }}
            className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[164px] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                Activity
              </span>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
                }}
              >
                <span
                  className="material-symbols-rounded text-[18px]"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  directions_run
                </span>
              </span>
            </div>

            <div className="my-2">
              {liveWorkout?.active ? (
                <>
                  <p className="font-mono text-[20px] font-bold text-[#25C77A] tabular-nums">
                    {Math.floor(liveWorkout.elapsedSeconds / 60)}:
                    {String(liveWorkout.elapsedSeconds % 60).padStart(2, '0')}
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-0.5 truncate">
                    Live {liveWorkout.activityType} ·{' '}
                    {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                  </p>
                </>
              ) : currentDay.workouts.length > 0 ? (
                <>
                  <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums">
                    {currentDay.workouts.reduce((s, w) => s + w.durationMin, 0)} min
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-0.5 truncate">
                    {currentDay.workouts.length} session
                    {currentDay.workouts.length > 1 ? 's' : ''} today
                  </p>
                </>
              ) : (
                <>
                  <p className="font-title text-[16px] font-bold oneui-text-primary">
                    Ready
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                    GPS walk, run or cycle
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab('activity');
              }}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary"
            >
              {liveWorkout?.active ? 'View Live' : 'Start Workout'}
            </button>
          </div>
        );

      case 'water':
        return (
          <div
            onClick={() => setActiveSheet('water')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('water');
              }
            }}
            className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[164px] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                Water
              </span>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, #32B5F9 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[18px] text-[#32B5F9]">
                  water_drop
                </span>
              </span>
            </div>

            <div className="my-2">
              <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums">
                {formatWater(currentDay.waterMl, settings.units.water)}
              </p>
              <div className="w-full h-1.5 rounded-full oneui-subsurface overflow-hidden mt-2">
                <div
                  className="h-full rounded-full bg-[#32B5F9] transition-all duration-300"
                  style={{ width: `${Math.round(waterProgress * 100)}%` }}
                />
              </div>
              <p className="font-label text-[11px] oneui-text-secondary mt-1 tabular-nums">
                Goal {formatWater(targets.waterMl, settings.units.water)}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                logWater(quickWaterAmount);
              }}
              className="pebble-spring w-full min-h-[38px] rounded-full text-white font-label text-[12px] font-semibold bg-[#0284C7] hover:bg-[#0369A1]"
            >
              {quickWaterLabel}
            </button>
          </div>
        );

      case 'sleep':
        return (
          <div
            onClick={() => setActiveSheet('sleep')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('sleep');
              }
            }}
            className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[164px] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                Sleep
              </span>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, #8B7CFF 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[18px] text-[#8B7CFF]">
                  bedtime
                </span>
              </span>
            </div>

            <div className="my-2">
              {currentDay.sleepMins > 0 ? (
                <>
                  <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums">
                    {formatSleepMinutes(currentDay.sleepMins)}
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-1 truncate">
                    {currentDay.sleepSource === 'health_connect'
                      ? 'Health Connect sync'
                      : currentDay.sleepSource === 'screen_usage'
                      ? 'Phone screen-off estimate'
                      : 'Manual entry'}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-title text-[16px] font-bold oneui-text-primary">
                    No sleep data
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-1">
                    Auto-estimates overnight screen off
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSheet('sleep');
              }}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold text-[#8B7CFF]"
            >
              {currentDay.sleepMins > 0 ? 'Sleep Details' : 'Log Sleep'}
            </button>
          </div>
        );

      case 'heart_rate':
        return (
          <div
            onClick={() => setActiveSheet('heart_body')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('heart_body');
              }
            }}
            className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[164px] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                Heart Rate
              </span>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, #FF5A79 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[18px] text-[#FF5A79]">
                  favorite
                </span>
              </span>
            </div>

            <div className="my-2">
              {currentDay.heartRateBpm !== null ? (
                <>
                  <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums">
                    {currentDay.heartRateBpm}{' '}
                    <span className="text-[12px] font-normal oneui-text-secondary">bpm</span>
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-0.5 truncate">
                    {currentDay.wearableDeviceName || 'Health Connect'}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-title text-[14px] font-bold oneui-text-primary leading-snug">
                    No device connected
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-1 line-clamp-2">
                    {hcStatusMsg || 'Requires a watch or band via Health Connect'}
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => void handleConnectHr(e)}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold text-[#FF5A79]"
            >
              {currentDay.heartRateBpm !== null ? 'Sync Wearable' : 'Connect'}
            </button>
          </div>
        );

      case 'nutrition':
        return (
          <div
            onClick={() => setActiveSheet('nutrition')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('nutrition');
              }
            }}
            className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[164px] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                Nutrition
              </span>
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, #FF7A45 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[18px] text-[#FF7A45]">
                  restaurant
                </span>
              </span>
            </div>

            <div className="my-2">
              <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums">
                {currentDay.calories.toLocaleString()} kcal
              </p>
              <p className="font-label text-[11px] oneui-text-secondary mt-1 tabular-nums">
                {currentDay.proteinG}g / {targets.proteinG}g protein
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSheet('nutrition');
              }}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold text-[#FF7A45]"
            >
              Log Meal
            </button>
          </div>
        );

      case 'google_health':
        return (
          <div
            onClick={() => setActiveSheet('google_health')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('google_health');
              }
            }}
            className="oneui-card-interactive p-4 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'color-mix(in srgb, #25C77A 16%, transparent)',
                }}
              >
                <span className="material-symbols-rounded text-[22px] text-[#25C77A]">
                  health_and_safety
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-title text-[14px] font-bold oneui-text-primary truncate">
                  Google Health Connect
                </p>
                <p className="font-label text-[11px] oneui-text-secondary truncate">
                  {currentDay.wearableDeviceName
                    ? `Synced · RHR ${
                        currentDay.restingHeartRateBpm ?? '--'
                      } bpm · ${currentDay.lastWearableSyncAt ?? ''}`
                    : permissionMatrix.healthConnect === 'granted'
                    ? 'Connected — tap to inspect or sync records'
                    : 'Sync Steps, Sleep, Distance, Weight, HR, HRV & SpO2'}
                </p>
              </div>
            </div>
            <span className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold shrink-0 text-[#25C77A]">
              {permissionMatrix.healthConnect === 'granted' ? 'Manage' : 'Connect'}
            </span>
          </div>
        );

      case 'intersection':
        return (
          <div
            onClick={() => setActiveTab('insights')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab('insights');
              }
            }}
            className="oneui-card-interactive p-4 flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-rounded text-[19px] text-[#32B5F9]">
                  hub
                </span>
                <h2 className="font-title text-[14px] font-bold oneui-text-primary">
                  Health Habit Intersection (30d)
                </h2>
              </div>
              <span className="font-label text-[11px] oneui-text-secondary">
                {intersections.sampleDays} logged days
              </span>
            </div>

            {intersections.sampleDays === 0 ? (
              <p className="font-body text-[12px] oneui-text-secondary">
                Log steps, water, and sleep across days to reveal how your habits intersect.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[16px] oneui-subsurface p-2.5">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    All 3 Goals
                  </span>
                  <span className="font-mono text-[16px] font-bold text-[#25C77A] tabular-nums">
                    {intersections.allThreeGoalsDays}d
                  </span>
                </div>
                <div className="rounded-[16px] oneui-subsurface p-2.5">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    Sleep ∩ Steps
                  </span>
                  <span className="font-mono text-[16px] font-bold text-[#8B7CFF] tabular-nums">
                    {intersections.sleepAndStepsGoodDays}d
                  </span>
                </div>
                <div className="rounded-[16px] oneui-subsurface p-2.5">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    Water ∩ Active
                  </span>
                  <span className="font-mono text-[16px] font-bold text-[#32B5F9] tabular-nums">
                    {intersections.hydrationAndActivityDays}d
                  </span>
                </div>
              </div>
            )}
          </div>
        );

      case 'weekly_chart':
        return (
          <section className="oneui-card p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-title text-[15px] font-bold oneui-text-primary">
                  Weekly Steps
                </h2>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Tap a bar to inspect that day or view full charts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('steps')}
                className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold"
                style={{ color: 'var(--accent-soft)' }}
              >
                View All
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {orderedWeekDays.map((day) => {
                const pct = Math.max(4, Math.round((day.stepsCount / weeklyMaxSteps) * 100));
                const isSelected = day.dateKey === currentDay.dateKey;
                const metGoal = day.stepsCount >= targets.steps;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => selectDate(day.dateKey)}
                    className="flex flex-col items-center gap-1.5 h-full justify-end group"
                    aria-label={`${day.dayShort}: ${day.stepsCount} steps`}
                  >
                    <span className="font-mono text-[10px] oneui-text-secondary tabular-nums">
                      {day.stepsCount >= 1000
                        ? `${(day.stepsCount / 1000).toFixed(1)}k`
                        : day.stepsCount > 0
                        ? day.stepsCount
                        : '0'}
                    </span>
                    <div className="w-full max-w-[26px] h-16 rounded-full oneui-subsurface flex items-end overflow-hidden p-0.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pct}%` }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full rounded-full"
                        style={{
                          backgroundColor: metGoal
                            ? '#25C77A'
                            : isSelected
                            ? 'var(--accent-primary)'
                            : 'color-mix(in srgb, var(--accent-primary) 45%, transparent)',
                        }}
                      />
                    </div>
                    <span
                      className={`font-label text-[11px] ${
                        isSelected ? 'oneui-text-primary font-bold' : 'oneui-text-secondary'
                      }`}
                    >
                      {day.dayLetter}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* HERO: Big Animated Steps Ring + Derived Distance, Calories & Active Minutes */}
      <RevealOnScroll>
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => setActiveSheet('steps')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveSheet('steps');
            }
          }}
          className="oneui-card-interactive oneui-card-hero p-5 md:p-6 cursor-pointer text-left"
          aria-label="Open steps detail view"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, #25C77A 16%, transparent)' }}
              >
                <span className="material-symbols-rounded text-[18px] text-[#25C77A]">
                  footprint
                </span>
              </span>
              <div>
                <h2 className="font-title text-[16px] font-bold oneui-text-primary">
                  Daily Steps
                </h2>
                <p className="font-label text-[11px] oneui-text-secondary">
                  {sensorStatus === 'listening'
                    ? stepSource === 'hardware_step_counter'
                      ? 'Android hardware counter active'
                      : stepSource === 'web_motion'
                      ? 'Web motion sensor active'
                      : 'Hardware accelerometer active'
                    : sensorStatus === 'denied'
                    ? 'Activity permission denied'
                    : sensorStatus === 'unavailable'
                    ? 'No step sensor detected on this device'
                    : 'Tap to enable hardware step sensor'}
                </p>
              </div>
            </div>

            <span className="font-label text-[11px] font-semibold px-2.5 py-1 rounded-full oneui-subsurface oneui-text-secondary">
              {streakDays > 0 ? `${streakDays}d streak` : 'Details'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
            {/* Animated Ring */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg className="w-44 h-44 -rotate-90" viewBox="0 0 170 170" aria-hidden="true">
                <defs>
                  <linearGradient id="stepsHeroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-primary)" />
                    <stop offset="55%" stopColor="#32B5F9" />
                    <stop offset="100%" stopColor="#25C77A" />
                  </linearGradient>
                </defs>
                <circle
                  cx="85"
                  cy="85"
                  r={HERO_RADIUS}
                  fill="none"
                  stroke="var(--bg-elevated)"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="85"
                  cy="85"
                  r={HERO_RADIUS}
                  fill="none"
                  stroke="url(#stepsHeroRingGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={HERO_CIRCUMFERENCE}
                  initial={{ strokeDashoffset: HERO_CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                {motionMoving && (
                  <span className="font-label text-[10px] font-semibold text-[#25C77A] mb-0.5">
                    Moving
                  </span>
                )}
                <span className="font-display text-[32px] leading-[36px] font-extrabold oneui-text-primary tabular-nums">
                  {currentDay.stepsCount.toLocaleString()}
                </span>
                <span className="font-label text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
                  of {targets.steps.toLocaleString()} ({stepPct}%)
                </span>
              </div>
            </div>

            {/* 3 Real Derived Sub-metrics below/beside ring */}
            <div className="w-full grid grid-cols-3 gap-2.5">
              <div className="rounded-[20px] oneui-subsurface p-3 flex flex-col gap-0.5">
                <span className="material-symbols-rounded text-[18px] text-[#32B5F9]">
                  route
                </span>
                <span className="font-mono text-[15px] font-bold oneui-text-primary tabular-nums mt-1">
                  {formatDistance(stepsDistanceKm, settings.units.distance)}
                </span>
                <span className="font-label text-[11px] oneui-text-secondary">
                  Distance
                </span>
              </div>

              <div className="rounded-[20px] oneui-subsurface p-3 flex flex-col gap-0.5">
                <span className="material-symbols-rounded text-[18px] text-[#FF7A45]">
                  local_fire_department
                </span>
                <span className="font-mono text-[15px] font-bold oneui-text-primary tabular-nums mt-1">
                  {stepsCaloriesKcal} kcal
                </span>
                <span className="font-label text-[11px] oneui-text-secondary">
                  Burned
                </span>
              </div>

              <div className="rounded-[20px] oneui-subsurface p-3 flex flex-col gap-0.5">
                <span className="material-symbols-rounded text-[18px] text-[#25C77A]">
                  timer
                </span>
                <span className="font-mono text-[15px] font-bold oneui-text-primary tabular-nums mt-1">
                  {activeMinutesToday} min
                </span>
                <span className="font-label text-[11px] oneui-text-secondary">
                  Active
                </span>
              </div>
            </div>
          </div>

          {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-3 pt-3 border-t oneui-divider flex items-center justify-between gap-3"
            >
              <p className="font-body text-[12px] oneui-text-secondary">
                {sensorStatus === 'denied'
                  ? 'Activity recognition permission was denied.'
                  : 'Enable motion permission to count steps automatically.'}
              </p>
              <button
                type="button"
                onClick={() => void enableMotionSensors()}
                className="pebble-spring px-3.5 py-2 rounded-full text-white font-label text-[12px] font-semibold shrink-0"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Grant Sensor
              </button>
            </div>
          )}
        </motion.section>
      </RevealOnScroll>

      {/* Customizable Home Cards with IntersectionObserver Scroll-Reveal */}
      <div className="grid grid-cols-2 gap-3.5">
        {visibleCards.map((card, idx) => {
          const isWide = WIDE_HOME_CARDS.has(card.id);
          return (
            <RevealOnScroll
              key={card.id}
              delayMs={Math.min(idx * 45, 240)}
              className={isWide ? 'col-span-2' : 'col-span-1'}
            >
              {renderCard(card.id)}
            </RevealOnScroll>
          );
        })}
      </div>

      {/* Customize Home Action */}
      <RevealOnScroll delayMs={120}>
        <button
          type="button"
          onClick={() => setActiveSheet('customize_home')}
          className="pebble-spring w-full min-h-[44px] oneui-card flex items-center justify-center gap-2 font-label text-[13px] font-semibold oneui-text-secondary hover:oneui-text-primary"
        >
          <span className="material-symbols-rounded text-[18px]">tune</span>
          <span>Customize Home Cards &amp; Appearance</span>
        </button>
      </RevealOnScroll>
    </div>
  );
}
