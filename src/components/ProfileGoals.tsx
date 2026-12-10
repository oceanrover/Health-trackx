import React, { useEffect, useState } from 'react';
import { useHealth } from '../context/HealthContext';

export function ProfileGoals() {
  const {
    profile,
    targets,
    saveTargets,
    resetTodayLogs,
    reopenSetup,
    sensorCapabilities,
    sensorStatus,
    stepSource,
    enableMotionSensors,
  } = useHealth();

  const [steps, setSteps] = useState(targets.steps);
  const [waterMl, setWaterMl] = useState(targets.waterMl);
  const [sleepHrs, setSleepHrs] = useState(targets.sleepHrs);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setSteps(targets.steps);
    setWaterMl(targets.waterMl);
    setSleepHrs(targets.sleepHrs);
  }, [targets.steps, targets.waterMl, targets.sleepHrs]);

  const handleSave = () => {
    saveTargets({
      ...targets,
      steps,
      waterMl,
      sleepHrs,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const motionLabel =
    sensorStatus === 'listening'
      ? stepSource === 'hardware_step_counter'
        ? 'Hardware step counter active'
        : 'Accelerometer motion active'
      : sensorStatus === 'needs_permission'
      ? 'Permission required'
      : sensorStatus === 'denied'
      ? 'Permission denied'
      : 'Not detected on device';

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
      {/* Left Column: Profile & Hardware Sensor Diagnostics */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        <section aria-label="User profile">
          <article className="rounded-[26px] oneui-card p-5 md:p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#0381FE]/20 border border-[#0381FE]/40 flex items-center justify-center shrink-0">
                <span className="font-headline text-[20px] font-bold text-[#3E91FF]">
                  {profile.initials}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="font-title text-[18px] leading-[24px] font-semibold text-[#FAFAFC] truncate">
                  {profile.name || 'Aether Profile'}
                </h2>
                <p className="font-body text-[12px] leading-[16px] text-[#9898A2] truncate">
                  {profile.device} · Local device storage
                </p>
              </div>
            </div>
          </article>
        </section>

        <section aria-label="Hardware sensors status">
          <div className="flex items-center justify-between mb-2.5 px-2">
            <h2 className="font-headline text-[16px] font-bold text-[#FAFAFC]">
              Hardware sensors
            </h2>
            {sensorStatus !== 'listening' && (
              <button
                type="button"
                onClick={() => enableMotionSensors()}
                className="pebble-spring font-label text-[12px] font-semibold text-[#3E91FF]"
              >
                Check permissions
              </button>
            )}
          </div>

          <div className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-[#FAFAFC]">Step &amp; Motion</span>
              <span className="font-mono text-[12px] text-[#9898A2] text-right">
                {motionLabel}
              </span>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-[#FAFAFC]">Optical Camera PPG</span>
              <span className="font-mono text-[12px] text-[#9898A2]">
                {sensorCapabilities.hasCamera ? 'Ready' : 'Unavailable'}
              </span>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-[#FAFAFC]">GPS Distance</span>
              <span className="font-mono text-[12px] text-[#9898A2]">
                {sensorCapabilities.hasGeolocation ? 'Ready' : 'Unavailable'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: One UI Grouped Daily Targets Card */}
      <section aria-label="Editable daily targets" className="flex flex-col gap-3 lg:col-span-7">
        <h2 className="font-headline text-[18px] leading-[24px] font-bold text-[#FAFAFC] px-2">
          Daily targets
        </h2>

        <div className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
          {/* Steps Target Row */}
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[#25C77A]/15 flex items-center justify-center text-[#25C77A] shrink-0">
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  footprint
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Steps
                </h3>
                <p className="font-mono text-[13px] leading-[18px] font-semibold text-[#25C77A] tabular-nums">
                  {steps.toLocaleString()} / day
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSteps((s) => Math.max(2000, s - 500))}
                aria-label="Decrease daily steps target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#25C77A]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSteps((s) => Math.min(25000, s + 500))}
                aria-label="Increase daily steps target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#25C77A]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>

          {/* Water Target Row */}
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[#32B5F9]/15 flex items-center justify-center text-[#32B5F9] shrink-0">
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  water_drop
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Water
                </h3>
                <p className="font-mono text-[13px] leading-[18px] font-semibold text-[#32B5F9] tabular-nums">
                  {waterMl.toLocaleString()} ml
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setWaterMl((w) => Math.max(1000, w - 250))}
                aria-label="Decrease daily water target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#32B5F9]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <button
                type="button"
                onClick={() => setWaterMl((w) => Math.min(5000, w + 250))}
                aria-label="Increase daily water target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#32B5F9]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>

          {/* Sleep Target Row */}
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[#8B7CFF]/15 flex items-center justify-center text-[#8B7CFF] shrink-0">
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  bedtime
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="font-title text-[16px] leading-[22px] font-semibold text-[#FAFAFC]">
                  Sleep
                </h3>
                <p className="font-mono text-[13px] leading-[18px] font-semibold text-[#8B7CFF] tabular-nums">
                  {sleepHrs.toFixed(1)} hrs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSleepHrs((h) => Math.max(5.0, Math.round((h - 0.5) * 10) / 10))}
                aria-label="Decrease daily sleep target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#8B7CFF]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSleepHrs((h) => Math.min(11.0, Math.round((h + 0.5) * 10) / 10))}
                aria-label="Increase daily sleep target"
                className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#8B7CFF]"
              >
                <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Save Targets Action */}
        <div className="pt-2 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="pebble-spring w-full min-h-[52px] inline-flex items-center justify-center rounded-full bg-[#0381FE] text-white px-6 py-3.5 font-label text-[14px] leading-[20px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
          >
            <span>{savedNotice ? 'Targets Saved' : 'Save Targets'}</span>
          </button>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={resetTodayLogs}
              className="pebble-spring py-2 px-4 font-label text-[12px] text-[#9898A2] hover:text-[#FAFAFC] rounded-full focus-visible:outline-2 focus-visible:outline-[#0381FE]"
            >
              Clear manual logs
            </button>
            <button
              type="button"
              onClick={reopenSetup}
              className="pebble-spring py-2 px-4 font-label text-[12px] text-[#3E91FF] hover:brightness-110 rounded-full focus-visible:outline-2 focus-visible:outline-[#0381FE]"
            >
              Replay setup
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
