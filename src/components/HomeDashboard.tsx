import React, { useState } from 'react';
import {
  computeDayReadiness,
  formatSleepMinutes,
  useHealth,
} from '../context/HealthContext';
import { HeartRateScannerModal } from './HeartRateScannerModal';

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const MICRO_RING_RADIUS = 19;
const MICRO_RING_CIRCUMFERENCE = 2 * Math.PI * MICRO_RING_RADIUS;

function MicroProgressIcon({
  icon,
  progress,
  strokeColor,
  bgClass,
  textClass,
}: {
  icon: string;
  progress: number;
  strokeColor: string;
  bgClass: string;
  textClass: string;
}) {
  const clamped = Math.min(1, Math.max(0, progress));
  const offset = MICRO_RING_CIRCUMFERENCE * (1 - clamped);

  return (
    <span className={`relative w-11 h-11 rounded-full ${bgClass} flex items-center justify-center shrink-0`}>
      <svg className="absolute inset-0 w-11 h-11 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={MICRO_RING_RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2.5"
        />
        <circle
          cx="22"
          cy="22"
          r={MICRO_RING_RADIUS}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={MICRO_RING_CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
      </svg>
      <span className={`material-symbols-rounded text-[19px] ${textClass}`} aria-hidden="true">
        {icon}
      </span>
    </span>
  );
}

function formatDurationClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function HomeDashboard() {
  const {
    currentDay,
    allDays,
    todayDateKey,
    selectedDateKey,
    setSelectedDateKey,
    targets,
    readinessScore,
    readinessStatus,
    weeklyDeltaPct,
    activeMinutes,
    sensorStatus,
    stepSource,
    isMotionDetected,
    liveSession,
    enableMotionSensors,
    startSensorWorkout,
    stopSensorWorkout,
    logWater,
    logSleep,
  } = useHealth();

  const [hrScannerOpen, setHrScannerOpen] = useState(false);

  const ringProgress = readinessScore !== null ? readinessScore / 100 : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - ringProgress);

  const waterProgress = currentDay.waterMl / Math.max(1, targets.waterMl);
  const stepsProgress = currentDay.stepsCount / Math.max(1, targets.steps);
  const sleepProgress = currentDay.sleepMins / Math.max(1, targets.sleepHrs * 60);
  const workoutProgress = activeMinutes / 60;

  const isToday = selectedDateKey === todayDateKey;

  const stepStatusLabel =
    sensorStatus === 'listening'
      ? isMotionDetected
        ? 'Motion detected'
        : stepSource === 'hardware_step_counter'
        ? 'Hardware pedometer'
        : 'Motion sensor active'
      : sensorStatus === 'needs_permission'
      ? 'Tap to enable sensor'
      : sensorStatus === 'denied'
      ? 'Sensor permission denied'
      : 'No motion hardware';

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
      {/* Left / Top Primary Column */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        {/* Readiness & Real Biometrics Card */}
        <section aria-label="Daily readiness">
          <article className="rounded-[26px] oneui-card p-5 md:p-6">
            <div className="flex items-center justify-between gap-4 md:gap-6">
              <div className="relative w-32 h-32 md:w-36 md:h-36 shrink-0 flex items-center justify-center">
                <svg
                  className="w-32 h-32 md:w-36 md:h-36 -rotate-90"
                  viewBox="0 0 128 128"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="oneUiReadinessGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0381FE" />
                      <stop offset="100%" stopColor="#25C77A" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="64"
                    cy="64"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="11"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="url(#oneUiReadinessGrad)"
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-[32px] md:text-[36px] leading-[38px] font-bold tracking-[-0.5px] text-[#FAFAFC] tabular-nums">
                    {readinessScore !== null ? readinessScore : '--'}
                  </span>
                  <span className="font-label text-[11px] leading-[14px] text-[#3E91FF] font-medium">
                    Readiness
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] leading-[16px] font-semibold text-[#25C77A]">
                    {readinessStatus}
                  </span>
                  {isToday && (
                    <button
                      type="button"
                      onClick={() => setHrScannerOpen(true)}
                      className="pebble-spring inline-flex items-center gap-1 rounded-full bg-[#242429] hover:bg-[#2E2E35] px-3 py-1.5 font-label text-[11px] font-semibold text-[#FF5C77] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF5C77]"
                    >
                      <span
                        className="material-symbols-rounded text-[14px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        favorite
                      </span>
                      <span>Measure HR</span>
                    </button>
                  )}
                </div>

                <p className="font-body text-[14px] leading-[20px] text-[#9898A2] text-pretty">
                  {readinessScore === null
                    ? 'Walk with your phone, measure camera pulse, or log water and sleep to compute readiness.'
                    : readinessScore >= 80
                    ? 'Calculated from your measured steps, hydration, sleep, and sensor pulse today.'
                    : 'Calculated from today’s recorded sensor activity and daily logs.'}
                </p>

                <div className="flex items-center gap-4 pt-1">
                  <div className="flex flex-col">
                    <span className="font-label text-[11px] leading-[14px] text-[#9898A2]">
                      HRV (Sensor)
                    </span>
                    <span className="font-mono text-[13px] leading-[18px] font-semibold text-[#FAFAFC] tabular-nums">
                      {currentDay.hrvMs !== null ? `${currentDay.hrvMs} ms` : '--'}
                    </span>
                  </div>
                  <div className="w-px h-6 bg-white/10" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-label text-[11px] leading-[14px] text-[#9898A2]">
                      Pulse (Sensor)
                    </span>
                    <span className="font-mono text-[13px] leading-[18px] font-semibold text-[#FAFAFC] tabular-nums">
                      {currentDay.restingHr !== null ? `${currentDay.restingHr} bpm` : '--'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* One UI 2x2 Metrics Grid (Sensor-Locked vs Manual Logs) */}
        <section aria-label="Sensors and daily logs">
          <div className="flex items-center justify-between mb-2.5 px-1.5">
            <h2 className="font-headline text-[18px] leading-[24px] font-bold text-[#FAFAFC]">
              Sensors &amp; logs
            </h2>
            <span className="font-label text-[12px] leading-[16px] text-[#9898A2]">
              Hardware-measured metrics locked
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 items-stretch">
            {/* Steps — Hardware Sensor ONLY (Manual editing disabled) */}
            <article className="h-full min-h-[132px] text-left rounded-[26px] bg-[#17171A] border border-white/[0.06] p-4 md:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between w-full gap-2">
                <MicroProgressIcon
                  icon="footprint"
                  progress={stepsProgress}
                  strokeColor="#25C77A"
                  bgClass="bg-[#25C77A]/15"
                  textClass="text-[#25C77A]"
                />
                <span
                  className="inline-flex items-center gap-1 font-label text-[11px] leading-[14px] text-[#9898A2]"
                  title="Measured exclusively by hardware sensors; manual edits disabled"
                >
                  <span className="material-symbols-rounded text-[14px] text-[#25C77A]" aria-hidden="true">
                    lock
                  </span>
                  <span>Sensor</span>
                </span>
              </div>
              <div>
                <p className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Steps
                </p>
                <p className="font-mono text-[12px] leading-[16px] text-[#FAFAFC] tabular-nums mt-0.5">
                  {currentDay.stepsCount.toLocaleString()} / {targets.steps.toLocaleString()}
                </p>
                {sensorStatus === 'needs_permission' ? (
                  <button
                    type="button"
                    onClick={() => enableMotionSensors()}
                    className="pebble-spring mt-1.5 font-label text-[11px] font-semibold text-[#3E91FF] underline-offset-2 hover:underline"
                  >
                    Enable motion sensor
                  </button>
                ) : (
                  <p className="font-label text-[11px] leading-[14px] text-[#9898A2] mt-1 truncate">
                    {stepStatusLabel}
                  </p>
                )}
              </div>
            </article>

            {/* Sensor Movement Session — GPS + Accelerometer (Manual +20m disabled) */}
            <article className="h-full min-h-[132px] text-left rounded-[26px] bg-[#17171A] border border-white/[0.06] p-4 md:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between w-full gap-2">
                <MicroProgressIcon
                  icon="directions_run"
                  progress={workoutProgress}
                  strokeColor="#FF7A45"
                  bgClass="bg-[#FF7A45]/15"
                  textClass="text-[#FF7A45]"
                />
                {isToday ? (
                  <button
                    type="button"
                    onClick={() =>
                      liveSession.active ? stopSensorWorkout() : startSensorWorkout('walk')
                    }
                    className={`pebble-spring rounded-full px-3 py-1 font-label text-[11px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7A45] ${
                      liveSession.active
                        ? 'bg-[#FF7A45] text-white'
                        : 'bg-[#242429] text-[#FF7A45] hover:bg-[#2E2E35]'
                    }`}
                  >
                    {liveSession.active ? 'Stop' : 'Track'}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 font-label text-[11px] text-[#9898A2]">
                    <span className="material-symbols-rounded text-[14px] text-[#FF7A45]" aria-hidden="true">
                      lock
                    </span>
                    <span>Sensor</span>
                  </span>
                )}
              </div>
              <div>
                <p className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Activity
                </p>
                {liveSession.active ? (
                  <>
                    <p className="font-mono text-[12px] leading-[16px] text-[#FF7A45] font-semibold tabular-nums mt-0.5">
                      {formatDurationClock(liveSession.elapsedSeconds)} · {liveSession.distanceKm.toFixed(2)} km
                    </p>
                    <p className="font-label text-[11px] text-[#9898A2] mt-1 truncate">
                      {liveSession.gpsActive
                        ? 'GPS + motion live'
                        : liveSession.gpsError
                        ? 'Motion sensor live'
                        : 'Acquiring GPS…'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-mono text-[12px] leading-[16px] text-[#FAFAFC] tabular-nums mt-0.5">
                      {activeMinutes} min · {currentDay.sensorDistanceKm.toFixed(2)} km
                    </p>
                    <p className="font-label text-[11px] leading-[14px] text-[#9898A2] mt-1">
                      GPS &amp; motion tracked
                    </p>
                  </>
                )}
              </div>
            </article>

            {/* Water (+250 ml manual hydration log) */}
            <button
              type="button"
              onClick={() => logWater(250)}
              className="h-full min-h-[124px] text-left rounded-[26px] oneui-card-interactive p-4 md:p-5 flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32B5F9]"
            >
              <div className="flex items-center justify-between w-full gap-2">
                <MicroProgressIcon
                  icon="water_drop"
                  progress={waterProgress}
                  strokeColor="#32B5F9"
                  bgClass="bg-[#32B5F9]/15"
                  textClass="text-[#32B5F9]"
                />
                <span className="rounded-full bg-[#242429] px-2.5 py-1 font-mono text-[12px] leading-[16px] font-medium text-[#32B5F9] tabular-nums whitespace-nowrap shrink-0">
                  +250 ml
                </span>
              </div>
              <div>
                <p className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Water
                </p>
                <p className="font-mono text-[12px] leading-[16px] text-[#9898A2] tabular-nums mt-0.5">
                  {currentDay.waterMl.toLocaleString()} / {targets.waterMl.toLocaleString()} ml
                </p>
              </div>
            </button>

            {/* Sleep (+30m manual log) */}
            <button
              type="button"
              onClick={() => logSleep(30)}
              className="h-full min-h-[124px] text-left rounded-[26px] oneui-card-interactive p-4 md:p-5 flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B7CFF]"
            >
              <div className="flex items-center justify-between w-full gap-2">
                <MicroProgressIcon
                  icon="bedtime"
                  progress={sleepProgress}
                  strokeColor="#8B7CFF"
                  bgClass="bg-[#8B7CFF]/15"
                  textClass="text-[#8B7CFF]"
                />
                <span className="rounded-full bg-[#242429] px-2.5 py-1 font-mono text-[12px] leading-[16px] font-medium text-[#8B7CFF] tabular-nums whitespace-nowrap shrink-0">
                  +30m
                </span>
              </div>
              <div>
                <p className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Sleep
                </p>
                <p className="font-mono text-[12px] leading-[16px] text-[#9898A2] tabular-nums mt-0.5">
                  {formatSleepMinutes(currentDay.sleepMins)} / {targets.sleepHrs}h
                </p>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Right / Bottom Secondary Column: Weekly Trend Card */}
      <section aria-label="Weekly trend" className="lg:col-span-5">
        <article className="rounded-[26px] oneui-card p-5 md:p-6">
          <header className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-title text-[18px] leading-[24px] font-semibold text-[#FAFAFC]">
                Weekly trend
              </h2>
              <p className="font-body text-[12px] leading-[16px] text-[#9898A2]">
                Calculated from recorded sensor days
              </p>
            </div>
            <span className="font-mono text-[12px] leading-[16px] font-semibold text-[#25C77A] tabular-nums whitespace-nowrap shrink-0">
              {weeklyDeltaPct !== null
                ? `${weeklyDeltaPct >= 0 ? '+' : ''}${weeklyDeltaPct}%`
                : 'No trend yet'}
            </span>
          </header>

          <div className="grid grid-cols-7 gap-2 items-end h-28 md:h-36 pt-2">
            {allDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              const isTodayBar = day.dateKey === todayDateKey;
              const score = computeDayReadiness(day, targets);
              const barHeight = score !== null ? Math.min(98, Math.max(18, score)) : 12;

              let barClass = 'bg-[#222227]';
              if (score !== null && isSelected) {
                barClass = 'bg-[#0381FE] shadow-[0_0_14px_rgba(3,129,254,0.4)]';
              } else if (score !== null) {
                barClass = 'bg-[#3E91FF]/55';
              } else if (isSelected) {
                barClass = 'bg-[#0381FE]/35';
              }

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  aria-label={`${day.fullDateLabel}: ${score !== null ? `${score} readiness` : 'No data'}`}
                  className="pebble-spring flex flex-col items-center gap-1.5 h-full justify-end group focus-visible:outline-2 focus-visible:outline-[#0381FE] rounded-lg"
                >
                  <div
                    style={{ height: `${barHeight}%` }}
                    className={`w-full max-w-[18px] rounded-full transition-all duration-300 ${barClass} group-hover:brightness-110`}
                  />
                  <span
                    className={`font-label text-[11px] leading-[14px] ${
                      isSelected || isTodayBar ? 'text-[#3E91FF] font-semibold' : 'text-[#9898A2]'
                    }`}
                  >
                    {day.dayLetter}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-[12px] text-[#9898A2]">
            <span>
              {currentDay.fullDateLabel}
              {isToday ? ' · Today' : ''}
            </span>
            <span className="font-mono font-semibold text-[#3E91FF] tabular-nums">
              {readinessScore !== null ? `${readinessScore} / 100` : '-- / 100'}
            </span>
          </div>
        </article>
      </section>

      <HeartRateScannerModal open={hrScannerOpen} onClose={() => setHrScannerOpen(false)} />
    </div>
  );
}
