import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FitnessRadialRing } from '../components/FitnessRadialRing';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useHealth } from '../hooks/useHealth';
import type { HomeCardId } from '../types/health';
import { deriveCaloriesTarget } from '../utils/activityRings';
import {
  computeHealthIntersections,
  formatDistance,
  formatSleepMinutes,
  formatWater,
} from '../utils/healthMath';

function DuotoneBadge({
  icon,
  color,
  size = 'md',
}: {
  icon: string;
  color: string;
  size?: 'sm' | 'md';
}) {
  const box = size === 'sm' ? 'w-8 h-8 rounded-[10px]' : 'w-10 h-10 rounded-[14px]';
  const glyph = size === 'sm' ? 'text-[18px]' : 'text-[21px]';
  return (
    <span
      className={`icon-badge-surface ${box} flex items-center justify-center shrink-0 border`}
      style={{
        background: `linear-gradient(155deg, color-mix(in srgb, ${color} 24%, rgba(255,255,255,0.1)) 0%, color-mix(in srgb, ${color} 10%, transparent) 100%)`,
        borderColor: `color-mix(in srgb, ${color} 32%, transparent)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px -8px color-mix(in srgb, ${color} 55%, transparent)`,
      }}
    >
      <span
        className={`material-symbols-rounded ${glyph}`}
        style={{
          color,
          fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 24",
        }}
        aria-hidden="true"
      >
        {icon}
      </span>
    </span>
  );
}

