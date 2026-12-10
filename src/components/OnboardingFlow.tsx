import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../context/HealthContext';
import type { DailyTargets } from '../types/health';

const DEVICE_OPTIONS = [
  { id: 'Phone Sensors', label: 'Phone Sensors', icon: 'smartphone' },
  { id: 'Phone + Camera PPG', label: 'Phone + Optical HR', icon: 'camera' },
  { id: 'Wear OS Watch', label: 'Wear OS / Galaxy', icon: 'watch' },
  { id: 'External Sensor', label: 'External Tracker', icon: 'sensors' },
];

const FOCUS_PRESETS: {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  steps: number;
  waterMl: number;
  sleepHrs: number;
}[] = [
  {
    id: 'balanced',
    label: 'Balanced Recovery',
    subtitle: '10k steps · 2.5L · 8h sleep',
    icon: 'verified',
    steps: 10000,
    waterMl: 2500,
    sleepHrs: 8.0,
  },
  {
    id: 'endurance',
    label: 'Active Endurance',
    subtitle: '12.5k steps · 3.0L · 8.5h sleep',
    icon: 'directions_run',
    steps: 12500,
    waterMl: 3000,
    sleepHrs: 8.5,
  },
  {
    id: 'restorative',
    label: 'Sleep & Hydration',
    subtitle: '8k steps · 2.75L · 8.5h sleep',
    icon: 'bedtime',
    steps: 8000,
    waterMl: 2750,
    sleepHrs: 8.5,
  },
];

