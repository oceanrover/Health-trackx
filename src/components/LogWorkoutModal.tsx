import React, { useState } from 'react';
import { useHealth } from '../context/HealthContext';
import type { AccentTone } from '../types/health';

interface LogWorkoutModalProps {
  open: boolean;
  onClose: () => void;
}

const SENSOR_MODES: {
  id: 'walk' | 'run' | 'cycle';
  label: string;
  icon: string;
  desc: string;
}[] = [
  {
    id: 'walk',
    label: 'Walk',
    icon: 'directions_walk',
    desc: 'Uses GPS + pedometer hardware',
  },
  {
    id: 'run',
    label: 'Run',
    icon: 'directions_run',
    desc: 'Uses GPS + accelerometer cadence',
  },
  {
    id: 'cycle',
    label: 'Cycling',
    icon: 'directions_bike',
    desc: 'Uses GPS distance + active timer',
  },
];

const MANUAL_INDOOR_PRESETS: {
  id: string;
  label: string;
  defaultTitle: string;
  icon: string;
  tone: AccentTone;
  defaultMins: number;
}[] = [
  {
    id: 'strength',
    label: 'Strength',
    defaultTitle: 'Strength Training',
    icon: 'fitness_center',
    tone: 'tertiary',
    defaultMins: 30,
  },
  {
    id: 'mobility',
    label: 'Mobility / Yoga',
    defaultTitle: 'Mobility & Stretching',
    icon: 'self_improvement',
    tone: 'secondary',
    defaultMins: 20,
  },
];

export function LogWorkoutModal({ open, onClose }: LogWorkoutModalProps) {
  const { addWorkout, startSensorWorkout, currentDay, todayDateKey } = useHealth();
  const isToday = currentDay.dateKey === todayDateKey;

  const [mode, setMode] = useState<'sensor' | 'indoor'>(isToday ? 'sensor' : 'indoor');
  const [sensorType, setSensorType] = useState<'walk' | 'run' | 'cycle'>('walk');
  const [indoorId, setIndoorId] = useState<string>('strength');
  const [title, setTitle] = useState<string>('Strength Training');
  const [durationMin, setDurationMin] = useState<number>(30);

  if (!open) return null;

  const activeIndoor =
    MANUAL_INDOOR_PRESETS.find((p) => p.id === indoorId) ?? MANUAL_INDOOR_PRESETS[0];

  const handleSelectIndoor = (preset: (typeof MANUAL_INDOOR_PRESETS)[number]) => {
    setIndoorId(preset.id);
    setTitle(preset.defaultTitle);
    setDurationMin(preset.defaultMins);
  };

  const handleStartSensor = () => {
    startSensorWorkout(sensorType);
    onClose();
  };

  const handleSubmitIndoor = (e: React.FormEvent) => {
    e.preventDefault();
    addWorkout({
      title,
      durationMin,
      icon: activeIndoor.icon,
      tone: activeIndoor.tone,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-workout-title"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#17171A] border border-white/[0.08] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 md:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-label text-[11px] text-[#9898A2]">
              {currentDay.fullDateLabel}
            </p>
            <h2 id="log-workout-title" className="font-headline text-[22px] font-bold text-[#FAFAFC]">
              Activity session
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session modal"
            className="pebble-spring w-10 h-10 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
          >
            <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Mode Selector */}
        {isToday && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#222227] border border-white/[0.06] mb-4">
            <button
              type="button"
              onClick={() => setMode('sensor')}
              className={`pebble-spring py-2 rounded-full font-label text-[12px] font-semibold ${
                mode === 'sensor' ? 'bg-[#0381FE] text-white' : 'text-[#9898A2] hover:text-[#FAFAFC]'
              }`}
            >
              Live Sensor Track
            </button>
            <button
              type="button"
              onClick={() => setMode('indoor')}
              className={`pebble-spring py-2 rounded-full font-label text-[12px] font-semibold ${
                mode === 'indoor' ? 'bg-[#0381FE] text-white' : 'text-[#9898A2] hover:text-[#FAFAFC]'
              }`}
            >
              Indoor (Non-Sensor)
            </button>
          </div>
        )}

        {mode === 'sensor' && isToday ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-[22px] bg-[#222227] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden">
              {SENSOR_MODES.map((item) => {
                const active = sensorType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSensorType(item.id)}
                    className={`pebble-spring w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left ${
                      active ? 'bg-[#0381FE]/15' : 'hover:bg-[#2A2A31]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          active ? 'bg-[#0381FE] text-white' : 'bg-[#2C2C33] text-[#3E91FF]'
                        }`}
                      >
                        <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                          {item.icon}
                        </span>
                      </span>
                      <div>
                        <p className="font-title text-[15px] font-semibold text-[#FAFAFC]">
                          {item.label}
                        </p>
                        <p className="font-body text-[12px] text-[#9898A2]">{item.desc}</p>
                      </div>
                    </div>
                    <span
                      className={`material-symbols-rounded text-[20px] ${
                        active ? 'text-[#0381FE]' : 'text-white/20'
                      }`}
                      style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                      aria-hidden="true"
                    >
                      {active ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="font-body text-[12px] text-[#9898A2] px-1">
              Distance, duration, and steps are measured live by device sensors—manual editing is disabled.
            </p>

            <button
              type="button"
              onClick={handleStartSensor}
              className="pebble-spring w-full min-h-[50px] rounded-full bg-[#0381FE] text-white font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
            >
              Start Live Sensor Tracking
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitIndoor} className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {MANUAL_INDOOR_PRESETS.map((preset) => {
                const active = preset.id === indoorId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectIndoor(preset)}
                    className={`pebble-spring inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-label text-[12px] border focus-visible:outline-2 focus-visible:outline-[#0381FE] ${
                      active
                        ? 'bg-[#0381FE] text-white border-[#3E91FF]/60 font-semibold'
                        : 'bg-[#222227] text-[#FAFAFC] border-white/[0.05] hover:bg-[#2A2A31]'
                    }`}
                  >
                    <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                      {preset.icon}
                    </span>
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] text-[#9898A2]">Session title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={48}
                required
                className="w-full rounded-[18px] bg-[#222227] border border-white/[0.06] px-4 py-3 font-body text-[14px] text-[#FAFAFC] placeholder:text-[#9898A2]/60 focus:outline-none focus:border-[#0381FE]"
              />
            </label>

            <div className="rounded-[20px] bg-[#222227] border border-white/[0.06] p-3.5 flex items-center justify-between gap-2">
              <span className="font-label text-[12px] text-[#9898A2]">Duration</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDurationMin((m) => Math.max(5, m - 5))}
                  aria-label="Decrease duration"
                  className="pebble-spring w-9 h-9 rounded-full bg-[#2C2C33] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC]"
                >
                  <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <span className="font-mono text-[15px] font-semibold text-[#FAFAFC] tabular-nums min-w-[44px] text-center">
                  {durationMin}m
                </span>
                <button
                  type="button"
                  onClick={() => setDurationMin((m) => Math.min(180, m + 5))}
                  aria-label="Increase duration"
                  className="pebble-spring w-9 h-9 rounded-full bg-[#2C2C33] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC]"
                >
                  <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="pebble-spring w-full min-h-[50px] rounded-full bg-[#0381FE] text-white font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
            >
              Save Indoor Session
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
