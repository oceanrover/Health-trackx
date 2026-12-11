import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import type { DailyTargets, GenderOption } from '../types/health';

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Non-binary' },
  { id: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export function OnboardingFlow() {
  const {
    profile,
    targets,
    completeSetup,
    sensorCapabilities,
    sensorStatus,
    enableMotionSensors,
    updateNotifications,
  } = useHealth();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [name, setName] = useState(profile.name === 'Alex Morgan' ? '' : profile.name);
  const [gender, setGender] = useState<GenderOption>(profile.gender);
  const [heightCm, setHeightCm] = useState<number>(profile.heightCm);
  const [weightKg, setWeightKg] = useState<number>(profile.weightKg);
  const [age, setAge] = useState<number>(profile.age);

  const [stepsGoal, setStepsGoal] = useState<number>(targets.steps);
  const [waterMl, setWaterMl] = useState<number>(targets.waterMl);
  const [sleepHrs, setSleepHrs] = useState<number>(targets.sleepHrs);
  const [sensorFeedback, setSensorFeedback] = useState<string | null>(null);
  const [remindersEnabled, setRemindersEnabled] = useState(false);

  const goToStep = (next: 0 | 1 | 2) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleEnableSensors = async () => {
    const result = await enableMotionSensors();
    if (result === 'listening') {
      setSensorFeedback('Hardware step counter & motion tracking enabled.');
    } else if (result === 'denied') {
      setSensorFeedback('Permission denied. You can allow Activity Recognition later in Settings.');
    } else if (result === 'unavailable') {
      setSensorFeedback('No hardware step sensor detected in this browser environment.');
    } else {
      setSensorFeedback('Allow sensor access when prompted by your device.');
    }
  };

  const handleFinish = () => {
    const nextTargets: DailyTargets = {
      ...targets,
      steps: stepsGoal,
      waterMl,
      sleepHrs,
    };
    completeSetup(
      {
        name: name.trim() || 'Aether Member',
        gender,
        heightCm,
        weightKg,
        age,
      },
      nextTargets
    );
  };

  const firstNamePreview = name.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="min-h-screen w-full oneui-canvas oneui-text-primary flex flex-col justify-between px-4 py-6 md:px-10 md:py-10 overflow-x-hidden">
      <header className="w-full max-w-[440px] md:max-w-xl mx-auto flex items-center justify-between gap-4">
        <span className="font-display text-[17px] font-bold tracking-tight oneui-text-primary whitespace-nowrap">
          Aether Health
        </span>

        {/* Thin continuous progress track */}
        <div
          className="flex items-center gap-1.5 flex-1 max-w-[140px]"
          aria-label={`Step ${step + 1} of 3`}
        >
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className="h-1 flex-1 rounded-full transition-colors duration-200"
              style={{
                backgroundColor:
                  idx <= step ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                opacity: idx < step ? 0.5 : 1,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleFinish}
          className="pebble-spring min-h-[40px] px-3 rounded-full font-label text-[13px] font-medium oneui-text-secondary hover:oneui-text-primary whitespace-nowrap"
        >
          Skip
        </button>
      </header>

      <main className="w-full max-w-[440px] md:max-w-xl mx-auto my-auto py-6">
        <AnimatePresence mode="wait" custom={direction}>
          {step === 0 && (
            <motion.section
              key="onboard-step-0"
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 28 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-5"
            >
              <div className="text-center">
                <p
                  className="font-label text-[12px] font-semibold"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  Step 1 of 3 · Welcome
                </p>
                <h1 className="font-headline text-[28px] md:text-[34px] leading-[1.15] font-extrabold oneui-text-primary mt-1.5">
                  What should we call you?
                </h1>
                <p className="font-body text-[14px] oneui-text-secondary mt-2 max-w-sm mx-auto leading-relaxed">
                  Everything is measured on your device and stays private unless you connect Google Cloud.
                </p>
              </div>

              <div className="oneui-card divide-y oneui-divider overflow-hidden">
                <label className="p-5 flex flex-col gap-2">
                  <span className="font-label text-[12px] font-medium oneui-text-secondary">
                    Your name
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={36}
                    placeholder="Enter your name"
                    className="w-full rounded-[14px] oneui-subsurface px-4 py-3 font-body text-[15px] oneui-text-primary placeholder:opacity-45 focus:outline-2 focus:outline-[var(--accent-primary)]"
                  />
                </label>

                <div className="p-5 flex flex-col gap-2.5">
                  <span className="font-label text-[12px] font-medium oneui-text-secondary">
                    Profile calibration
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {GENDER_OPTIONS.map((g) => {
                      const active = gender === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGender(g.id)}
                          className={`pebble-spring min-h-[44px] rounded-[14px] px-3 py-2 font-label text-[13px] font-medium transition-colors ${
                            active
                              ? 'text-white font-semibold'
                              : 'oneui-subsurface oneui-text-primary'
                          }`}
                          style={
                            active ? { backgroundColor: 'var(--accent-primary)' } : undefined
                          }
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToStep(1)}
                className="pebble-spring w-full min-h-[50px] rounded-full text-white px-6 font-label text-[14px] font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  boxShadow: '0 8px 20px var(--accent-glow)',
                }}
              >
                Continue
              </button>
            </motion.section>
          )}

          {step === 1 && (
            <motion.section
              key="onboard-step-1"
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 28 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-5"
            >
              <div className="text-center">
                <p
                  className="font-label text-[12px] font-semibold"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  Step 2 of 3 · Body metrics
                </p>
                <h1 className="font-headline text-[26px] md:text-[32px] leading-[1.15] font-extrabold oneui-text-primary mt-1.5">
                  Personalize step physics, {firstNamePreview}
                </h1>
                <p className="font-body text-[14px] oneui-text-secondary mt-2 max-w-sm mx-auto leading-relaxed">
                  Height, weight, and age calibrate stride length, BMI, and calories burned.
                </p>
              </div>

              <div className="oneui-card divide-y oneui-divider overflow-hidden">
                <StepperRow
                  label="Height"
                  value={`${heightCm} cm`}
                  onDecrease={() => setHeightCm((h) => Math.max(120, h - 1))}
                  onIncrease={() => setHeightCm((h) => Math.min(225, h + 1))}
                  decreaseLabel="Decrease height"
                  increaseLabel="Increase height"
                />
                <StepperRow
                  label="Weight"
                  value={`${weightKg.toFixed(1)} kg`}
                  onDecrease={() => setWeightKg((w) => Math.max(35, Math.round((w - 1) * 10) / 10))}
                  onIncrease={() => setWeightKg((w) => Math.min(220, Math.round((w + 1) * 10) / 10))}
                  decreaseLabel="Decrease weight"
                  increaseLabel="Increase weight"
                />
                <StepperRow
                  label="Age"
                  value={`${age} yrs`}
                  onDecrease={() => setAge((a) => Math.max(13, a - 1))}
                  onIncrease={() => setAge((a) => Math.min(99, a + 1))}
                  decreaseLabel="Decrease age"
                  increaseLabel="Increase age"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => goToStep(0)}
                  className="pebble-spring min-h-[50px] px-6 rounded-full oneui-card font-label text-[14px] font-medium oneui-text-primary whitespace-nowrap"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="pebble-spring flex-1 min-h-[50px] rounded-full text-white px-6 font-label text-[14px] font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    boxShadow: '0 8px 20px var(--accent-glow)',
                  }}
                >
                  Next: Goals &amp; Sensors
                </button>
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="onboard-step-2"
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 28 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-4"
            >
              <div className="text-center">
                <p
                  className="font-label text-[12px] font-semibold"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  Step 3 of 3 · Goals &amp; Sensors
                </p>
                <h1 className="font-headline text-[26px] md:text-[32px] leading-[1.15] font-extrabold oneui-text-primary mt-1.5">
                  Set targets &amp; permissions
                </h1>
              </div>

              <div className="oneui-card divide-y oneui-divider overflow-hidden">
                <StepperRow
                  label="Daily steps"
                  value={`${stepsGoal.toLocaleString()} steps`}
                  valueColor="#25C77A"
                  onDecrease={() => setStepsGoal((s) => Math.max(2000, s - 1000))}
                  onIncrease={() => setStepsGoal((s) => Math.min(25000, s + 1000))}
                  decreaseLabel="Decrease step goal"
                  increaseLabel="Increase step goal"
                />
                <StepperRow
                  label="Hydration target"
                  value={`${waterMl.toLocaleString()} ml`}
                  valueColor="#32B5F9"
                  onDecrease={() => setWaterMl((w) => Math.max(1000, w - 250))}
                  onIncrease={() => setWaterMl((w) => Math.min(5000, w + 250))}
                  decreaseLabel="Decrease water goal"
                  increaseLabel="Increase water goal"
                />
                <StepperRow
                  label="Sleep target"
                  value={`${sleepHrs.toFixed(1)} hrs`}
                  valueColor="#8B7CFF"
                  onDecrease={() =>
                    setSleepHrs((h) => Math.max(5.0, Math.round((h - 0.5) * 10) / 10))
                  }
                  onIncrease={() =>
                    setSleepHrs((h) => Math.min(11.0, Math.round((h + 0.5) * 10) / 10))
                  }
                  decreaseLabel="Decrease sleep goal"
                  increaseLabel="Increase sleep goal"
                />
              </div>

              <div className="oneui-card divide-y oneui-divider overflow-hidden">
                <div className="px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="material-symbols-rounded text-[20px] text-[#25C77A] shrink-0">
                      directions_walk
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-[14px] font-semibold oneui-text-primary">
                        Hardware Step Counter &amp; GPS
                      </p>
                      <p className="font-body text-[12px] oneui-text-secondary truncate">
                        {sensorStatus === 'listening'
                          ? 'Active and listening'
                          : sensorCapabilities.isNative
                          ? 'Requires Activity Recognition permission'
                          : 'Web motion detection'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleEnableSensors()}
                    className="pebble-spring min-h-[40px] px-4 rounded-full oneui-subsurface font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
                    style={{ color: 'var(--accent-soft)' }}
                  >
                    {sensorStatus === 'listening' ? 'Enabled' : 'Grant Access'}
                  </button>
                </div>

                <div className="px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="material-symbols-rounded text-[20px] text-[#32B5F9] shrink-0">
                      notifications_active
                    </span>
                    <span className="font-body text-[13px] oneui-text-primary">
                      Hydration &amp; Bedtime Reminders
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateNotifications({ waterEnabled: true, bedtimeEnabled: true });
                      setRemindersEnabled(true);
                    }}
                    className="pebble-spring min-h-[40px] px-4 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary shrink-0 whitespace-nowrap"
                  >
                    {remindersEnabled ? 'Enabled' : 'Enable'}
                  </button>
                </div>

                {sensorFeedback && (
                  <p className="px-5 py-3 font-body text-[12px] oneui-text-secondary">
                    {sensorFeedback}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="pebble-spring min-h-[50px] px-6 rounded-full oneui-card font-label text-[14px] font-medium oneui-text-primary whitespace-nowrap"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="pebble-spring flex-1 min-h-[50px] rounded-full text-white px-6 font-label text-[14px] font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    boxShadow: '0 8px 20px var(--accent-glow)',
                  }}
                >
                  Start Tracking
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full max-w-[440px] md:max-w-xl mx-auto text-center">
        <p className="font-label text-[11px] oneui-text-secondary">
          100% on-device storage · Zero fake data · Open Health Connect ready
        </p>
      </footer>
    </div>
  );
}

function StepperRow({
  label,
  value,
  valueColor,
  onDecrease,
  onIncrease,
  decreaseLabel,
  increaseLabel,
}: {
  label: string;
  value: string;
  valueColor?: string;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  return (
    <div className="px-5 py-4 flex items-center justify-between gap-4">
      <div>
        <span className="font-label text-[12px] oneui-text-secondary">{label}</span>
        <p
          className="font-mono text-[18px] font-bold oneui-text-primary tabular-nums mt-0.5"
          style={valueColor ? { color: valueColor } : undefined}
        >
          {value}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDecrease}
          aria-label={decreaseLabel}
          className="pebble-spring w-11 h-11 rounded-full oneui-subsurface flex items-center justify-center oneui-text-primary"
        >
          <span className="material-symbols-rounded text-[19px]">remove</span>
        </button>
        <button
          type="button"
          onClick={onIncrease}
          aria-label={increaseLabel}
          className="pebble-spring w-11 h-11 rounded-full oneui-subsurface flex items-center justify-center oneui-text-primary"
        >
          <span className="material-symbols-rounded text-[19px]">add</span>
        </button>
      </div>
    </div>
  );
}