export function OnboardingFlow() {
  const {
    profile,
    targets,
    completeSetup,
    sensorCapabilities,
    sensorStatus,
    enableMotionSensors,
  } = useHealth();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [name, setName] = useState(profile.name);
  const [device, setDevice] = useState(profile.device || 'Phone Sensors');
  const [selectedFocus, setSelectedFocus] = useState<string>('balanced');
  const [steps, setSteps] = useState(targets.steps);
  const [waterMl, setWaterMl] = useState(targets.waterMl);
  const [sleepHrs, setSleepHrs] = useState(targets.sleepHrs);
  const [sensorFeedback, setSensorFeedback] = useState<string | null>(null);

  const handleSelectFocus = (preset: (typeof FOCUS_PRESETS)[number]) => {
    setSelectedFocus(preset.id);
    setSteps(preset.steps);
    setWaterMl(preset.waterMl);
    setSleepHrs(preset.sleepHrs);
  };

  const buildTargets = (): DailyTargets => ({
    ...targets,
    steps,
    waterMl,
    sleepHrs,
  });

  const handleEnableSensors = async () => {
    const result = await enableMotionSensors();
    if (result === 'listening') {
      setSensorFeedback('Hardware motion sensors active and listening.');
    } else if (result === 'denied') {
      setSensorFeedback('Permission denied. You can enable activity permissions in device settings.');
    } else if (result === 'unavailable') {
      setSensorFeedback('No hardware step/motion sensor detected on this browser.');
    } else {
      setSensorFeedback('Tap again when prompted by your device to allow motion access.');
    }
  };

  const handleFinish = () => {
    completeSetup(name, device, buildTargets());
  };

  const handleSkip = () => {
    completeSetup(name, device, targets);
  };

  const displayFirstName = name.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="min-h-screen w-full oneui-canvas text-[#FAFAFC] flex flex-col justify-between px-4 py-6 md:px-8 md:py-10">
      {/* Top Bar: Brand + Step Progress + Skip */}
      <header className="w-full max-w-[430px] md:max-w-xl mx-auto flex items-center justify-between gap-4">
        <span className="font-display text-[17px] font-bold tracking-tight text-[#FAFAFC]">
          Aether Health
        </span>

        <div className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === step
                  ? 'w-7 bg-[#0381FE]'
                  : idx < step
                  ? 'w-3 bg-[#0381FE]/55'
                  : 'w-2 bg-[#2A2A31]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="pebble-spring px-3 py-1.5 rounded-full font-label text-[12px] text-[#9898A2] hover:text-[#FAFAFC] hover:bg-[#17171A] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
        >
          Skip
        </button>
      </header>

      {/* Center Animated Step Stage */}
      <main className="w-full max-w-[430px] md:max-w-xl mx-auto my-auto py-6">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.section
              key="setup-step-0"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col items-center text-center gap-3 mb-1">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-dashed border-[#0381FE]/40"
                    aria-hidden="true"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.7, 0.35] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-2 rounded-full bg-[#0381FE]/25 blur-md"
                    aria-hidden="true"
                  />
                  <div className="relative w-16 h-16 rounded-full oneui-card flex items-center justify-center">
                    <span
                      className="material-symbols-rounded text-[30px] text-[#3E91FF]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      sensors
                    </span>
                  </div>
                </div>

                <div>
                  <p className="font-label text-[12px] font-medium text-[#3E91FF]">
                    Real sensor setup
                  </p>
                  <h1 className="font-headline text-[28px] md:text-[34px] leading-[34px] md:leading-[40px] font-bold text-[#FAFAFC] [text-wrap:balance] mt-1">
                    Connect your phone sensors
                  </h1>
                  <p className="font-body text-[14px] leading-[20px] text-[#9898A2] mt-1.5 max-w-sm mx-auto">
                    Steps, distance, and pulse are measured from real device hardware—never fake sample numbers.
                  </p>
                </div>
              </div>

              <div className="rounded-[26px] oneui-card p-5 md:p-6 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-[#9898A2]">
                    Your name (optional)
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={32}
                    placeholder="Enter your name"
                    className="w-full rounded-[18px] bg-[#222227] border border-white/[0.06] px-4 py-3 font-body text-[15px] text-[#FAFAFC] placeholder:text-[#9898A2]/60 focus:outline-none focus:border-[#0381FE]"
                  />
                </label>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] text-[#9898A2]">
                    Measurement mode
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {DEVICE_OPTIONS.map((item) => {
                      const active = device === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDevice(item.id)}
                          className={`pebble-spring min-h-[44px] rounded-[18px] px-3.5 py-2.5 border flex items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-[#0381FE] ${
                            active
                              ? 'bg-[#0381FE] text-white border-[#3E91FF]/60 font-semibold'
                              : 'bg-[#222227] text-[#FAFAFC] border-white/[0.05] hover:bg-[#2A2A31]'
                          }`}
                        >
                          <span className="material-symbols-rounded text-[18px] shrink-0" aria-hidden="true">
                            {item.icon}
                          </span>
                          <span className="font-label text-[12px] truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="pebble-spring w-full min-h-[52px] rounded-full bg-[#0381FE] text-white px-6 py-3.5 font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
              >
                Continue
              </button>
            </motion.section>
          )}

          {step === 1 && (
            <motion.section
              key="setup-step-1"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-4"
            >
              <div className="text-center mb-1">
                <p className="font-label text-[12px] font-medium text-[#3E91FF]">
                  Daily targets
                </p>
                <h1 className="font-headline text-[26px] md:text-[32px] leading-[32px] font-bold text-[#FAFAFC] [text-wrap:balance] mt-1">
                  Set your daily goals
                </h1>
              </div>

              <div className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden">
                {FOCUS_PRESETS.map((preset) => {
                  const active = selectedFocus === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectFocus(preset)}
                      className={`pebble-spring w-full p-4 flex items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#0381FE] ${
                        active ? 'bg-[#0381FE]/12' : 'hover:bg-[#1E1E23]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#0381FE] text-white'
                              : 'bg-[#242429] text-[#3E91FF]'
                          }`}
                        >
                          <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                            {preset.icon}
                          </span>
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-[15px] font-semibold text-[#FAFAFC] truncate">
                            {preset.label}
                          </p>
                          <p className="font-mono text-[11px] text-[#9898A2] tabular-nums truncate">
                            {preset.subtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-rounded text-[20px] shrink-0 ${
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

              <div className="rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] overflow-hidden">
                <div className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <span className="font-label text-[12px] text-[#9898A2]">Steps goal</span>
                    <p className="font-mono text-[14px] font-semibold text-[#25C77A] tabular-nums">
                      {steps.toLocaleString()} / day
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSteps((s) => Math.max(2000, s - 500))}
                      aria-label="Decrease steps target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSteps((s) => Math.min(25000, s + 500))}
                      aria-label="Increase steps target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <span className="font-label text-[12px] text-[#9898A2]">Water goal</span>
                    <p className="font-mono text-[14px] font-semibold text-[#32B5F9] tabular-nums">
                      {waterMl.toLocaleString()} ml
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setWaterMl((w) => Math.max(1000, w - 250))}
                      aria-label="Decrease water target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWaterMl((w) => Math.min(5000, w + 250))}
                      aria-label="Increase water target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <span className="font-label text-[12px] text-[#9898A2]">Sleep goal</span>
                    <p className="font-mono text-[14px] font-semibold text-[#8B7CFF] tabular-nums">
                      {sleepHrs.toFixed(1)} hrs
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSleepHrs((h) => Math.max(5.0, Math.round((h - 0.5) * 10) / 10))
                      }
                      aria-label="Decrease sleep target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSleepHrs((h) => Math.min(11.0, Math.round((h + 0.5) * 10) / 10))
                      }
                      aria-label="Increase sleep target"
                      className="pebble-spring w-11 h-11 rounded-full bg-[#2A2A31] hover:bg-[#35353E] flex items-center justify-center text-[#FAFAFC]"
                    >
                      <span className="material-symbols-rounded text-[19px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="pebble-spring min-h-[52px] px-6 rounded-full bg-[#17171A] border border-white/[0.08] font-label text-[14px] text-[#FAFAFC] hover:bg-[#222227]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="pebble-spring flex-1 min-h-[52px] rounded-full bg-[#0381FE] text-white px-6 font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF]"
                >
                  Verify Sensors
                </button>
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="setup-step-2"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center gap-5"
            >
              <div>
                <p className="font-label text-[12px] font-medium text-[#3E91FF]">
                  Hardware check
                </p>
                <h1 className="font-headline text-[28px] md:text-[34px] leading-[34px] font-bold text-[#FAFAFC] [text-wrap:balance] mt-1">
                  Ready to measure, {displayFirstName}
                </h1>
                <p className="font-body text-[14px] leading-[20px] text-[#9898A2] mt-1.5 max-w-sm mx-auto">
                  Enable device motion permissions so steps and active minutes track automatically from hardware sensors.
                </p>
              </div>

              {/* Real Device Sensor Capabilities List */}
              <div className="w-full rounded-[26px] bg-[#17171A] border border-white/[0.06] divide-y divide-white/[0.07] text-left overflow-hidden">
                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-rounded text-[20px] text-[#25C77A]" aria-hidden="true">
                      footprint
                    </span>
                    <span className="font-body text-[14px] text-[#FAFAFC]">Step &amp; Motion Sensor</span>
                  </div>
                  <span className="font-mono text-[12px] text-[#9898A2]">
                    {sensorStatus === 'listening'
                      ? 'Active'
                      : sensorStatus === 'unavailable'
                      ? 'Not detected'
                      : 'Permission needed'}
                  </span>
                </div>
                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-rounded text-[20px] text-[#3E91FF]" aria-hidden="true">
                      camera
                    </span>
                    <span className="font-body text-[14px] text-[#FAFAFC]">Optical Camera PPG</span>
                  </div>
                  <span className="font-mono text-[12px] text-[#9898A2]">
                    {sensorCapabilities.hasCamera ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-rounded text-[20px] text-[#FF7A45]" aria-hidden="true">
                      location_on
                    </span>
                    <span className="font-body text-[14px] text-[#FAFAFC]">GPS Distance Tracker</span>
                  </div>
                  <span className="font-mono text-[12px] text-[#9898A2]">
                    {sensorCapabilities.hasGeolocation ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleEnableSensors}
                className="pebble-spring w-full min-h-[48px] rounded-full bg-[#222227] border border-white/[0.08] text-[#3E91FF] px-5 font-label text-[13px] font-semibold hover:bg-[#2A2A31]"
              >
                {sensorStatus === 'listening' ? 'Motion Sensors Active' : 'Enable Motion Sensors'}
              </button>

              {sensorFeedback && (
                <p className="font-body text-[12px] text-[#9898A2] -mt-2">{sensorFeedback}</p>
              )}

              <div className="w-full flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="pebble-spring min-h-[52px] px-6 rounded-full bg-[#17171A] border border-white/[0.08] font-label text-[14px] text-[#FAFAFC] hover:bg-[#222227]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="pebble-spring flex-1 min-h-[52px] rounded-full bg-[#0381FE] text-white px-6 font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
                >
                  Enter Dashboard
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full max-w-[430px] md:max-w-xl mx-auto text-center">
        <p className="font-label text-[11px] text-[#9898A2]/75">
          All sensor measurements and logs stay private on your device
        </p>
      </footer>
    </div>
  );
}
