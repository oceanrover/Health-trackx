import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { formatDistance, formatPace } from '../utils/healthMath';
import type { WorkoutType } from '../types/health';

const GPS_WORKOUTS: {
  type: Extract<WorkoutType, 'walk' | 'run' | 'cycle'>;
  label: string;
  subtitle: string;
  icon: string;
  color: string;
}[] = [
  {
    type: 'walk',
    label: 'Walk',
    subtitle: 'GPS + step physics',
    icon: 'directions_walk',
    color: '#25C77A',
  },
  {
    type: 'run',
    label: 'Run',
    subtitle: 'Live pace & route',
    icon: 'directions_run',
    color: 'var(--accent-primary)',
  },
  {
    type: 'cycle',
    label: 'Cycle',
    subtitle: 'GPS speed & distance',
    icon: 'directions_bike',
    color: '#32B5F9',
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
    color: '#FF7A45',
    defaultMins: 45,
  },
  {
    type: 'yoga',
    label: 'Yoga',
    defaultTitle: 'Yoga & Mobility',
    icon: 'self_improvement',
    color: '#8B7CFF',
    defaultMins: 25,
  },
];

export function ActivityScreen() {
  const {
    currentDay,
    weekDays,
    settings,
    liveWorkout,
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
  const [showIndoorForm, setShowIndoorForm] = useState(false);

  const recentWorkouts = weekDays.flatMap((d) => d.workouts).slice(0, 12);

  const handleOpenIndoor = (preset: (typeof INDOOR_WORKOUTS)[number]) => {
    setIndoorType(preset.type);
    setIndoorTitle(preset.defaultTitle);
    setIndoorMins(preset.defaultMins);
    setShowIndoorForm(true);
  };

  const handleSaveIndoor = (e: React.FormEvent) => {
    e.preventDefault();
    addManualWorkout({
      type: indoorType,
      title: indoorTitle,
      durationMin: indoorMins,
    });
    setShowIndoorForm(false);
  };

  const elapsedMins = liveWorkout ? Math.floor(liveWorkout.elapsedSeconds / 60) : 0;
  const elapsedSecs = liveWorkout ? liveWorkout.elapsedSeconds % 60 : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-7 flex flex-col gap-3.5">
        {liveWorkout?.active ? (
          <motion.section
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="oneui-card oneui-card-hero p-5 border"
            style={{ borderColor: 'var(--accent-primary)' }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p
                  className="font-label text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: liveWorkout.paused ? '#F59E0B' : '#25C77A' }}
                >
                  {liveWorkout.paused ? 'Paused' : 'Live Session'}
                </p>
                <p className="font-headline text-[20px] font-bold oneui-text-primary capitalize mt-0.5">
                  {liveWorkout.activityType} Workout
                </p>
                <p className="font-label text-[12px] oneui-text-secondary mt-0.5">
                  {liveWorkout.gpsError
                    ? liveWorkout.gpsError
                    : liveWorkout.gpsActive
                    ? 'GPS locked and measuring'
                    : liveWorkout.activityType === 'gym' || liveWorkout.activityType === 'yoga'
                    ? 'Active indoor session timer'
                    : 'Acquiring GPS signal...'}
                </p>
              </div>

              <span className="font-mono text-[30px] font-extrabold oneui-text-primary tabular-nums leading-none">
                {String(elapsedMins).padStart(2, '0')}:{String(elapsedSecs).padStart(2, '0')}
              </span>
            </div>

            {(liveWorkout.activityType === 'walk' ||
              liveWorkout.activityType === 'run' ||
              liveWorkout.activityType === 'cycle') && (
              <div className="grid grid-cols-2 divide-x oneui-divider border-t border-b oneui-divider py-3.5 mb-4">
                <div className="pr-4">
                  <span className="font-label text-[11px] oneui-text-secondary">
                    Live Distance
                  </span>
                  <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums mt-0.5">
                    {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                  </p>
                </div>

                <div className="pl-4">
                  <span className="font-label text-[11px] oneui-text-secondary">
                    Average Pace
                  </span>
                  <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums mt-0.5">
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
                  className="pebble-spring liquid-cta min-h-[48px] rounded-full text-white font-label text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span className="material-symbols-rounded text-[19px]">play_arrow</span>
                  <span>Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseWorkout}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface oneui-text-primary font-label text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span className="material-symbols-rounded text-[19px]">pause</span>
                  <span>Pause</span>
                </button>
              )}

              <button
                type="button"
                onClick={stopWorkout}
                className="pebble-spring min-h-[48px] rounded-full bg-[#EF4444] text-white font-label text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span className="material-symbols-rounded text-[19px]">stop</span>
                <span>Stop &amp; Save</span>
              </button>
            </div>
          </motion.section>
        ) : (
          <section className="oneui-card oneui-card-hero p-5">
            <div className="mb-4">
              <h2 className="font-title text-[16px] font-bold oneui-text-primary">
                Start GPS Workout
              </h2>
              <p className="font-label text-[12px] oneui-text-secondary mt-0.5">
                Measures live distance, pace, and duration via device GPS
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {GPS_WORKOUTS.map((w) => (
                <button
                  key={w.type}
                  type="button"
                  onClick={() => startWorkout(w.type)}
                  className="pebble-spring rounded-[22px] oneui-subsurface p-3.5 flex flex-col items-center text-center gap-1.5 hover:bg-[var(--bg-hover)] min-h-[124px] justify-center"
                >
                  <span
                    className="w-11 h-11 rounded-full flex items-center justify-center text-white border border-white/35 shadow-md"
                    style={{
                      backgroundColor: w.color,
                      boxShadow: '0 6px 14px -4px rgba(0, 0, 0, 0.32), inset 0 1.5px 0 rgba(255,255,255,0.45)',
                    }}
                  >
                    <span className="material-symbols-rounded text-[22px]">{w.icon}</span>
                  </span>
                  <span className="font-title text-[14px] font-bold oneui-text-primary mt-1">
                    {w.label}
                  </span>
                  <span className="font-label text-[10px] oneui-text-secondary leading-tight">
                    {w.subtitle}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t oneui-divider flex items-center justify-between gap-2 flex-wrap">
              <span className="font-label text-[12px] font-medium oneui-text-secondary">
                Indoor &amp; Mindful
              </span>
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
                    className="pebble-spring min-h-[40px] px-3.5 rounded-full oneui-subsurface flex items-center gap-1.5 font-label text-[12px] font-semibold oneui-text-primary whitespace-nowrap"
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
                  className="pebble-spring min-h-[40px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-medium oneui-text-secondary hover:oneui-text-primary whitespace-nowrap"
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
                      className={`pebble-spring min-h-[38px] px-4 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
                        indoorType === p.type
                          ? 'text-white'
                          : 'oneui-subsurface oneui-text-secondary'
                      }`}
                      style={
                        indoorType === p.type
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={indoorTitle}
                  onChange={(e) => setIndoorTitle(e.target.value)}
                  maxLength={40}
                  required
                  className="w-full rounded-[14px] oneui-subsurface px-3.5 py-2.5 font-body text-[14px] oneui-text-primary focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[13px] oneui-text-secondary tabular-nums">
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
                    className="pebble-spring flex-1 min-h-[44px] rounded-full oneui-subsurface font-label text-[13px] font-medium oneui-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pebble-spring liquid-cta flex-1 min-h-[44px] rounded-full text-white font-label text-[13px] font-semibold"
                  >
                    Save Session
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>

      {/* Workout History Column */}
      <section className="lg:col-span-5 oneui-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-title text-[16px] font-bold oneui-text-primary">
              Workout History
            </h2>
            <p className="font-label text-[11px] oneui-text-secondary">
              {currentDay.fullDateLabel} · {currentDay.workouts.length} logged
            </p>
          </div>
        </div>

        {currentDay.workouts.length === 0 ? (
          <div className="py-6 border-t oneui-divider text-center">
            <span className="material-symbols-rounded text-[26px] oneui-text-secondary opacity-70">
              directions_run
            </span>
            <p className="font-title text-[14px] font-semibold oneui-text-primary mt-1.5">
              No sessions on {currentDay.dayShort}
            </p>
            <p className="font-body text-[12px] oneui-text-secondary mt-1 max-w-xs mx-auto">
              Launch a Walk, Run, Cycle, Gym, or Yoga session to capture real duration and pace.
            </p>
          </div>
        ) : (
          <div className="divide-y oneui-divider">
            {currentDay.workouts.map((w) => (
              <div
                key={w.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
                      borderColor: 'color-mix(in srgb, var(--accent-primary) 30%, transparent)',
                    }}
                  >
                    <span
                      className="material-symbols-rounded text-[19px]"
                      style={{ color: 'var(--accent-soft)' }}
                    >
                      {w.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary truncate">
                      {w.title}
                    </p>
                    <p className="font-mono text-[11px] oneui-text-secondary tabular-nums truncate">
                      {w.timeLabel} · {w.durationMin}m
                      {typeof w.distanceKm === 'number'
                        ? ` · ${formatDistance(w.distanceKm, settings.units.distance)}`
                        : ''}
                      {typeof w.paceMinPerKm === 'number'
                        ? ` · ${formatPace(w.paceMinPerKm, settings.units.distance)}`
                        : ''}
                      {typeof w.calories === 'number' ? ` · ${w.calories} kcal` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteWorkout(w.id)}
                  aria-label={`Delete ${w.title}`}
                  className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center oneui-text-secondary hover:text-[#EF4444] shrink-0"
                >
                  <span className="material-symbols-rounded text-[17px]">delete</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {recentWorkouts.length > 0 && currentDay.workouts.length === 0 && (
          <div className="pt-3 border-t oneui-divider">
            <p className="font-label text-[11px] font-medium oneui-text-secondary mb-2">
              Recent this week
            </p>
            <div className="divide-y oneui-divider">
              {recentWorkouts.slice(0, 3).map((w) => (
                <div
                  key={w.id}
                  className="py-2.5 flex items-center justify-between text-[12px]"
                >
                  <span className="font-semibold oneui-text-primary truncate">{w.title}</span>
                  <span className="font-mono oneui-text-secondary tabular-nums shrink-0 ml-2">
                    {w.dateKey} · {w.durationMin}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
