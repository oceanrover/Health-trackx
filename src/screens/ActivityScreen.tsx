import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ActivityRouteMap } from '../components/ActivityRouteMap';
import { useHealth } from '../hooks/useHealth';
import { triggerBackHaptic, triggerSectionHaptic } from '../services/sensors/sensorBridge';
import { BACK_PRIORITY, appBackStack } from '../utils/backNavigation';
import { shouldShowActivityRouteMap } from '../utils/activityMap';
import { formatDistance, formatPace } from '../utils/healthMath';
import { isWhitespaceOnly, sanitizeBoundedText } from '../utils/inputSecurity';
import type { WorkoutType } from '../types/health';

const GPS_WORKOUTS: {
  type: Extract<WorkoutType, 'walk' | 'run' | 'cycle'>;
  label: string;
  subtitle: string;
  icon: string;
  color: string;
  colorEnd: string;
}[] = [
  {
    type: 'walk',
    label: 'Walk',
    subtitle: 'Live GPS Map',
    icon: 'directions_walk',
    color: '#30D158',
    colorEnd: '#34D399',
  },
  {
    type: 'run',
    label: 'Run',
    subtitle: 'Live GPS Map',
    icon: 'directions_run',
    color: '#FF375F',
    colorEnd: '#FF7A59',
  },
  {
    type: 'cycle',
    label: 'Cycle',
    subtitle: 'Speed & km',
    icon: 'directions_bike',
    color: '#0A84FF',
    colorEnd: '#38BDF8',
  },
];

const INDOOR_WORKOUTS: {
  type: Extract<WorkoutType, 'gym' | 'yoga'>;
  label: string;
  defaultTitle: string;
  icon: string;
  color: string;
  defaultMins: number;
}[] = [
  {
    type: 'gym',
    label: 'Gym',
    defaultTitle: 'Strength & Gym',
    icon: 'fitness_center',
    color: '#FF9F0A',
    defaultMins: 45,
  },
  {
    type: 'yoga',
    label: 'Yoga',
    defaultTitle: 'Yoga & Mobility',
    icon: 'self_improvement',
    color: '#A78BFA',
    defaultMins: 25,
  },
];

