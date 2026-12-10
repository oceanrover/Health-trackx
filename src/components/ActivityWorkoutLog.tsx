import React, { useState } from 'react';
import { useHealth } from '../context/HealthContext';
import type { AccentTone } from '../types/health';

interface ActivityWorkoutLogProps {
  onOpenWorkoutModal: () => void;
}

const TONE_BADGE_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-[#0381FE]/15 text-[#3E91FF]',
  secondary: 'bg-[#8B7CFF]/15 text-[#8B7CFF]',
  tertiary: 'bg-[#FF7A45]/15 text-[#FF7A45]',
  success: 'bg-[#25C77A]/15 text-[#25C77A]',
};

const TONE_TEXT_CLASSES: Record<AccentTone, string> = {
  primary: 'text-[#3E91FF]',
  secondary: 'text-[#8B7CFF]',
  tertiary: 'text-[#FF7A45]',
  success: 'text-[#25C77A]',
};

export function ActivityWorkoutLog({ onOpenWorkoutModal }: ActivityWorkoutLogProps) {
  const {
    currentDay,
    todayDateKey,
    selectedDateKey,
    weekWorkouts,
    targets,
    hydrationStreakDays,
    sleepStreakDays,
    activeStreakDays,
    liveSession,
    stopSensorWorkout,
    removeWorkout,
  } = useHealth();

  const [scope, setScope] = useState<'week' | 'day'>('week');

  const isTodaySelected = selectedDateKey === todayDateKey;
  const effectiveScope = isTodaySelected ? scope : 'day';
  const displayedWorkouts = effectiveScope === 'week' ? weekWorkouts : currentDay.workouts;

  const habitStreaks = [
    {
      id: 'h-hydration',
      label: `Hydration ${(targets.waterMl / 1000).toFixed(1)}L goal`,
      days: hydrationStreakDays,
      icon: 'water_drop',
      tone: 'primary' as AccentTone,
    },
    {
      id: 'h-sleep',
      label: `Sleep ${targets.sleepHrs.toFixed(1)}h goal`,
      days: sleepStreakDays,
      icon: 'bedtime',
      tone: 'secondary' as AccentTone,
    },
    {
      id: 'h-active',
      label: 'Daily movement goal',
      days: activeStreakDays,
      icon: 'footprint',
      tone: 'success' as AccentTone,
    },
  ];

  const activeStreaksCount = habitStreaks.filter((h) => h.days > 0).length;

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
      {/* Live Sensor Banner when recording */}
      {liveSession.active && (
        <section aria-label="Live sensor session" className="lg:col-span-12">
          <div className="rounded-[26px] bg-[#17171A] border border-[#FF7A45]/40 p-4 md:p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-label text-[12px] font-semibold text-[#FF7A45]">
                Live {liveSession.activityType} sensor recording
              </p>
              <p className="font-mono text-[14px] text-[#FAFAFC] tabular-nums mt-0.5">
                {Math.floor(liveSession.elapsedSeconds / 60)}m {liveSession.elapsedSeconds % 60}s ·{' '}
                {liveSession.distanceKm.toFixed(2)} km · {liveSession.stepsDelta.toLocaleString()} steps
              </p>
            </div>
            <button
              type="button"
              onClick={stopSensorWorkout}
              className="pebble-spring shrink-0 rounded-full bg-[#FF7A45] text-white px-4 py-2 font-label text-[12px] font-semibold"
            >
              Stop &amp; Save
            </button>
          </div>
        </section>
      )}

      {/* One UI Grouped Habit Streaks Card */}
      <section aria-label="Habit streaks" className="lg:col-span-5">
        <div className="flex items-center justify-between mb-2.5 px-2">
          <h2 className="font-headline text-[18px] leading-[24px] font-bold text-[#FAFAFC]">
            Goal streaks
          </h2>
          <span className="font-mono text-[12px] leading-[16px] font-semibold text-[#25C77A] tabular-nums">
            {activeStreaksCount} active
          </span>
        </div>

        <ul className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
          {habitStreaks.map((habit) => (
            <li
              key={habit.id}
              className="flex items-center justify-between px-4 py-3.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${TONE_BADGE_CLASSES[habit.tone]}`}
                >
                  <span
                    className="material-symbols-rounded text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    {habit.icon}
                  </span>
                </span>
                <span className="font-body text-[14px] leading-[20px] text-[#FAFAFC] truncate">
                  {habit.label}
                </span>
              </div>
              <span
                className={`font-mono text-[12px] leading-[16px] font-semibold tabular-nums shrink-0 ml-3 ${
                  habit.days > 0 ? TONE_TEXT_CLASSES[habit.tone] : 'text-[#9898A2]'
                }`}
              >
                {habit.days} {habit.days === 1 ? 'day' : 'days'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* One UI Grouped Recorded Sessions Card */}
      <section aria-label="Recorded workouts" className="lg:col-span-7">
        <div className="flex items-center justify-between mb-2.5 px-2 gap-3">
          <h2 className="font-headline text-[18px] leading-[24px] font-bold text-[#FAFAFC]">
            Recorded sessions
          </h2>

          <div className="flex items-center gap-2 shrink-0">
            {isTodaySelected && (
              <div className="flex items-center gap-1 p-1 rounded-full bg-[#17171A] border border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setScope('week')}
                  className={`pebble-spring px-3 py-1 rounded-full font-label text-[11px] whitespace-nowrap transition-colors ${
                    scope === 'week'
                      ? 'bg-[#0381FE] text-white font-semibold'
                      : 'text-[#9898A2] hover:text-[#FAFAFC]'
                  }`}
                >
                  This week
                </button>
                <button
                  type="button"
                  onClick={() => setScope('day')}
                  className={`pebble-spring px-3 py-1 rounded-full font-label text-[11px] whitespace-nowrap transition-colors ${
                    scope === 'day'
                      ? 'bg-[#0381FE] text-white font-semibold'
                      : 'text-[#9898A2] hover:text-[#FAFAFC]'
                  }`}
                >
                  Today
                </button>
              </div>
            )}
            <span className="font-mono text-[12px] leading-[16px] font-medium text-[#9898A2] tabular-nums whitespace-nowrap">
              {displayedWorkouts.length} {effectiveScope === 'week' ? 'this week' : `on ${currentDay.dayShort}`}
            </span>
          </div>
        </div>

        {displayedWorkouts.length === 0 ? (
          <article className="rounded-[26px] bg-[#17171A] border border-white/[0.06] p-6 text-center flex flex-col items-center gap-3">
            <span className="w-12 h-12 rounded-full bg-[#0381FE]/15 flex items-center justify-center text-[#3E91FF]">
              <span className="material-symbols-rounded text-[24px]" aria-hidden="true">
                sensors
              </span>
            </span>
            <div>
              <h3 className="font-title text-[16px] font-semibold text-[#FAFAFC]">
                No sessions recorded {effectiveScope === 'week' ? 'this week' : `for ${currentDay.dayShort}`}
              </h3>
              <p className="font-body text-[13px] text-[#9898A2] mt-1">
                Start a live GPS + motion session or record an indoor non-sensor session.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWorkoutModal}
              className="pebble-spring mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#0381FE] text-white px-5 py-2.5 font-label text-[13px] font-semibold hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-[#3E91FF]"
            >
              <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Track or log session</span>
            </button>
          </article>
        ) : (
          <ul className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
            {displayedWorkouts.map((workout) => (
              <li
                key={workout.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${TONE_BADGE_CLASSES[workout.tone]}`}
                  >
                    <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                      {workout.icon}
                    </span>
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-[15px] leading-[21px] font-semibold text-[#FAFAFC] truncate">
                      {workout.title}
                    </span>
                    <span className="font-body text-[12px] leading-[16px] text-[#9898A2] tabular-nums truncate">
                      {workout.timeLabel}
                      {workout.distanceKm ? ` · ${workout.distanceKm} km` : ''}
                      {workout.stepsCount ? ` · ${workout.stepsCount.toLocaleString()} steps` : ''} ·{' '}
                      {workout.durationMin} min
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-label text-[11px] text-[#9898A2] whitespace-nowrap">
                    {workout.source === 'sensor' ? 'Sensor' : 'Manual'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeWorkout(workout.id, workout.dateKey)}
                    aria-label={`Remove ${workout.title}`}
                    className="pebble-spring w-8 h-8 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#9898A2] hover:text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
                  >
                    <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Mobile Floating + One UI Blue Action Button */}
      <div className="md:hidden fixed bottom-24 right-5 z-40">
        <button
          type="button"
          onClick={onOpenWorkoutModal}
          aria-label="Track or log session"
          className="pebble-spring inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0381FE] text-white shadow-[0_10px_28px_rgba(3,129,254,0.45)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
        >
          <span className="material-symbols-rounded text-[28px]" aria-hidden="true">
            add
          </span>
        </button>
      </div>
    </div>
  );
}