export const HomeScreen = React.memo(function HomeScreen() {
  const {
    currentDay,
    weekDays,
    monthDays,
    targets,
    settings,
    effectiveTheme,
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
  const isLight = effectiveTheme === 'light';

  const caloriesTarget = deriveCaloriesTarget(targets.steps);
  const activeTarget = 45;

  const waterProgress = Math.min(1, currentDay.waterMl / Math.max(1, targets.waterMl));
  const waterPct = Math.round(waterProgress * 100);
  const waterVisualHeight = currentDay.waterMl > 0 ? Math.max(16, Math.round(waterProgress * 82)) : 8;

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
    if (id === 'steps_hero') return 'col-span-2 lg:col-span-6';
    if (id === 'weekly_chart') return 'col-span-2 lg:col-span-6';
    if (id === 'google_health') return 'col-span-2 lg:col-span-3';
    if (id === 'intersection') return 'col-span-2 lg:col-span-3';
    return 'col-span-1 lg:col-span-3';
  };

  const waterColor = isLight ? '#0284C7' : '#38BDF8';
  const sleepColor = isLight ? '#6D28D9' : '#A78BFA';
  const heartColor = isLight ? '#E11D48' : '#FF375F';
  const nutritionColor = isLight ? '#D97706' : '#FF9F0A';
  const greenColor = isLight ? '#059669' : '#30D158';
  const accentColor = isLight ? 'var(--accent-primary)' : 'var(--accent-soft)';

  const renderCard = (id: HomeCardId) => {
    switch (id) {
      case 'steps_hero':
        return (
          <section
            className="ios-glass-card ios-glass-hero ios-glass-interactive funky-aura-card text-left"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': 'var(--accent-primary)',
            } as React.CSSProperties}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveSheet('steps')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveSheet('steps');
                }
              }}
              aria-label="Open steps detail view"
              className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[18px]"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <DuotoneBadge icon="footprint" color={accentColor} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-[16px] font-bold oneui-text-primary leading-tight">
                        Activity Rings
                      </h2>
                      {streakDays > 0 && (
                        <span className="ios-micro-label text-[#30D158]">
                          · {streakDays}d Streak
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-0.5 truncate">
                      {sensorStatus === 'listening'
                        ? stepSource === 'hardware_step_counter'
                          ? 'Hardware step counter active'
                          : stepSource === 'web_motion'
                          ? 'Motion sensor active'
                          : 'Accelerometer active'
                        : sensorStatus === 'denied'
                        ? 'Activity permission denied'
                        : sensorStatus === 'unavailable'
                        ? 'Manual / Health Connect sync'
                        : 'Allow sensors to count steps'}
                    </p>
                  </div>
                </div>

                <span
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold whitespace-nowrap shrink-0 pt-1"
                  style={{ color: accentColor }}
                >
                  <span>Details</span>
                  <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                    chevron_right
                  </span>
                </span>
              </div>

              {/* Apple Fitness Radial Ring + Breakdown Bars */}
              <div className="flex flex-col md:flex-row items-center gap-5 md:gap-8">
                <FitnessRadialRing
                  stepsCount={currentDay.stepsCount}
                  stepsTarget={targets.steps}
                  caloriesKcal={stepsCaloriesKcal}
                  caloriesTarget={caloriesTarget}
                  activeMinutes={activeMinutesToday}
                  activeTarget={activeTarget}
                  isLight={isLight}
                  motionMoving={motionMoving}
                  reduceMotion={settings.reduceMotion}
                />

                <div className="flex-1 w-full flex flex-col gap-3">
                  {/* Ring 1: Steps */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="ios-micro-label oneui-text-secondary flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        />
                        Steps
                      </span>
                      <span className="tabular-nums font-bold oneui-text-primary">
                        {currentDay.stepsCount.toLocaleString()}{' '}
                        <span className="font-medium oneui-text-secondary">
                          / {targets.steps.toLocaleString()}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full oneui-subsurface overflow-hidden">
                      <div
                        className="h-full w-full rounded-full transition-transform duration-300 ease-out"
                        style={{
                          transformOrigin: 'left center',
                          transform: `scaleX(${Math.min(1, currentDay.stepsCount / Math.max(1, targets.steps))})`,
                          background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                        }}
                      />
                    </div>
                  </div>

                  {/* Ring 2: Burned */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="ios-micro-label oneui-text-secondary flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#FF375F]" />
                        Move Burn
                      </span>
                      <span className="tabular-nums font-bold oneui-text-primary">
                        {stepsCaloriesKcal.toLocaleString()} kcal{' '}
                        <span className="font-medium oneui-text-secondary">
                          / {caloriesTarget}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full oneui-subsurface overflow-hidden">
                      <div
                        className="h-full w-full rounded-full transition-transform duration-300 ease-out"
                        style={{
                          transformOrigin: 'left center',
                          transform: `scaleX(${Math.min(1, stepsCaloriesKcal / Math.max(1, caloriesTarget))})`,
                          background: 'linear-gradient(90deg, #FF375F, #FF7A59)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Ring 3: Active */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="ios-micro-label oneui-text-secondary flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#30D158]" />
                        Exercise Time
                      </span>
                      <span className="tabular-nums font-bold oneui-text-primary">
                        {activeMinutesToday} min{' '}
                        <span className="font-medium oneui-text-secondary">/ {activeTarget}m</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full oneui-subsurface overflow-hidden">
                      <div
                        className="h-full w-full rounded-full transition-transform duration-300 ease-out"
                        style={{
                          transformOrigin: 'left center',
                          transform: `scaleX(${Math.min(1, activeMinutesToday / Math.max(1, activeTarget))})`,
                          background: 'linear-gradient(90deg, #30D158, #A3E635)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Hairline-divided Stat Summary Strip (no nested box clutter) */}
              <div className="grid grid-cols-3 divide-x oneui-divider border-t oneui-divider mt-5 pt-3.5 text-center">
                <div className="pr-2 flex flex-col items-center gap-0.5">
                  <span className="text-[11px] font-medium tracking-[0.015em] oneui-text-secondary">Distance</span>
                  <span className="text-[16px] font-bold oneui-text-primary tabular-nums whitespace-nowrap">
                    {formatDistance(stepsDistanceKm, settings.units.distance)}
                  </span>
                </div>

                <div className="px-2 flex flex-col items-center gap-0.5">
                  <span className="text-[11px] font-medium tracking-[0.015em] oneui-text-secondary">Burned</span>
                  <span className="text-[16px] font-bold text-[#FF375F] tabular-nums whitespace-nowrap">
                    {stepsCaloriesKcal.toLocaleString()} kcal
                  </span>
                </div>

                <div className="pl-2 flex flex-col items-center gap-0.5">
                  <span className="text-[11px] font-medium tracking-[0.015em] oneui-text-secondary">Active</span>
                  <span className="text-[16px] font-bold text-[#30D158] tabular-nums whitespace-nowrap">
                    {activeMinutesToday} min
                  </span>
                </div>
              </div>
            </div>

            {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
              <div className="mt-4 pt-3.5 border-t oneui-divider flex items-center justify-between gap-3">
                <p className="text-[12px] oneui-text-secondary">
                  {sensorStatus === 'denied'
                    ? 'Activity recognition permission was denied.'
                    : 'Allow motion access to count steps automatically.'}
                </p>
                <button
                  type="button"
                  onClick={() => void enableMotionSensors()}
                  className="pebble-spring liquid-cta min-h-[38px] px-4 rounded-full text-white text-[12px] font-semibold shrink-0 whitespace-nowrap"
                >
                  Grant Sensor
                </button>
              </div>
            )}
          </section>
        );

      case 'activity':
        return (
          <section
            className="ios-glass-card ios-glass-interactive funky-aura-card h-full flex flex-col justify-between min-h-[186px] gap-3"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#30D158',
            } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="ios-micro-label oneui-text-secondary">Activity</span>
                <DuotoneBadge icon="directions_run" color={greenColor} size="sm" />
              </div>

              <div className="my-2">
                {liveWorkout?.active ? (
                  <>
                    <p
                      className="text-[24px] font-bold tabular-nums leading-tight"
                      style={{ color: greenColor }}
                    >
                      {Math.floor(liveWorkout.elapsedSeconds / 60)}:
                      {String(liveWorkout.elapsedSeconds % 60).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1 truncate">
                      Live {liveWorkout.activityType} ·{' '}
                      {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                    </p>
                  </>
                ) : currentDay.workouts.length > 0 ? (
                  <>
                    <p className="text-[24px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {currentDay.workouts.reduce((s, w) => s + w.durationMin, 0)}{' '}
                      <span className="text-[13px] font-semibold oneui-text-secondary">min</span>
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.workouts.length} session
                      {currentDay.workouts.length > 1 ? 's' : ''} today
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[20px] font-bold oneui-text-primary leading-tight">
                      Ready
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1">
                      GPS walk, run or cycle
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className="pebble-spring w-full min-h-[40px] rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary whitespace-nowrap"
            >
              {liveWorkout?.active ? 'View Live' : 'Start Workout'}
            </button>
          </section>
        );

      case 'water':
        return (
          <section
            className="ios-glass-card ios-glass-interactive funky-aura-card h-full flex flex-col justify-between min-h-[186px] gap-3 overflow-hidden"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#38BDF8',
            } as React.CSSProperties}
          >
            {/* Animated Liquid Water-Fill Level Indicator */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 transition-[height] duration-500 ease-out overflow-hidden rounded-b-[inherit]"
              style={{ height: `${waterVisualHeight}%`, zIndex: 0 }}
            >
              <svg
                viewBox="0 0 240 24"
                preserveAspectRatio="none"
                className="w-[200%] h-4 block water-wave-animate opacity-65"
              >
                <path
                  d="M0,12 C30,2 60,22 90,12 C120,2 150,22 180,12 C210,2 225,18 240,12 L240,24 L0,24 Z"
                  fill={isLight ? 'rgba(14, 165, 233, 0.24)' : 'rgba(56, 189, 248, 0.22)'}
                />
              </svg>
              <div
                className="w-full h-full"
                style={{
                  background: isLight
                    ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.22) 0%, rgba(2, 132, 199, 0.3) 100%)'
                    : 'linear-gradient(180deg, rgba(56, 189, 248, 0.18) 0%, rgba(14, 165, 233, 0.28) 100%)',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setActiveSheet('water')}
              className="relative z-10 text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="ios-micro-label oneui-text-secondary">Hydration</span>
                <DuotoneBadge icon="water_drop" color={waterColor} size="sm" />
              </div>

              <div className="my-2 w-full">
                <div className="flex items-baseline justify-between gap-1">
                  <p className="text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                    {formatWater(currentDay.waterMl, settings.units.water)}
                  </p>
                  <span
                    className="text-[11px] font-bold tabular-nums"
                    style={{ color: waterColor }}
                  >
                    {waterPct}%
                  </span>
                </div>
                <p className="text-[11px] oneui-text-secondary mt-1 tabular-nums">
                  Goal {formatWater(targets.waterMl, settings.units.water)}
                </p>
              </div>
            </button>

            <div className="relative z-10 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => logWater(250)}
                className="pebble-spring min-h-[40px] rounded-full text-[11px] font-bold whitespace-nowrap border tabular-nums flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.2)',
                  borderColor: 'rgba(56, 189, 248, 0.36)',
                  color: waterColor,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
                }}
              >
                +{formatWater(250, settings.units.water)}
              </button>
              <button
                type="button"
                onClick={() => logWater(500)}
                className="pebble-spring min-h-[40px] rounded-full text-[11px] font-bold whitespace-nowrap border tabular-nums flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(56, 189, 248, 0.28)',
                  borderColor: 'rgba(56, 189, 248, 0.44)',
                  color: waterColor,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.26)',
                }}
              >
                +{formatWater(500, settings.units.water)}
              </button>
            </div>
          </section>
        );

      case 'sleep':
        return (
          <section
            className="ios-glass-card ios-glass-interactive funky-aura-card h-full flex flex-col justify-between min-h-[186px] gap-3"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#A78BFA',
            } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => setActiveSheet('sleep')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="ios-micro-label oneui-text-secondary">Sleep</span>
                <DuotoneBadge icon="bedtime" color={sleepColor} size="sm" />
              </div>

              <div className="my-2">
                {currentDay.sleepMins > 0 ? (
                  <>
                    <p className="text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {formatSleepMinutes(currentDay.sleepMins)}
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.sleepSource === 'health_connect'
                        ? 'Health Connect sync'
                        : currentDay.sleepSource === 'screen_usage'
                        ? 'Overnight screen off'
                        : 'Manual entry'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[16px] font-bold oneui-text-primary leading-tight">
                      No sleep data
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1">
                      Overnight screen-off estimate
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('sleep')}
              className="pebble-spring w-full min-h-[40px] rounded-full oneui-subsurface text-[12px] font-semibold whitespace-nowrap"
              style={{ color: sleepColor }}
            >
              {currentDay.sleepMins > 0 ? 'Sleep Details' : 'Log Sleep'}
            </button>
          </section>
        );

      case 'heart_rate':
        return (
          <section
            className="ios-glass-card ios-glass-interactive funky-aura-card h-full flex flex-col justify-between min-h-[186px] gap-3"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#FF375F',
            } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => setActiveSheet('heart_body')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="ios-micro-label oneui-text-secondary">Heart Rate</span>
                <DuotoneBadge icon="favorite" color={heartColor} size="sm" />
              </div>

              <div className="my-2">
                {currentDay.heartRateBpm !== null ? (
                  <>
                    <p className="text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                      {currentDay.heartRateBpm}{' '}
                      <span className="text-[12px] font-normal oneui-text-secondary">bpm</span>
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1 truncate">
                      {currentDay.wearableDeviceName || 'Health Connect'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[16px] font-bold oneui-text-primary leading-snug">
                      No wearable
                    </p>
                    <p className="text-[11px] oneui-text-secondary mt-1 line-clamp-2">
                      {hcStatusMsg || 'Connect watch via Health Connect'}
                    </p>
                  </>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => void handleConnectHr(e)}
              className="pebble-spring w-full min-h-[40px] rounded-full oneui-subsurface text-[12px] font-semibold whitespace-nowrap"
              style={{ color: heartColor }}
            >
              {currentDay.heartRateBpm !== null ? 'Sync Wearable' : 'Connect'}
            </button>
          </section>
        );

      case 'nutrition':
        return (
          <section
            className="ios-glass-card ios-glass-interactive funky-aura-card h-full flex flex-col justify-between min-h-[186px] gap-3"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#FF9F0A',
            } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => setActiveSheet('nutrition')}
              className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] rounded-[14px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="ios-micro-label oneui-text-secondary">Nutrition</span>
                <DuotoneBadge icon="restaurant" color={nutritionColor} size="sm" />
              </div>

              <div className="my-2">
                <p className="text-[22px] font-bold oneui-text-primary tabular-nums leading-tight">
                  {currentDay.calories.toLocaleString()}{' '}
                  <span className="text-[12px] font-normal oneui-text-secondary">kcal</span>
                </p>
                <p className="text-[11px] oneui-text-secondary mt-1 tabular-nums">
                  {currentDay.proteinG}g / {targets.proteinG}g protein
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('nutrition')}
              className="pebble-spring w-full min-h-[40px] rounded-full oneui-subsurface text-[12px] font-semibold whitespace-nowrap"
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
            className="ios-glass-card ios-glass-interactive funky-aura-card w-full h-full flex items-center justify-between gap-3 cursor-pointer text-left"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#30D158',
            } as React.CSSProperties}
          >
            <div className="flex items-center gap-3 min-w-0">
              <DuotoneBadge icon="health_and_safety" color={greenColor} />
              <div className="min-w-0">
                <p className="text-[14px] font-bold oneui-text-primary truncate">
                  Google Health Connect
                </p>
                <p className="text-[11px] oneui-text-secondary truncate mt-0.5">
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
              className="inline-flex items-center gap-0.5 text-[12px] font-semibold shrink-0 whitespace-nowrap"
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
            className="ios-glass-card ios-glass-interactive funky-aura-card w-full h-full flex flex-col justify-between gap-3 cursor-pointer text-left"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#38BDF8',
            } as React.CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <DuotoneBadge icon="hub" color={waterColor} size="sm" />
                <h2 className="text-[14px] font-bold oneui-text-primary truncate">
                  Habit Overlap (30d)
                </h2>
              </div>
              <span className="text-[11px] font-medium oneui-text-secondary shrink-0 whitespace-nowrap tabular-nums">
                {intersections.sampleDays}d logged
              </span>
            </div>

            {intersections.sampleDays === 0 ? (
              <p className="text-[12px] oneui-text-secondary leading-relaxed">
                Log steps, water, and sleep across multiple days to see how your habits reinforce one another.
              </p>
            ) : (
              <div className="grid grid-cols-3 divide-x oneui-divider border-t oneui-divider pt-3 w-full text-center">
                <div className="pr-2 flex flex-col items-center">
                  <span className="ios-micro-label oneui-text-secondary block">All 3</span>
                  <span
                    className="text-[16px] font-bold tabular-nums mt-0.5"
                    style={{ color: greenColor }}
                  >
                    {intersections.allThreeGoalsDays}d
                  </span>
                </div>
                <div className="px-2 flex flex-col items-center">
                  <span className="ios-micro-label oneui-text-secondary block">Rest+Step</span>
                  <span
                    className="text-[16px] font-bold tabular-nums mt-0.5"
                    style={{ color: sleepColor }}
                  >
                    {intersections.sleepAndStepsGoodDays}d
                  </span>
                </div>
                <div className="pl-2 flex flex-col items-center">
                  <span className="ios-micro-label oneui-text-secondary block">Hydrate</span>
                  <span
                    className="text-[16px] font-bold tabular-nums mt-0.5"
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
          <section
            className="ios-glass-card funky-aura-card"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': 'var(--accent-secondary)',
            } as React.CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[15px] font-bold oneui-text-primary">Weekly Steps</h2>
                <p className="text-[11px] oneui-text-secondary">
                  Tap any bar to switch the active day
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('steps')}
                className="pebble-spring min-h-[36px] px-2 text-[12px] font-semibold whitespace-nowrap inline-flex items-center gap-0.5"
                style={{ color: accentColor }}
              >
                <span>View All</span>
                <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {orderedWeekDays.map((day) => {
                const pct = Math.max(6, Math.round((day.stepsCount / weeklyMaxSteps) * 100));
                const isSelected = day.dateKey === currentDay.dateKey;
                const metGoal = day.stepsCount >= targets.steps;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => selectDate(day.dateKey)}
                    className={`pebble-spring flex flex-col items-center gap-1.5 h-full justify-end group rounded-[14px] py-1.5 px-0.5 ${
                      isLight ? 'hover:bg-slate-900/[0.04]' : 'hover:bg-white/[0.05]'
                    }`}
                    aria-label={`${day.dayShort}: ${day.stepsCount} steps`}
                  >
                    <span
                      className={`text-[10px] font-semibold tabular-nums transition-colors ${
                        isSelected ? 'oneui-text-primary' : 'oneui-text-secondary'
                      }`}
                    >
                      {day.stepsCount >= 1000
                        ? `${(day.stepsCount / 1000).toFixed(1)}k`
                        : day.stepsCount > 0
                        ? day.stepsCount
                        : '0'}
                    </span>
                    <div
                      className="w-full max-w-[22px] h-16 rounded-full flex items-end overflow-hidden p-0.5 transition-shadow group-hover:ring-1 group-hover:ring-white/15"
                      style={{
                        backgroundColor: isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.06)',
                      }}
                    >
                      <motion.div
                        initial={settings.reduceMotion ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={
                          settings.reduceMotion
                            ? { duration: 0.01 }
                            : settings.motionEffects.bounce
                            ? { type: 'spring', stiffness: 360, damping: 22 }
                            : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
                        }
                        className="w-full rounded-full"
                        style={{
                          height: `${day.stepsCount > 0 ? Math.max(10, pct) : 6}%`,
                          transformOrigin: 'bottom center',
                          opacity: day.stepsCount > 0 ? 1 : 0.45,
                          boxShadow:
                            isSelected && day.stepsCount > 0
                              ? '0 0 12px -1px color-mix(in srgb, var(--accent-secondary) 70%, transparent)'
                              : metGoal
                              ? '0 0 12px -1px rgba(48, 209, 88, 0.55)'
                              : 'none',
                          background: metGoal
                            ? 'linear-gradient(180deg, #30D158, #22C55E)'
                            : isSelected
                            ? 'linear-gradient(180deg, var(--accent-secondary), var(--accent-primary))'
                            : 'color-mix(in srgb, var(--accent-primary) 42%, transparent)',
                        }}
                      />
                    </div>
                    <span
                      className={`text-[11px] leading-none transition-colors ${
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
    <div className="flex flex-col" style={{ gap: 'var(--bento-gap)' }}>
      {/* Responsive iOS Bento Grid (2-col mobile, 6-track desktop) */}
      <div
        className="grid grid-cols-2 lg:grid-cols-6"
        style={{ gap: 'var(--bento-gap)' }}
      >
        {visibleCards.map((card, idx) => (
          <RevealOnScroll
            key={card.id}
            delayMs={settings.reduceMotion ? 0 : Math.min(idx * 18, 72)}
            className={`${getGridSpanClass(card.id)} h-full`}
          >
            {renderCard(card.id)}
          </RevealOnScroll>
        ))}
      </div>

      {/* Quick Link to Customize Widgets & Glass */}
      <RevealOnScroll delayMs={settings.reduceMotion ? 0 : 90}>
        <button
          type="button"
          onClick={() => setActiveSheet('customize_home')}
          className="pebble-spring w-full min-h-[46px] ios-glass-card ios-glass-interactive flex items-center justify-center gap-2 text-[13px] font-semibold oneui-text-secondary hover:oneui-text-primary"
        >
          <span className="material-symbols-rounded text-[18px]">tune</span>
          <span>Customize Home Widgets &amp; Theme</span>
        </button>
      </RevealOnScroll>
    </div>
  );
});