export const ActivityScreen = React.memo(function ActivityScreen() {
  const {
    currentDay,
    weekDays,
    settings,
    effectiveTheme,
    liveWorkout,
    permissionMatrix,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    stopWorkout,
    addManualWorkout,
    deleteWorkout,
  } = useHealth();

  const [indoorType, setIndoorType] = useState<'gym' | 'yoga'>('gym');
  const [indoorTitle, setIndoorTitle] = useState('Strength & Gym');
  const [indoorMins, setIndoorMins] = useState(45);
  const [indoorFormError, setIndoorFormError] = useState<string | null>(null);
  const [showIndoorForm, setShowIndoorForm] = useState(false);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);

  useEffect(() => {
    if (!showIndoorForm) return undefined;
    return appBackStack.register(BACK_PRIORITY.ACTIVITY_INLINE_FORM, () => {
      void triggerBackHaptic();
      setShowIndoorForm(false);
      return true;
    });
  }, [showIndoorForm]);

  const isLight = effectiveTheme === 'light';
  const recentWorkouts = weekDays.flatMap((d) => d.workouts).slice(0, 12);

  const handleOpenIndoor = (preset: (typeof INDOOR_WORKOUTS)[number]) => {
    void triggerSectionHaptic();
    setIndoorType(preset.type);
    setIndoorTitle(preset.defaultTitle);
    setIndoorMins(preset.defaultMins);
    setIndoorFormError(null);
    setShowIndoorForm(true);
  };

  const handleSaveIndoor = (e: React.FormEvent) => {
    e.preventDefault();
    if (isWhitespaceOnly(indoorTitle)) {
      setIndoorFormError('Enter a workout title to save this session.');
      return;
    }
    setIndoorFormError(null);
    addManualWorkout({
      type: indoorType,
      title: sanitizeBoundedText(indoorTitle, 40),
      durationMin: indoorMins,
    });
    setShowIndoorForm(false);
  };

  const elapsedMins = liveWorkout ? Math.floor(liveWorkout.elapsedSeconds / 60) : 0;
  const elapsedSecs = liveWorkout ? liveWorkout.elapsedSeconds % 60 : 0;
  const gpsReady = permissionMatrix.location !== 'denied';

  const expandedWorkout = useMemo(
    () => currentDay.workouts.find((w) => w.id === expandedWorkoutId) ?? null,
    [currentDay.workouts, expandedWorkoutId]
  );
  const showRouteMap = shouldShowActivityRouteMap(liveWorkout, expandedWorkout);

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-12 gap-4 ${
        showRouteMap ? 'items-start' : 'lg:items-stretch items-start'
      }`}
    >
      <div className="lg:col-span-7 flex flex-col" style={{ gap: 'var(--bento-gap)' }}>
        {liveWorkout?.active ? (
          <motion.section
            initial={settings.reduceMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="ios-glass-card ios-glass-hero border"
            style={{
              padding: 'var(--card-padding)',
              borderColor: 'var(--accent-primary)',
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      liveWorkout.paused ? 'bg-[#FF9F0A]' : 'bg-[#30D158] animate-pulse'
                    }`}
                  />
                  <span
                    className="ios-micro-label"
                    style={{ color: liveWorkout.paused ? '#FF9F0A' : '#30D158' }}
                  >
                    {liveWorkout.paused ? 'Paused' : 'Live Session'}
                  </span>
                </div>
                <p className="ios-display-title text-[22px] font-bold oneui-text-primary capitalize mt-1">
                  {liveWorkout.activityType} Workout
                </p>
                <p className="text-[12px] oneui-text-secondary mt-0.5">
                  {liveWorkout.gpsError
                    ? liveWorkout.gpsError
                    : liveWorkout.gpsActive
                    ? 'GPS locked and measuring'
                    : liveWorkout.activityType === 'gym' || liveWorkout.activityType === 'yoga'
                    ? 'Active indoor session timer'
                    : 'Acquiring GPS signal...'}
                </p>
              </div>

              <span className="ios-display-title text-[32px] font-extrabold oneui-text-primary tabular-nums leading-none">
                {String(elapsedMins).padStart(2, '0')}:{String(elapsedSecs).padStart(2, '0')}
              </span>
            </div>

            {(liveWorkout.activityType === 'walk' ||
              liveWorkout.activityType === 'run' ||
              liveWorkout.activityType === 'cycle') && (
              <div className="grid grid-cols-2 divide-x oneui-divider border-t border-b oneui-divider py-3.5 mb-4">
                <div className="pr-4">
                  <span className="ios-micro-label oneui-text-secondary">Live Distance</span>
                  <p className="text-[22px] font-bold oneui-text-primary tabular-nums mt-0.5">
                    {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                  </p>
                </div>

                <div className="pl-4">
                  <span className="ios-micro-label oneui-text-secondary">Average Pace</span>
                  <p className="text-[22px] font-bold oneui-text-primary tabular-nums mt-0.5">
                    {formatPace(liveWorkout.paceMinPerKm, settings.units.distance)}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {liveWorkout.paused ? (
                <button
                  type="button"
                  onClick={resumeWorkout}
                  className="pebble-spring liquid-cta min-h-[48px] rounded-full text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span className="material-symbols-rounded text-[19px]">play_arrow</span>
                  <span>Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseWorkout}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface oneui-text-primary text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span className="material-symbols-rounded text-[19px]">pause</span>
                  <span>Pause</span>
                </button>
              )}

              <button
                type="button"
                onClick={stopWorkout}
                className="pebble-spring min-h-[48px] rounded-full bg-[#FF375F] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span className="material-symbols-rounded text-[19px]">stop</span>
                <span>Stop &amp; Save</span>
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.section
            initial={settings.reduceMotion ? false : { opacity: 0, y: 14, scale: 0.975 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ type: 'spring', stiffness: 340, damping: 30, mass: 0.74 }}
            className="ios-glass-card ios-glass-hero funky-aura-card"
            style={{
              padding: 'var(--card-padding)',
              '--card-aura-color': '#30D158',
            } as React.CSSProperties}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[17px] font-bold oneui-text-primary">
                  Start GPS Workout
                </h2>
                <p className="text-[12px] oneui-text-secondary mt-0.5">
                  Measures distance, pace, and duration via device GPS
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0 whitespace-nowrap pt-0.5"
                style={{ color: gpsReady ? '#30D158' : '#FF9F0A' }}
              >
                <span className="material-symbols-rounded text-[15px]" aria-hidden="true">
                  {gpsReady ? 'gps_fixed' : 'gps_not_fixed'}
                </span>
                <span>{gpsReady ? 'GPS Ready' : 'GPS Prompt'}</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {GPS_WORKOUTS.map((w) => (
                <button
                  key={w.type}
                  type="button"
                  onClick={() => startWorkout(w.type)}
                  className={`pebble-spring h-full rounded-[22px] oneui-subsurface p-3.5 flex flex-col items-center text-center gap-2.5 min-h-[126px] justify-center group border transition-colors ${
                    isLight ? 'hover:bg-white/80' : 'hover:bg-white/[0.06]'
                  }`}
                  style={{
                    borderColor: isLight
                      ? 'rgba(15, 23, 42, 0.08)'
                      : 'rgba(255, 255, 255, 0.06)',
                    backgroundImage: isLight
                      ? undefined
                      : `linear-gradient(180deg, rgba(255,255,255,0.015) 0%, color-mix(in srgb, ${w.color} 6%, transparent) 100%)`,
                  }}
                >
                  <span
                    className="w-11 h-11 rounded-full flex items-center justify-center border"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${w.color} 14%, transparent)`,
                      borderColor: `color-mix(in srgb, ${w.color} 26%, transparent)`,
                      color: w.color,
                    }}
                  >
                    <span
                      className="material-symbols-rounded text-[22px]"
                      style={{
                        fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 24",
                      }}
                    >
                      {w.icon}
                    </span>
                  </span>
                  <div className="flex flex-col items-center">
                    <span className="text-[14px] font-semibold oneui-text-primary block leading-tight">
                      {w.label}
                    </span>
                    <span className="text-[11px] oneui-text-secondary leading-tight block mt-1">
                      {w.subtitle}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t oneui-divider flex items-center justify-between gap-2 flex-wrap">
              <span className="ios-micro-label oneui-text-secondary">Indoor &amp; Mindful</span>
              <div className="flex items-center gap-2 flex-wrap">
                {INDOOR_WORKOUTS.map((preset) => (
                  <button
                    key={preset.type}
                    type="button"
                    onClick={() => startWorkout(preset.type)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      handleOpenIndoor(preset);
                    }}
                    className={`pebble-spring min-h-[40px] px-4 rounded-full oneui-subsurface flex items-center justify-center gap-1.5 text-[12px] font-semibold oneui-text-primary whitespace-nowrap ${
                      isLight ? 'hover:bg-white/80' : 'hover:bg-white/[0.1]'
                    }`}
                  >
                    <span
                      className="material-symbols-rounded text-[16px]"
                      style={{ color: preset.color }}
                    >
                      {preset.icon}
                    </span>
                    <span>{preset.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleOpenIndoor(INDOOR_WORKOUTS[0])}
                  className={`pebble-spring min-h-[40px] px-4 rounded-full oneui-subsurface flex items-center justify-center text-[12px] font-semibold oneui-text-secondary hover:oneui-text-primary whitespace-nowrap ${
                    isLight ? 'hover:bg-white/80' : 'hover:bg-white/[0.1]'
                  }`}
                >
                  + Manual
                </button>
              </div>
            </div>

            {showIndoorForm && (
              <form
                onSubmit={handleSaveIndoor}
                className="mt-4 pt-4 border-t oneui-divider flex flex-col gap-3"
              >
                <div className="flex gap-2">
                  {INDOOR_WORKOUTS.map((p) => (
                    <button
                      key={p.type}
                      type="button"
                      onClick={() => {
                        setIndoorType(p.type);
                        setIndoorTitle(p.defaultTitle);
                        setIndoorMins(p.defaultMins);
                      }}
                      className={`pebble-spring min-h-[38px] px-4 rounded-full text-[12px] font-semibold whitespace-nowrap ${
                        indoorType === p.type
                          ? 'text-white liquid-cta'
                          : 'oneui-subsurface oneui-text-secondary'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={indoorTitle}
                  onChange={(e) => {
                    setIndoorTitle(e.target.value);
                    setIndoorFormError(null);
                  }}
                  maxLength={40}
                  required
                  className="w-full rounded-[14px] oneui-subsurface px-3.5 py-2.5 text-[14px] oneui-text-primary focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
                {indoorFormError && (
                  <p className="text-[12px] text-[#EF4444]">{indoorFormError}</p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] oneui-text-secondary tabular-nums">
                    Duration: <strong className="oneui-text-primary">{indoorMins} min</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIndoorMins((m) => Math.max(5, m - 5))}
                      aria-label="Decrease duration"
                      className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center"
                    >
                      <span className="material-symbols-rounded text-[18px]">remove</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIndoorMins((m) => Math.min(240, m + 5))}
                      aria-label="Increase duration"
                      className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center"
                    >
                      <span className="material-symbols-rounded text-[18px]">add</span>
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowIndoorForm(false)}
                    className="pebble-spring flex-1 min-h-[44px] rounded-full oneui-subsurface text-[13px] font-medium oneui-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pebble-spring liquid-cta flex-1 min-h-[44px] rounded-full text-white text-[13px] font-semibold"
                  >
                    Save Session
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        )}

        <AnimatePresence initial={false}>
          {showRouteMap && (
            <motion.div
              key="activity-route-map-panel"
              initial={settings.reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={settings.reduceMotion ? undefined : { opacity: 0, y: 6 }}
              transition={{ duration: settings.reduceMotion ? 0.01 : 0.2 }}
            >
              <ActivityRouteMap
                effectiveTheme={effectiveTheme}
                liveWorkout={liveWorkout}
                selectedWorkout={expandedWorkout}
                distanceUnit={settings.units.distance}
                reduceMotion={settings.reduceMotion}
                gpsReady={gpsReady}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Workout History Column */}
      <motion.section
        initial={settings.reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 'some' }}
        transition={
          settings.reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 320, damping: 30, mass: 0.76, delay: 0.08 }
        }
        className="lg:col-span-5 ios-glass-card flex flex-col"
        style={{ padding: 'var(--card-padding)' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-[17px] font-bold oneui-text-primary">Workout History</h2>
            <p className="text-[11px] oneui-text-secondary tabular-nums">
              {currentDay.fullDateLabel} · {currentDay.workouts.length}{' '}
              {currentDay.workouts.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
          {currentDay.workouts.length > 0 && (
            <span className="ios-micro-label oneui-text-secondary">Tap row to inspect</span>
          )}
        </div>

        {currentDay.workouts.length === 0 ? (
          <div className="py-7 border-t oneui-divider text-center flex flex-col items-center justify-center flex-1">
            {/* Custom Clean Apple Fitness-style Empty State SVG */}
            <svg
              viewBox="0 0 88 88"
              className="w-20 h-20 mb-2"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="44"
                cy="44"
                r="34"
                stroke={isLight ? 'rgba(10,132,255,0.18)' : 'rgba(255,255,255,0.1)'}
                strokeWidth="7"
              />
              <path
                d="M44 10 A34 34 0 0 1 74 28"
                stroke="var(--accent-primary)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <circle
                cx="44"
                cy="44"
                r="23"
                stroke={isLight ? 'rgba(48,209,88,0.18)' : 'rgba(48,209,88,0.16)'}
                strokeWidth="6"
              />
              <path
                d="M44 21 A23 23 0 0 1 65 53"
                stroke="#30D158"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <circle
                cx="44"
                cy="44"
                r="7"
                fill="var(--accent-primary)"
                opacity="0.85"
              />
            </svg>
            <p className="text-[14px] font-semibold oneui-text-primary">
              No sessions on {currentDay.dayShort}
            </p>
            <p className="text-[12px] oneui-text-secondary mt-1 max-w-xs mx-auto leading-relaxed">
              Launch a Walk, Run, Cycle, Gym, or Yoga session to capture distance, pace, and calories.
            </p>
          </div>
        ) : (
          <div className="divide-y oneui-divider">
            {currentDay.workouts.map((w) => {
              const isExpanded = expandedWorkoutId === w.id;
              return (
                <div key={w.id} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (isExpanded) {
                        void triggerBackHaptic();
                        setExpandedWorkoutId(null);
                      } else {
                        void triggerSectionHaptic();
                        setExpandedWorkoutId(w.id);
                      }
                    }}
                    aria-expanded={isExpanded}
                    className={`pebble-spring w-full flex items-center justify-between gap-3 text-left min-h-[50px] px-2 -mx-2 rounded-[14px] focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] ${
                      isLight ? 'hover:bg-slate-900/[0.04]' : 'hover:bg-white/[0.045]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="icon-badge-surface w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 border"
                        style={{
                          background:
                            'linear-gradient(155deg, color-mix(in srgb, var(--accent-primary) 22%, rgba(255,255,255,0.08)) 0%, color-mix(in srgb, var(--accent-primary) 10%, transparent) 100%)',
                          borderColor: 'color-mix(in srgb, var(--accent-primary) 28%, transparent)',
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
                        }}
                      >
                        <span
                          className="material-symbols-rounded text-[19px]"
                          style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
                        >
                          {w.icon}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold oneui-text-primary truncate">
                          {w.title}
                        </p>
                        <p className="text-[11px] oneui-text-secondary tabular-nums truncate mt-0.5">
                          {w.timeLabel} · {w.durationMin}m
                          {typeof w.distanceKm === 'number'
                            ? ` · ${formatDistance(w.distanceKm, settings.units.distance)}`
                            : ''}
                          {typeof w.calories === 'number' ? ` · ${w.calories} kcal` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`material-symbols-rounded text-[20px] oneui-text-secondary shrink-0 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    >
                      expand_more
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={settings.reduceMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={settings.reduceMotion ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2.5 oneui-subsurface p-3 flex flex-col gap-2.5">
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <span className="ios-micro-label oneui-text-secondary block">
                                Duration
                              </span>
                              <span className="text-[13px] font-bold oneui-text-primary tabular-nums">
                                {w.durationMin} min
                              </span>
                            </div>
                            <div>
                              <span className="ios-micro-label oneui-text-secondary block">
                                Pace / Rate
                              </span>
                              <span className="text-[13px] font-bold oneui-text-primary tabular-nums">
                                {typeof w.paceMinPerKm === 'number'
                                  ? formatPace(w.paceMinPerKm, settings.units.distance)
                                  : w.calories
                                  ? `${Math.round((w.calories / Math.max(1, w.durationMin)) * 10) / 10} kcal/m`
                                  : '--'}
                              </span>
                            </div>
                            <div>
                              <span className="ios-micro-label oneui-text-secondary block">
                                Source
                              </span>
                              <span className="text-[13px] font-semibold oneui-text-primary">
                                {w.source === 'gps_sensor' ? 'Live GPS' : 'Manual'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t oneui-divider">
                            <span className="text-[11px] oneui-text-secondary tabular-nums">
                              {w.calories ? `${w.calories} kcal burned` : 'Session saved'}
                              {w.routePoints && w.routePoints.length > 0
                                ? ` · ${w.routePoints.length} GPS pts`
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteWorkout(w.id)}
                              aria-label={`Delete ${w.title}`}
                              className="pebble-spring min-h-[34px] px-3 rounded-full bg-[#FF375F]/15 text-[#FF375F] text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <span className="material-symbols-rounded text-[15px]">delete</span>
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}

        {recentWorkouts.length > 0 && currentDay.workouts.length === 0 && (
          <div className="pt-3 border-t oneui-divider">
            <p className="ios-micro-label oneui-text-secondary mb-2">Recent this week</p>
            <div className="divide-y oneui-divider">
              {recentWorkouts.slice(0, 3).map((w) => (
                <div
                  key={w.id}
                  className="py-2.5 flex items-center justify-between text-[12px]"
                >
                  <span className="font-semibold oneui-text-primary truncate">{w.title}</span>
                  <span className="oneui-text-secondary tabular-nums shrink-0 ml-2">
                    {w.dateKey} · {w.durationMin}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.section>
    </div>
  );
});
