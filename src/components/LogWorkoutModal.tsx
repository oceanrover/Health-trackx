import React, { useState } from 'react';
import { useHealth } from '../context/HealthContext';
import type { AccentTone } from '../types/health';

interface LogWorkoutModalProps {
  open: boolean;
  onClose: () => void;
}

const WORKOUT_PRESETS: {
  id: string;
  label: string;
  defaultTitle: string;
  icon: string;
  tone: AccentTone;
  kcalPerMin: number;
  defaultMins: number;
  defaultKm?: number;
}[] = [
  {
    id: 'walk',
    label: 'Brisk Walk',
    defaultTitle: 'Afternoon Brisk Walk',
    icon: 'directions_walk',
    tone: 'success',
    kcalPerMin: 4.75,
    defaultMins: 20,
    defaultKm: 1.8,
  },
  {
    id: 'run',
    label: 'Run',
    defaultTitle: 'Evening Tempo Run',
    icon: 'directions_run',
    tone: 'primary',
    kcalPerMin: 11,
    defaultMins: 30,
    defaultKm: 5.0,
  },
  {
    id: 'strength',
    label: 'Strength',
    defaultTitle: 'Kettlebell Circuit',
    icon: 'fitness_center',
    tone: 'tertiary',
    kcalPerMin: 7.5,
    defaultMins: 35,
  },
  {
    id: 'mobility',
    label: 'Mobility',
    defaultTitle: 'Recovery Stretch Flow',
    icon: 'self_improvement',
    tone: 'secondary',
    kcalPerMin: 4.2,
    defaultMins: 20,
  },
  {
    id: 'cycle',
    label: 'Cycling',
    defaultTitle: 'Zone 2 Spin Ride',
    icon: 'directions_bike',
    tone: 'primary',
    kcalPerMin: 8.5,
    defaultMins: 40,
  },
];

export function LogWorkoutModal({ open, onClose }: LogWorkoutModalProps) {
  const { addWorkout, currentDay } = useHealth();
  const [selectedPresetId, setSelectedPresetId] = useState<string>('walk');
  const [title, setTitle] = useState<string>('Afternoon Brisk Walk');
  const [durationMin, setDurationMin] = useState<number>(20);
  const [distanceKm, setDistanceKm] = useState<string>('1.8');

  if (!open) return null;

  const activePreset = WORKOUT_PRESETS.find((p) => p.id === selectedPresetId) ?? WORKOUT_PRESETS[0];
  const estimatedCalories = Math.max(20, Math.round(durationMin * activePreset.kcalPerMin));

  const handleSelectPreset = (preset: (typeof WORKOUT_PRESETS)[number]) => {
    setSelectedPresetId(preset.id);
    setTitle(preset.defaultTitle);
    setDurationMin(preset.defaultMins);
    setDistanceKm(preset.defaultKm ? String(preset.defaultKm) : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDist = parseFloat(distanceKm);
    addWorkout({
      title,
      durationMin,
      distanceKm: !Number.isNaN(parsedDist) && parsedDist > 0 ? parsedDist : undefined,
      calories: estimatedCalories,
      icon: activePreset.icon,
      tone: activePreset.tone,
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
              Log workout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout modal"
            className="pebble-spring w-10 h-10 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
          >
            <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {WORKOUT_PRESETS.map((preset) => {
              const active = preset.id === selectedPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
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

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-[#222227] border border-white/[0.06] p-3.5 flex flex-col justify-between gap-2">
              <span className="font-label text-[11px] text-[#9898A2]">Duration</span>
              <div className="flex items-center justify-between">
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
                <span className="font-mono text-[15px] font-semibold text-[#FAFAFC] tabular-nums">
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

            <label className="rounded-[20px] bg-[#222227] border border-white/[0.06] p-3.5 flex flex-col justify-between gap-2">
              <span className="font-label text-[11px] text-[#9898A2]">
                Distance (km, optional)
              </span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="150"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                placeholder="—"
                className="w-full bg-transparent font-mono text-[15px] font-semibold text-[#FAFAFC] placeholder:text-[#9898A2]/50 focus:outline-none tabular-nums"
              />
            </label>
          </div>

          <div className="flex items-center justify-between px-1 text-[12px] text-[#9898A2]">
            <span>Estimated energy burn</span>
            <span className="font-mono font-semibold text-[#3E91FF] tabular-nums">
              {estimatedCalories} kcal
            </span>
          </div>

          <button
            type="submit"
            className="pebble-spring w-full min-h-[50px] rounded-full bg-[#0381FE] text-white font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
          >
            Save Workout
          </button>
        </form>
      </div>
    </div>
  );
}
