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

const HERO_RADIUS = 66;
const HERO_CIRCUMFERENCE = 2 * Math.PI * HERO_RADIUS;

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
  const isLight = settings.theme === 'light';

  const stepProgress = Math.min(1, currentDay.stepsCount / Math.max(1, targets.steps));
  const stepPct = Math.round(stepProgress * 100);
  const remainingSteps = Math.max(0, targets.steps - currentDay.stepsCount);
  const strokeOffset = HERO_CIRCUMFERENCE * (1 - stepProgress);

  const waterProgress = Math.min(1, currentDay.waterMl / Math.max(1, targets.waterMl));
  const quickWaterAmount = settings.quickWaterMl;
  const quickWaterLabel = `+${formatWater(quickWaterAmount, settings.units.water)}`;

  const orderedWeekDays = useMemo(() => {
    return [...weekDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [weekDays]);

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

  const getGridSpanClass = (id: HomeCardId) => {
    if (id === 'weekly_chart') return 'col-span-2 lg:col-span-6';
    if (id === 'google_health') return 'col-span-2 lg:col-span-4';
    if (id === 'intersection') return 'col-span-2 lg:col-span-6';
    return 'col-span-1 lg:col-span-2';
  };

  const waterColor = isLight ? '#0369A1' : '#38BDF8';
  const sleepColor = isLight ? '#6D28D9' : '#9B8CFF';
  const heartColor = isLight ? '#BE123C' : '#FF5A79';
  const nutritionColor = isLight ? '#C2410C' : '#FF824E';
  const greenColor = isLight ? '#047857' : '#25C77A';

  const renderCard = (id: HomeCardId) => {
    switch (id) {
      case 'activity':
        return (
          <section className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[168px] gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                  Activity
                </span>
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--accent-primary) 13%, transparent)',
                  }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
                    aria-hidden="true"
                  >
                    directions_run
                  </span>
                </span>
              </div>

              <div className="my-1.5">
                {liveWorkout?.active ? (
                  <>
                    <p
                      className="font-mono text-[22px] font-bold tabular-nums leading-tight"
                      style={{ color: greenColor }}
                    >
                      {Math.floor(liveWorkout.elapsedSeconds / 60)}:
                      {String(liveWorkout.elapsedSeconds % 60).padStart(2, '0')}
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1 truncate">
                      Live {liveWorkout.activityType} ·{' '}
                      {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                    </p>
                  </>
                ) : currentDay.workouts.length > 0 ? (
                  <>
                    <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {currentDay.workouts.reduce((s, w) => s + w.durationMin, 0)} min
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.workouts.length} session
                      {currentDay.workouts.length > 1 ? 's' : ''} today
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-title text-[19px] font-bold oneui-text-primary leading-tight">
                      Ready
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1">
                      GPS walk, run or cycle
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary whitespace-nowrap"
            >
              {liveWorkout?.active ? 'View Live' : 'Start Workout'}
            </button>
          </section>
        );

      case 'water':
        return (
          <section className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[168px] gap-3">
            <button
              type="button"
              onClick={() => setActiveSheet('water')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                  Hydration
                </span>
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(50, 181, 249, 0.13)' }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: waterColor }}
                    aria-hidden="true"
                  >
                    water_drop
                  </span>
                </span>
              </div>

              <div className="my-1.5 w-full">
                <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                  {formatWater(currentDay.waterMl, settings.units.water)}
                </p>
                <div className="w-full h-1.5 rounded-full oneui-subsurface overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(waterProgress * 100)}%`,
                      backgroundColor: '#32B5F9',
                    }}
                  />
                </div>
                <p className="font-label text-[11px] oneui-text-secondary mt-1.5 tabular-nums">
                  Goal {formatWater(targets.waterMl, settings.units.water)}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => logWater(quickWaterAmount)}
              className="pebble-spring w-full min-h-[38px] rounded-full font-label text-[12px] font-semibold whitespace-nowrap border"
              style={{
                backgroundColor: 'rgba(50, 181, 249, 0.14)',
                borderColor: 'rgba(50, 181, 249, 0.24)',
                color: waterColor,
              }}
            >
              {quickWaterLabel}
            </button>
          </section>
        );

      case 'sleep':
        return (
          <section className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[168px] gap-3">
            <button
              type="button"
              onClick={() => setActiveSheet('sleep')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                  Sleep
                </span>
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(139, 124, 255, 0.14)' }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: sleepColor }}
                    aria-hidden="true"
                  >
                    bedtime
                  </span>
                </span>
              </div>

              <div className="my-1.5">
                {currentDay.sleepMins > 0 ? (
                  <>
                    <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {formatSleepMinutes(currentDay.sleepMins)}
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.sleepSource === 'health_connect'
                        ? 'Health Connect sync'
                        : currentDay.sleepSource === 'screen_usage'
                        ? 'Overnight screen off'
                        : 'Manual entry'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-title text-[16px] font-bold oneui-text-primary leading-tight">
                      No sleep data
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1">
                      Overnight screen-off estimate
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('sleep')}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold whitespace-nowrap"
              style={{ color: sleepColor }}
            >
              {currentDay.sleepMins > 0 ? 'Sleep Details' : 'Log Sleep'}
            </button>
          </section>
        );

      case 'heart_rate':
        return (
          <section className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[168px] gap-3">
            <button
              type="button"
              onClick={() => setActiveSheet('heart_body')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                  Heart Rate
                </span>
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(255, 90, 121, 0.14)' }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: heartColor }}
                    aria-hidden="true"
                  >
                    favorite
                  </span>
                </span>
              </div>

              <div className="my-1.5">
                {currentDay.heartRateBpm !== null ? (
                  <>
                    <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {currentDay.heartRateBpm}{' '}
                      <span className="text-[12px] font-normal oneui-text-secondary">bpm</span>
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.wearableDeviceName || 'Health Connect'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-title text-[16px] font-bold oneui-text-primary leading-snug">
                      No wearable
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-1 line-clamp-2">
                      {hcStatusMsg || 'Connect watch via Health Connect'}
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => void handleConnectHr(e)}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold whitespace-nowrap"
              style={{ color: heartColor }}
            >
              {currentDay.heartRateBpm !== null ? 'Sync Wearable' : 'Connect'}
            </button>
          </section>
        );

      case 'nutrition':
        return (
          <section className="oneui-card-interactive h-full p-4 flex flex-col justify-between min-h-[168px] gap-3">
            <button
              type="button"
              onClick={() => setActiveSheet('nutrition')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                  Nutrition
                </span>
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(255, 122, 69, 0.14)' }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: nutritionColor }}
                    aria-hidden="true"
                  >
                    restaurant
                  </span>
                </span>
              </div>

              <div className="my-1.5">
                <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                  {currentDay.calories.toLocaleString()} kcal
                </p>
                <p className="font-label text-[11px] oneui-text-secondary mt-1 tabular-nums">
                  {currentDay.proteinG}g / {targets.proteinG}g protein
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('nutrition')}
              className="pebble-spring w-full min-h-[38px] rounded-full oneui-subsurface font-label text-[12px] font-semibold whitespace-nowrap"
              style={{ color: nutritionColor }}
            >
              Log Meal
            </button>
          </section>
        );

      case 'google_health':
        return (
          <button
            type="button"
            onClick={() => setActiveSheet('google_health')}
            className="oneui-card-interactive w-full h-full p-4 flex items-center justify-between gap-3 cursor-pointer text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'rgba(37, 199, 122, 0.14)' }}
              >
                <span
                  className="material-symbols-rounded text-[20px]"
                  style={{ color: greenColor }}
                  aria-hidden="true"
                >
                  health_and_safety
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-[14px] font-bold oneui-text-primary truncate">
                  Google Health Connect
                </p>
                <p className="font-label text-[11px] oneui-text-secondary truncate mt-0.5">
                  {currentDay.wearableDeviceName
                    ? `Synced · RHR ${
                        currentDay.restingHeartRateBpm ?? '--'
                      } bpm · ${currentDay.lastWearableSyncAt ?? ''}`
                    : permissionMatrix.healthConnect === 'granted'
                    ? 'Connected — tap to inspect or sync'
                    : 'Steps, Sleep, Weight, Heart Rate & SpO2'}
                </p>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-0.5 font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
              style={{ color: greenColor }}
            >
              <span>{permissionMatrix.healthConnect === 'granted' ? 'Manage' : 'Connect'}</span>
              <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                chevron_right
              </span>
            </span>
          </button>
        );

      case 'intersection':
        return (
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className="oneui-card-interactive w-full h-full p-4 flex flex-col justify-between gap-3 cursor-pointer text-left"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(50, 181, 249, 0.14)' }}
                >
                  <span
                    className="material-symbols-rounded text-[16px]"
                    style={{ color: waterColor }}
                    aria-hidden="true"
                  >
                    hub
                  </span>
                </span>
                <h2 className="font-title text-[14px] font-bold oneui-text-primary truncate">
                  Habit Overlap (30d)
                </h2>
              </div>
              <span className="font-label text-[11px] oneui-text-secondary shrink-0 whitespace-nowrap">
                {intersections.sampleDays} days logged
              </span>
            </div>

            {intersections.sampleDays === 0 ? (
              <p className="font-body text-[12px] oneui-text-secondary leading-relaxed">
                Log steps, water, and sleep across multiple days to see how your habits reinforce one another.
              </p>
            ) : (
              <div className="grid grid-cols-3 divide-x oneui-divider border-t oneui-divider pt-3 w-full">
                <div className="pr-2">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    All 3 Goals
                  </span>
                  <span
                    className="font-mono text-[16px] font-bold tabular-nums"
                    style={{ color: greenColor }}
                  >
                    {intersections.allThreeGoalsDays}d
                  </span>
                </div>
                <div className="px-2.5">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    Sleep ∩ Steps
                  </span>
                  <span
                    className="font-mono text-[16px] font-bold tabular-nums"
                    style={{ color: sleepColor }}
                  >
                    {intersections.sleepAndStepsGoodDays}d
                  </span>
                </div>
                <div className="pl-2.5">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    Water ∩ Active
                  </span>
                  <span
                    className="font-mono text-[16px] font-bold tabular-nums"
                    style={{ color: waterColor }}
                  >
                    {intersections.hydrationAndActivityDays}d
                  </span>
                </div>
              </div>
            )}
          </button>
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
                  Tap any bar to switch the active day
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('steps')}
                className="pebble-spring min-h-[36px] px-2 font-label text-[12px] font-semibold whitespace-nowrap inline-flex items-center gap-0.5"
                style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
              >
                <span>View All</span>
                <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {orderedWeekDays.map((day) => {
                const pct = Math.max(5, Math.round((day.stepsCount / weeklyMaxSteps) * 100));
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
                    <div className="w-full max-w-[24px] h-16 rounded-full oneui-subsurface flex items-end overflow-hidden p-0.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pct}%` }}
                        transition={
                          settings.motionEffects.bounce
                            ? { type: 'spring', stiffness: 360, damping: 20 }
                            : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
                        }
                        className="w-full rounded-full"
                        style={{
                          backgroundColor: metGoal
                            ? '#25C77A'
                            : isSelected
                            ? 'var(--accent-primary)'
                            : 'color-mix(in srgb, var(--accent-primary) 34%, transparent)',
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
      {/* HERO STEP CARD: Pure Frosted iOS Activity Card */}
      <RevealOnScroll>
        <section className="oneui-card-interactive oneui-card-hero p-5 md:p-6 text-left">
          <button
            type="button"
            onClick={() => setActiveSheet('steps')}
            aria-label="Open steps detail view"
            className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[18px]"
          >
            {/* Header Row */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)',
                  }}
                >
                  <span
                    className="material-symbols-rounded text-[18px]"
                    style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
                    aria-hidden="true"
                  >
                    footprint
                  </span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-[16px] font-bold oneui-text-primary leading-tight">
                    Daily Steps
                  </h2>
                  <p className="font-label text-[12px] oneui-text-secondary mt-0.5 truncate">
                    {sensorStatus === 'listening'
                      ? stepSource === 'hardware_step_counter'
                        ? 'Hardware step counter active'
                        : stepSource === 'web_motion'
                        ? 'Motion sensor active'
                        : 'Accelerometer active'
                      : sensorStatus === 'denied'
                      ? 'Activity permission denied'
                      : sensorStatus === 'unavailable'
                      ? 'No step sensor detected'
                      : 'Enable sensor access to count steps'}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-0.5 font-label text-[12px] font-semibold oneui-text-secondary whitespace-nowrap shrink-0 pt-0.5">
                <span>{streakDays > 0 ? `${streakDays}d streak · Trends` : 'Trends'}</span>
                <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </span>
            </div>

            {/* Body: Ring Gauge + Goal Bar & Telemetry */}
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
              <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                <svg
                  className="w-40 h-40 -rotate-90"
                  viewBox="0 0 160 160"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="stepsHeroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--accent-primary)" />
                      <stop offset="100%" stopColor={stepPct >= 100 ? '#25C77A' : 'var(--accent-secondary)'} />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="80"
                    cy="80"
                    r={HERO_RADIUS}
                    fill="none"
                    stroke="var(--bg-elevated)"
                    strokeWidth="11"
                  />
                  <motion.circle
                    cx="80"
                    cy="80"
                    r={HERO_RADIUS}
                    fill="none"
                    stroke="url(#stepsHeroRingGrad)"
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={HERO_CIRCUMFERENCE}
                    initial={{ strokeDashoffset: HERO_CIRCUMFERENCE }}
                    animate={{ strokeDashoffset: strokeOffset }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                  {motionMoving && (
                    <span
                      className="font-label text-[10px] font-semibold mb-0.5"
                      style={{ color: greenColor }}
                    >
                      Moving
                    </span>
                  )}
                  <span className="font-display text-[30px] leading-[34px] font-extrabold oneui-text-primary tabular-nums">
                    {currentDay.stepsCount.toLocaleString()}
                  </span>
                  <span className="font-label text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
                    {stepPct}% of goal
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full flex flex-col gap-4">
                {/* Daily Target Progress Track */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-label font-medium oneui-text-secondary tabular-nums">
                      Goal {targets.steps.toLocaleString()} steps
                    </span>
                    <span
                      className="font-mono font-semibold tabular-nums"
                      style={{
                        color:
                          stepPct >= 100
                            ? greenColor
                            : isLight
                            ? 'var(--accent-primary)'
                            : 'var(--accent-soft)',
                      }}
                    >
                      {remainingSteps === 0
                        ? 'Goal reached'
                        : `${remainingSteps.toLocaleString()} left`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full oneui-subsurface overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(stepProgress > 0 ? 4 : 0, stepPct)}%`,
                        backgroundColor:
                          stepPct >= 100 ? '#25C77A' : 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>

                {/* Hairline-Divided Telemetry Row */}
                <div className="grid grid-cols-3 divide-x oneui-divider border-t oneui-divider pt-3.5">
                  <div className="pr-3 flex flex-col gap-0.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Distance
                    </span>
                    <span className="font-mono text-[16px] md:text-[18px] font-bold oneui-text-primary tabular-nums">
                      {formatDistance(stepsDistanceKm, settings.units.distance)}
                    </span>
                  </div>

                  <div className="px-3 flex flex-col gap-0.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Burned
                    </span>
                    <span className="font-mono text-[16px] md:text-[18px] font-bold oneui-text-primary tabular-nums">
                      {stepsCaloriesKcal} kcal
                    </span>
                  </div>

                  <div className="pl-3 flex flex-col gap-0.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Active
                    </span>
                    <span className="font-mono text-[16px] md:text-[18px] font-bold oneui-text-primary tabular-nums">
                      {activeMinutesToday} min
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </button>

          {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
            <div className="mt-4 pt-3.5 border-t oneui-divider flex items-center justify-between gap-3">
              <p className="font-body text-[12px] oneui-text-secondary">
                {sensorStatus === 'denied'
                  ? 'Activity recognition permission was denied.'
                  : 'Allow motion access to count steps automatically.'}
              </p>
              <button
                type="button"
                onClick={() => void enableMotionSensors()}
                className="pebble-spring liquid-cta min-h-[38px] px-4 rounded-full text-white font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
              >
                Grant Sensor
              </button>
            </div>
          )}
        </section>
      </RevealOnScroll>

      {/* Responsive iOS Bento Grid (2-col mobile, 6-track desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {visibleCards.map((card, idx) => (
          <RevealOnScroll
            key={card.id}
            delayMs={Math.min(idx * 35, 200)}
            className={getGridSpanClass(card.id)}
          >
            {renderCard(card.id)}
          </RevealOnScroll>
        ))}
      </div>

      {/* Customize Home */}
      <RevealOnScroll delayMs={100}>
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
