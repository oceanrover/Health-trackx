import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import {
  calculateBmi,
  calculateStepDistanceKm,
  formatDistance,
  formatSleepMinutes,
  formatWater,
  formatWeight,
  generateHealthCsv,
} from '../utils/healthMath';
import { isWhitespaceOnly, sanitizeBoundedText } from '../utils/inputSecurity';
import { BADGE_CATALOG } from '../utils/profileScore';
import {
  buildHealthConnectStatus,
  formatPermissionLabel,
  formatRelativeSyncTime,
  totalSyncedRecordCount,
} from '../utils/healthConnect';
import {
  M3ExpressiveBadge,
  M3ExpressivePage,
  M3WavyProgress,
} from './M3Expressive';

const MEAL_PRESETS = [
  { label: 'Protein Shake', kcal: 190, protein: 28 },
  { label: 'Chicken & Rice Bowl', kcal: 540, protein: 42 },
  { label: 'Greek Yogurt & Oats', kcal: 280, protein: 22 },
  { label: 'Eggs & Wholegrain Toast', kcal: 360, protein: 21 },
];

function StatusPill({ status }: { status: string }) {
  const granted = status === 'granted' || status === 'running';
  const denied = status === 'denied';
  const color = granted ? '#25C77A' : denied ? '#EF4444' : 'var(--text-secondary)';
  const label = granted
    ? 'Granted'
    : denied
    ? 'Denied'
    : status === 'unavailable'
    ? 'Unavailable'
    : status === 'not_connected'
    ? 'Not Connected'
    : 'Prompt';
  return (
    <span
      className="font-label text-[12px] font-semibold whitespace-nowrap shrink-0"
      style={{ color }}
    >
      {label}
    </span>
  );
}

import type {
  CardStyleMode,
  FontScaleMode,
} from '../types/health';
import {
  CURATED_ACCENT_PLATES,
  SPECULAR_PRESET_OPTIONS,
  SURFACE_EFFECT_OPTIONS,
  getMotionSpring,
} from '../utils/uiCustomization';

const CARD_STYLE_OPTIONS: { id: CardStyleMode; label: string }[] = [
  { id: 'compact', label: 'Compact (16px)' },
  { id: 'balanced', label: 'Standard (24px)' },
  { id: 'pillowy', label: 'Plush (32px)' },
];

const FONT_SCALE_OPTIONS: { id: FontScaleMode; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
];

export function DetailSheets() {
  const { activeSheet } = useHealth();

  return (
    <AnimatePresence>
      {activeSheet && (
        <DetailSheetModal key="detail-sheet-backdrop" />
      )}
    </AnimatePresence>
  );
}

function DetailSheetModal() {
  const {
    activeSheet,
    setActiveSheet,
    currentDay,
    weekDays,
    monthDays,
    profile,
    targets,
    settings,
    weightHistory,
    unlockedBadges,
    bestStepsDay,
    streakDays,
    permissionMatrix,
    sensorCapabilities,
    healthConnectSnapshot,
    effectiveTheme,
    logWater,
    logFuel,
    logSleep,
    addWeightEntry,
    connectHealthConnect,
    syncHealthConnect,
    enableMotionSensors,
    openAppSettings,
    updateNotifications,
    updateTheme,
    toggleAmbientGlow,
    updateColorPlate,
    updateSurfaceEffect,
    updateGlassBlur,
    updateGlassOpacity,
    updateSpecularPreset,
    updateCardStyle,
    updateFontScale,
    updateQuickWaterMl,
    toggleHomeCard,
    moveHomeCard,
    resetHomeLayout,
    resetAppearanceDefaults,
  } = useHealth();

  const [stepsRange, setStepsRange] = useState<'week' | 'month'>('week');
  const [reportRange, setReportRange] = useState<'week' | 'month'>('week');
  const [customWater, setCustomWater] = useState<number>(300);
  const [manualSleepHrs, setManualSleepHrs] = useState<number>(7.5);
  const [bedLabel, setBedLabel] = useState<string>('11:00 PM');
  const [wakeLabel, setWakeLabel] = useState<string>('6:30 AM');
  const [customMealKcal, setCustomMealKcal] = useState<string>('400');
  const [customMealProtein, setCustomMealProtein] = useState<string>('25');
  const [newWeightInput, setNewWeightInput] = useState<string>(() =>
    settings.units.weight === 'lb'
      ? (profile.weightKg * 2.20462).toFixed(1)
      : profile.weightKg.toFixed(1)
  );
  const [sleepInputError, setSleepInputError] = useState<string | null>(null);
  const [hcFeedback, setHcFeedback] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveSheet(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [setActiveSheet]);

  const bmi = useMemo(
    () => calculateBmi(profile.weightKg, profile.heightCm),
    [profile.weightKg, profile.heightCm]
  );

  const titleMap: Record<Exclude<typeof activeSheet, null>, string> = {
    steps: 'Steps & Activity Trends',
    sleep: 'Sleep & Bedtime Consistency',
    heart_body: 'Heart, SpO2 & Body Metrics',
    water: 'Hydration & Custom Intake',
    nutrition: 'Nutrition & Protein',
    achievements: 'Achievements & Streaks',
    reports: 'Health Reports & CSV Export',
    permissions: 'Permissions & Background Status',
    google_health: 'Google Health Connect',
    customize_home: 'Customize Home & Appearance',
  };

  const handleExportCsv = () => {
    const csv = generateHealthCsv(
      monthDays,
      profile.heightCm,
      profile.weightKg,
      profile.age,
      profile.gender
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zestia-health-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const reportDays = reportRange === 'week' ? weekDays : monthDays;
  const { totalReportSteps, totalReportDist, avgReportSleepMins, totalWorkoutsCount } = useMemo(() => {
    if (activeSheet !== 'reports') {
      return { totalReportSteps: 0, totalReportDist: 0, avgReportSleepMins: 0, totalWorkoutsCount: 0 };
    }
    const steps = reportDays.reduce((s, d) => s + d.stepsCount, 0);
    const dist = reportDays.reduce(
      (s, d) =>
        s +
        Math.max(
          d.sensorDistanceKm,
          calculateStepDistanceKm(d.stepsCount, profile.heightCm, profile.gender)
        ),
      0
    );
    const sleepLogged = reportDays.filter((d) => d.sleepMins > 0);
    const avgSleep =
      sleepLogged.length > 0
        ? Math.round(sleepLogged.reduce((s, d) => s + d.sleepMins, 0) / sleepLogged.length)
        : 0;
    const workouts = reportDays.reduce((s, d) => s + d.workouts.length, 0);
    return {
      totalReportSteps: steps,
      totalReportDist: dist,
      avgReportSleepMins: avgSleep,
      totalWorkoutsCount: workouts,
    };
  }, [activeSheet, reportDays, profile.heightCm, profile.gender]);

  if (!activeSheet) return null;

  return (
    <M3ExpressivePage
      key={`page-${activeSheet}`}
      title={titleMap[activeSheet]}
      subtitle={currentDay.fullDateLabel}
      onBack={() => setActiveSheet(null)}
      backLabel={`Back from ${titleMap[activeSheet]}`}
      reduceMotion={settings.reduceMotion}
      maxWidthClass="max-w-3xl"
    >

            {/* 1. STEPS DETAIL SHEET */}
            {activeSheet === 'steps' && (
              <div className="flex flex-col gap-4">
                <div className="rounded-[22px] oneui-subsurface p-4 flex items-center justify-between">
                  <div>
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Best Day (30d)
                    </span>
                    <p className="font-mono text-[18px] font-bold text-[#25C77A] tabular-nums">
                      {bestStepsDay
                        ? `${bestStepsDay.stepsCount.toLocaleString()} steps`
                        : 'No step history yet'}
                    </p>
                    {bestStepsDay && (
                      <p className="font-label text-[11px] oneui-text-secondary">
                        {bestStepsDay.fullDateLabel}
                      </p>
                    )}
                  </div>
                  <span className="material-symbols-rounded text-[28px] text-[#25C77A]">
                    emoji_events
                  </span>
                </div>

                {/* Hourly Chart */}
                <div>
                  <h3 className="font-title text-[14px] font-bold oneui-text-primary mb-2">
                    Hourly Activity (24h)
                  </h3>
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    {(() => {
                      const hours = Array.from({ length: 24 }, (_, h) => ({
                        hour: h,
                        steps: currentDay.hourlySteps[String(h)] ?? 0,
                      }));
                      const maxHr = Math.max(100, ...hours.map((x) => x.steps));
                      return (
                        <div className="grid grid-cols-12 gap-1 items-end h-20">
                          {hours
                            .filter((_, idx) => idx % 2 === 0)
                            .map((bucket, idx) => {
                              const combined =
                                bucket.steps + (hours[idx * 2 + 1]?.steps ?? 0);
                              const pct = Math.max(
                                4,
                                Math.round((combined / (maxHr * 1.4)) * 100)
                              );
                              return (
                                <div
                                  key={bucket.hour}
                                  className="flex flex-col items-center gap-1 h-full justify-end"
                                  title={`${bucket.hour}:00 - ${combined} steps`}
                                >
                                  <div
                                    className="w-full rounded-t-md"
                                    style={{
                                      height: `${Math.min(100, pct)}%`,
                                      backgroundColor:
                                        combined > 0
                                          ? 'var(--accent-primary)'
                                          : 'var(--border-hairline)',
                                    }}
                                  />
                                  <span className="font-mono text-[9px] oneui-text-secondary">
                                    {bucket.hour}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Weekly / Monthly Chart Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-title text-[14px] font-bold oneui-text-primary">
                      {stepsRange === 'week' ? 'Weekly Steps (7d)' : 'Monthly Steps (30d)'}
                    </h3>
                    <div className="flex rounded-full oneui-subsurface p-0.5">
                      {(['week', 'month'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setStepsRange(r)}
                          className={`px-3 py-1 rounded-full font-label text-[11px] font-semibold capitalize ${
                            stepsRange === r ? 'liquid-cta text-white' : 'oneui-text-secondary'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    {(() => {
                      const list = stepsRange === 'week' ? weekDays : monthDays;
                      const maxVal = Math.max(
                        targets.steps,
                        ...list.map((d) => d.stepsCount)
                      );
                      return (
                        <div className="flex items-end gap-1 h-28">
                          {list.map((d) => {
                            const hPct = Math.max(
                              4,
                              Math.round((d.stepsCount / maxVal) * 100)
                            );
                            return (
                              <div
                                key={d.dateKey}
                                className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                                title={`${d.dateKey}: ${d.stepsCount} steps`}
                              >
                                <div
                                  className="w-full rounded-t-md"
                                  style={{
                                    height: `${hPct}%`,
                                    backgroundColor:
                                      d.stepsCount >= targets.steps
                                        ? '#25C77A'
                                        : 'var(--accent-primary)',
                                  }}
                                />
                                {stepsRange === 'week' && (
                                  <span className="font-label text-[10px] oneui-text-secondary">
                                    {d.dayLetter}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* 2. SLEEP DETAIL SHEET */}
            {activeSheet === 'sleep' && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Duration
                    </span>
                    <p className="font-mono text-[20px] font-bold oneui-text-primary tabular-nums mt-0.5">
                      {currentDay.sleepMins > 0
                        ? formatSleepMinutes(currentDay.sleepMins)
                        : 'No data'}
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                      Goal {targets.sleepHrs.toFixed(1)} hrs
                    </p>
                  </div>

                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Bedtime Consistency
                    </span>
                    <p className="font-title text-[15px] font-bold oneui-text-primary mt-1">
                      {currentDay.bedtimeLabel && currentDay.wakeLabel
                        ? `${currentDay.bedtimeLabel} – ${currentDay.wakeLabel}`
                        : 'Awaiting overnight screen off'}
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                      {currentDay.sleepSource === 'health_connect'
                        ? 'Source: Health Connect'
                        : currentDay.sleepSource === 'screen_usage'
                        ? 'Source: Screen off usage'
                        : 'Log manually below'}
                    </p>
                  </div>
                </div>

                {/* Weekly Sleep Chart */}
                <div className="rounded-[20px] oneui-subsurface p-4">
                  <p className="font-label text-[12px] font-semibold oneui-text-secondary mb-3">
                    7-Day Sleep Trend
                  </p>
                  <div className="grid grid-cols-7 gap-2 items-end h-24">
                    {weekDays.map((d) => {
                      const pct = Math.max(
                        5,
                        Math.min(100, Math.round((d.sleepMins / (targets.sleepHrs * 60)) * 100))
                      );
                      return (
                        <div
                          key={d.dateKey}
                          className="flex flex-col items-center gap-1 h-full justify-end"
                        >
                          <div className="w-full max-w-[24px] h-16 rounded-full oneui-card flex items-end overflow-hidden p-0.5">
                            <div
                              className="w-full rounded-full bg-[#8B7CFF]"
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="font-label text-[10px] oneui-text-secondary">
                            {d.dayLetter}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Manual Sleep Adjust + Smart Bedtime Reminder */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[13px] font-semibold oneui-text-primary">
                      Log or correct sleep duration
                    </span>
                    <span className="font-mono text-[14px] font-bold text-[#8B7CFF] tabular-nums">
                      {manualSleepHrs.toFixed(1)} hrs
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={12}
                    step={0.5}
                    value={manualSleepHrs}
                    onChange={(e) => setManualSleepHrs(Number(e.target.value))}
                    className="w-full accent-[#8B7CFF]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={bedLabel}
                      onChange={(e) => {
                        setBedLabel(e.target.value);
                        setSleepInputError(null);
                      }}
                      placeholder="Bedtime"
                      className="rounded-[14px] oneui-card px-3 py-2 font-body text-[13px] oneui-text-primary"
                    />
                    <input
                      type="text"
                      maxLength={24}
                      value={wakeLabel}
                      onChange={(e) => {
                        setWakeLabel(e.target.value);
                        setSleepInputError(null);
                      }}
                      placeholder="Wake time"
                      className="rounded-[14px] oneui-card px-3 py-2 font-body text-[13px] oneui-text-primary"
                    />
                  </div>
                  {sleepInputError && (
                    <p className="font-body text-[12px] text-[#EF4444]">
                      {sleepInputError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isWhitespaceOnly(bedLabel) || isWhitespaceOnly(wakeLabel)) {
                        setSleepInputError('Enter both a bedtime and wake time.');
                        return;
                      }
                      setSleepInputError(null);
                      logSleep(
                        Math.round(manualSleepHrs * 60),
                        sanitizeBoundedText(bedLabel, 24),
                        sanitizeBoundedText(wakeLabel, 24)
                      );
                    }}
                    className="pebble-spring min-h-[44px] rounded-full bg-[#8B7CFF] text-white font-label text-[13px] font-semibold"
                  >
                    Save Sleep Entry
                  </button>
                </div>

                <div className="rounded-[20px] oneui-subsurface p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Smart Bedtime Reminder
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Notify nightly at {settings.notifications.bedtimeTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateNotifications({
                        bedtimeEnabled: !settings.notifications.bedtimeEnabled,
                      })
                    }
                    className="pebble-spring px-4 py-2 rounded-full font-label text-[12px] font-semibold text-white"
                    style={{
                      backgroundColor: settings.notifications.bedtimeEnabled
                        ? '#25C77A'
                        : 'var(--accent-primary)',
                    }}
                  >
                    {settings.notifications.bedtimeEnabled ? 'On' : 'Enable'}
                  </button>
                </div>
              </div>
            )}

            {/* 3. HEART & BODY SHEET */}
            {activeSheet === 'heart_body' && (
              <div className="flex flex-col gap-4">
                <div className="rounded-[22px] oneui-subsurface p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-title text-[15px] font-bold oneui-text-primary">
                        Wearable Vitals (Health Connect)
                      </h3>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        {currentDay.wearableDeviceName
                          ? `Synced from ${currentDay.wearableDeviceName}`
                          : 'No device connected — values are never invented'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await connectHealthConnect();
                        if (!res.opened) {
                          const sync = await syncHealthConnect();
                          setHcFeedback(
                            sync.message ||
                              res.error ||
                              'Connect a band or smartwatch in Health Connect.'
                          );
                        }
                      }}
                      className="pebble-spring px-3.5 py-2 rounded-full text-white font-label text-[12px] font-semibold bg-[#FF5A79] shrink-0"
                    >
                      Connect
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="rounded-[16px] oneui-card p-3">
                      <span className="font-label text-[10px] oneui-text-secondary">
                        Heart Rate
                      </span>
                      <p className="font-mono text-[16px] font-bold oneui-text-primary tabular-nums mt-0.5">
                        {currentDay.heartRateBpm !== null
                          ? `${currentDay.heartRateBpm} bpm`
                          : '--'}
                      </p>
                    </div>
                    <div className="rounded-[16px] oneui-card p-3">
                      <span className="font-label text-[10px] oneui-text-secondary">
                        Resting HR
                      </span>
                      <p className="font-mono text-[16px] font-bold oneui-text-primary tabular-nums mt-0.5">
                        {currentDay.restingHeartRateBpm != null
                          ? `${currentDay.restingHeartRateBpm} bpm`
                          : '--'}
                      </p>
                    </div>
                    <div className="rounded-[16px] oneui-card p-3">
                      <span className="font-label text-[10px] oneui-text-secondary">
                        HRV
                      </span>
                      <p className="font-mono text-[16px] font-bold oneui-text-primary tabular-nums mt-0.5">
                        {currentDay.hrvMs !== null ? `${currentDay.hrvMs} ms` : '--'}
                      </p>
                    </div>
                    <div className="rounded-[16px] oneui-card p-3">
                      <span className="font-label text-[10px] oneui-text-secondary">
                        SpO2
                      </span>
                      <p className="font-mono text-[16px] font-bold oneui-text-primary tabular-nums mt-0.5">
                        {currentDay.spo2Pct !== null
                          ? `${currentDay.spo2Pct}%`
                          : '--'}
                      </p>
                    </div>
                  </div>
                  {hcFeedback && (
                    <p className="font-body text-[12px] oneui-text-secondary">
                      {hcFeedback}
                    </p>
                  )}
                </div>

                {/* BMI Calculator */}
                <div className="rounded-[22px] oneui-subsurface p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Body Mass Index (BMI)
                    </span>
                    <p className="font-mono text-[22px] font-bold oneui-text-primary tabular-nums">
                      {bmi.value}{' '}
                      <span className="font-title text-[13px] font-semibold text-[#25C77A]">
                        {bmi.category}
                      </span>
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Based on {profile.heightCm} cm ·{' '}
                      {formatWeight(profile.weightKg, settings.units.weight)}
                    </p>
                  </div>
                  <span className="material-symbols-rounded text-[28px] text-[#32B5F9]">
                    monitor_weight
                  </span>
                </div>

                {/* Weight Log & Chart */}
                <div className="rounded-[22px] oneui-subsurface p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-[14px] font-bold oneui-text-primary">
                      Weight Log
                    </h3>
                    <span className="font-mono text-[12px] oneui-text-secondary">
                      Current: {formatWeight(profile.weightKg, settings.units.weight)}
                    </span>
                  </div>

                  {weightHistory.length >= 2 && (
                    <svg viewBox="0 0 260 72" className="w-full h-18">
                      {(() => {
                        const pts = weightHistory.slice(-12);
                        const minW = Math.min(...pts.map((p) => p.weightKg)) - 1;
                        const maxW = Math.max(...pts.map((p) => p.weightKg)) + 1;
                        const span = Math.max(2, maxW - minW);
                        const coords = pts
                          .map((p, idx) => {
                            const x = (idx / Math.max(1, pts.length - 1)) * 244 + 8;
                            const y = 62 - ((p.weightKg - minW) / span) * 50;
                            return `${x},${y}`;
                          })
                          .join(' ');
                        return (
                          <polyline
                            fill="none"
                            stroke="var(--accent-primary)"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={coords}
                          />
                        );
                      })()}
                    </svg>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (isWhitespaceOnly(newWeightInput)) return;
                      const val = Number(newWeightInput);
                      if (!Number.isFinite(val) || val < 20 || val > 650) return;
                      const kg = settings.units.weight === 'lb' ? val / 2.20462 : val;
                      addWeightEntry(kg);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="number"
                      min={20}
                      max={650}
                      step="0.1"
                      value={newWeightInput}
                      onChange={(e) => setNewWeightInput(e.target.value)}
                      className="flex-1 rounded-[16px] oneui-card px-3.5 py-2.5 font-mono text-[14px] oneui-text-primary focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="pebble-spring liquid-cta px-4 rounded-full text-white font-label text-[12px] font-semibold"
                    >
                      Log ({settings.units.weight})
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* 4. WATER SHEET */}
            {activeSheet === 'water' && (
              <div className="flex flex-col gap-4">
                <div className="rounded-[22px] oneui-subsurface p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[22px] font-bold text-[#32B5F9] tabular-nums">
                      {formatWater(currentDay.waterMl, settings.units.water)}
                    </span>
                    <span className="font-label text-[12px] oneui-text-secondary">
                      Goal {formatWater(targets.waterMl, settings.units.water)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full oneui-card overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#32B5F9] transition-[width] duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((currentDay.waterMl / targets.waterMl) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[150, 250, 500].map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => logWater(ml)}
                      className="pebble-spring min-h-[46px] rounded-[18px] oneui-subsurface font-mono text-[13px] font-semibold oneui-text-primary"
                    >
                      +{formatWater(ml, settings.units.water)}
                    </button>
                  ))}
                </div>

                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[12px] oneui-text-secondary">
                      Custom amount (ml)
                    </span>
                    <span className="font-mono text-[15px] font-bold oneui-text-primary tabular-nums">
                      {customWater} ml
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={1000}
                    step={25}
                    value={customWater}
                    onChange={(e) => setCustomWater(Number(e.target.value))}
                    className="w-full accent-[#32B5F9]"
                  />
                  <button
                    type="button"
                    onClick={() => logWater(customWater)}
                    className="pebble-spring min-h-[46px] rounded-full bg-[#0284C7] text-white font-label text-[13px] font-semibold"
                  >
                    Add Custom Water
                  </button>
                </div>

                <div className="rounded-[20px] oneui-subsurface p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Water Reminders
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Every {settings.notifications.waterIntervalHours} hours via Android notifications
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateNotifications({
                        waterEnabled: !settings.notifications.waterEnabled,
                      })
                    }
                    className="pebble-spring px-4 py-2 rounded-full font-label text-[12px] font-semibold text-white"
                    style={{
                      backgroundColor: settings.notifications.waterEnabled
                        ? '#25C77A'
                        : 'var(--accent-primary)',
                    }}
                  >
                    {settings.notifications.waterEnabled ? 'On' : 'Enable'}
                  </button>
                </div>
              </div>
            )}

            {/* 5. NUTRITION SHEET */}
            {activeSheet === 'nutrition' && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Calories Logged
                    </span>
                    <p className="font-mono text-[19px] font-bold text-[#FF7A45] tabular-nums mt-0.5">
                      {currentDay.calories.toLocaleString()} kcal
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Goal {targets.calories.toLocaleString()} kcal
                    </p>
                  </div>
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Protein Logged
                    </span>
                    <p className="font-mono text-[19px] font-bold text-[#25C77A] tabular-nums mt-0.5">
                      {currentDay.proteinG} g
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Goal {targets.proteinG} g
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {MEAL_PRESETS.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => logFuel(m.kcal, m.protein)}
                      className="pebble-spring rounded-[18px] oneui-subsurface p-3 text-left"
                    >
                      <p className="font-title text-[13px] font-semibold oneui-text-primary truncate">
                        {m.label}
                      </p>
                      <p className="font-mono text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
                        +{m.kcal} kcal · +{m.protein}g P
                      </p>
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (isWhitespaceOnly(customMealKcal)) return;
                    const kcal = Number(customMealKcal);
                    const prot = Number(customMealProtein);
                    if (!Number.isFinite(kcal) || kcal <= 0) return;
                    logFuel(kcal, Number.isFinite(prot) && prot >= 0 ? prot : 0);
                  }}
                  className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-3"
                >
                  <p className="font-title text-[14px] font-semibold oneui-text-primary">
                    Custom Meal Entry
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-[11px] oneui-text-secondary">
                        Calories (kcal)
                      </span>
                      <input
                        type="number"
                        min={10}
                        max={3000}
                        value={customMealKcal}
                        onChange={(e) => setCustomMealKcal(e.target.value)}
                        className="rounded-[14px] oneui-card px-3 py-2 font-mono text-[14px] oneui-text-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-[11px] oneui-text-secondary">
                        Protein (g)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={customMealProtein}
                        onChange={(e) => setCustomMealProtein(e.target.value)}
                        className="rounded-[14px] oneui-card px-3 py-2 font-mono text-[14px] oneui-text-primary"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="pebble-spring min-h-[44px] rounded-full bg-[#FF7A45] text-white font-label text-[13px] font-semibold"
                  >
                    Log Meal
                  </button>
                </form>
              </div>
            )}

            {/* 6. ACHIEVEMENTS SHEET */}
            {activeSheet === 'achievements' && (
              <div className="flex flex-col gap-3.5">
                <div className="rounded-[20px] oneui-subsurface p-4 flex items-center justify-between gap-3">
                  <div className="shrink-0">
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Active Streak
                    </p>
                    <p className="font-mono text-[22px] font-bold text-[#FACC15] tabular-nums whitespace-nowrap">
                      {streakDays} days
                    </p>
                  </div>
                  <p className="font-label text-[12px] oneui-text-secondary text-right leading-snug max-w-[58%]">
                    Confetti celebrates each unlocked milestone
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {BADGE_CATALOG.map((b) => {
                    const earned = unlockedBadges.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`rounded-[20px] oneui-subsurface p-3.5 flex flex-col gap-1.5 border ${
                          earned ? 'border-[var(--glass-border)]' : 'border-transparent opacity-60'
                        }`}
                      >
                        <span
                          className="w-9 h-9 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: earned
                              ? `color-mix(in srgb, ${b.color} 22%, transparent)`
                              : 'var(--bg-card)',
                          }}
                        >
                          <span
                            className="material-symbols-rounded text-[19px]"
                            style={{ color: earned ? b.color : 'var(--text-secondary)' }}
                          >
                            {b.icon}
                          </span>
                        </span>
                        <p className="font-title text-[13px] font-bold oneui-text-primary">
                          {b.title}
                        </p>
                        <p className="font-body text-[11px] oneui-text-secondary leading-snug">
                          {b.desc}
                        </p>
                        <span
                          className="font-label text-[10px] font-semibold mt-auto"
                          style={{ color: earned ? '#25C77A' : 'var(--text-secondary)' }}
                        >
                          {earned ? 'Unlocked' : 'Locked'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. REPORTS & CSV EXPORT SHEET */}
            {activeSheet === 'reports' && (
              <div className="flex flex-col gap-4">
                <div className="flex rounded-full oneui-subsurface p-1">
                  {(['week', 'month'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReportRange(r)}
                      className={`flex-1 py-2 rounded-full font-label text-[12px] font-semibold ${
                        reportRange === r ? 'liquid-cta text-white' : 'oneui-text-secondary'
                      }`}
                    >
                      {r === 'week' ? 'Weekly (7 Days)' : 'Monthly (30 Days)'}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Total Steps
                    </span>
                    <p className="font-mono text-[19px] font-bold oneui-text-primary tabular-nums">
                      {totalReportSteps.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Total Distance
                    </span>
                    <p className="font-mono text-[19px] font-bold oneui-text-primary tabular-nums">
                      {formatDistance(totalReportDist, settings.units.distance)}
                    </p>
                  </div>
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Avg Sleep
                    </span>
                    <p className="font-mono text-[19px] font-bold oneui-text-primary tabular-nums">
                      {avgReportSleepMins > 0
                        ? formatSleepMinutes(avgReportSleepMins)
                        : '--'}
                    </p>
                  </div>
                  <div className="rounded-[20px] oneui-subsurface p-3.5">
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Workouts Completed
                    </span>
                    <p className="font-mono text-[19px] font-bold oneui-text-primary tabular-nums">
                      {totalWorkoutsCount}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="pebble-spring liquid-cta min-h-[48px] rounded-full text-white font-label text-[13px] font-semibold flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-rounded text-[19px]">download</span>
                  <span>Export Full 30-Day CSV</span>
                </button>
              </div>
            )}

            {/* 8. PERMISSIONS STATUS SHEET */}
            {activeSheet === 'permissions' && (
              <div className="flex flex-col gap-3">
                <div className="rounded-[22px] oneui-subsurface divide-y oneui-divider overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-[14px] font-semibold oneui-text-primary">
                        Activity Recognition (Steps)
                      </p>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        Android TYPE_STEP_COUNTER hardware sensor
                      </p>
                    </div>
                    <StatusPill status={permissionMatrix.activityRecognition} />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-[14px] font-semibold oneui-text-primary">
                        GPS Location
                      </p>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        Walk, Run, and Cycle distance &amp; pace
                      </p>
                    </div>
                    <StatusPill status={permissionMatrix.location} />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-[14px] font-semibold oneui-text-primary">
                        Notifications
                      </p>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        Step service &amp; hydration / bedtime alerts
                      </p>
                    </div>
                    <StatusPill status={permissionMatrix.notifications} />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-[14px] font-semibold oneui-text-primary">
                        Health Connect
                      </p>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        Reads HR, HRV, SpO2 &amp; sleep from wearables
                      </p>
                    </div>
                    <StatusPill status={permissionMatrix.healthConnect} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void enableMotionSensors()}
                    className="pebble-spring min-h-[46px] rounded-full text-white font-label text-[12px] font-semibold"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Request Sensor Access
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAppSettings()}
                    className="pebble-spring min-h-[46px] rounded-full oneui-subsurface oneui-text-primary font-label text-[12px] font-semibold"
                  >
                    Android Settings
                  </button>
                </div>
              </div>
            )}

            {/* 9. GOOGLE HEALTH CONNECT PAGE */}
            {activeSheet === 'google_health' && (() => {
              const isLight = effectiveTheme === 'light';
              const mint = isLight ? '#059669' : '#66DA8E';
              const sky = isLight ? '#0284C7' : '#70C2FF';
              const amber = isLight ? '#D97706' : '#ECC164';
              const peach = isLight ? '#C2410C' : '#EC9A6A';
              const status = buildHealthConnectStatus({
                isNative: sensorCapabilities.isNative,
                permissionState: permissionMatrix.healthConnect,
                syncing: healthConnectSnapshot.syncing,
                lastError: healthConnectSnapshot.lastError,
                lastSyncAt:
                  healthConnectSnapshot.lastSuccessfulSyncAt || currentDay.lastWearableSyncAt,
                wearableDeviceName:
                  healthConnectSnapshot.lastSourceName || currentDay.wearableDeviceName,
              });
              const toneColor =
                status.tone === 'mint'
                  ? mint
                  : status.tone === 'sky'
                  ? sky
                  : status.tone === 'amber'
                  ? amber
                  : status.tone === 'peach'
                  ? peach
                  : isLight
                  ? '#475569'
                  : '#94A3B8';
              const badgeIcon = healthConnectSnapshot.syncing
                ? 'sync'
                : status.kind === 'synced'
                ? 'verified'
                : status.kind === 'needs_permission'
                ? 'admin_panel_settings'
                : status.kind === 'error'
                ? 'sync_problem'
                : 'health_and_safety';
              const recordTotal = totalSyncedRecordCount(healthConnectSnapshot.lastRecordCounts);
              const metrics = [
                {
                  id: 'steps',
                  icon: 'directions_walk',
                  color: mint,
                  label: 'Steps & Distance',
                  mode: 'Read',
                  value: `${currentDay.stepsCount.toLocaleString()} · ${formatDistance(
                    currentDay.sensorDistanceKm,
                    settings.units.distance
                  )}`,
                  sub: 'Deduped daily totals',
                },
                {
                  id: 'sleep',
                  icon: 'bedtime',
                  color: isLight ? '#6D28D9' : '#A7B4F8',
                  label: 'Sleep Duration',
                  mode: 'Read',
                  value:
                    currentDay.sleepMins > 0
                      ? formatSleepMinutes(currentDay.sleepMins)
                      : '--',
                  sub:
                    currentDay.sleepSource === 'manual'
                      ? 'Manual entry kept'
                      : currentDay.sleepSource === 'health_connect'
                      ? 'From wearable'
                      : 'Merged sleep sessions',
                },
                {
                  id: 'hr',
                  icon: 'favorite',
                  color: peach,
                  label: 'Heart Rate',
                  mode: 'Read',
                  value: `${currentDay.heartRateBpm ?? '--'} / ${
                    currentDay.restingHeartRateBpm ?? '--'
                  } bpm`,
                  sub: 'Latest & resting (24h)',
                },
                {
                  id: 'vitals',
                  icon: 'spo2',
                  color: sky,
                  label: 'HRV, SpO2 & Burn',
                  mode: 'Read',
                  value: `${currentDay.hrvMs != null ? `${currentDay.hrvMs} ms` : '--'} · ${
                    currentDay.spo2Pct != null ? `${currentDay.spo2Pct}%` : '--'
                  } · ${
                    currentDay.hcActiveCaloriesKcal != null
                      ? `${currentDay.hcActiveCaloriesKcal} kcal`
                      : '--'
                  }`,
                  sub: 'Wearable recovery stats',
                },
                {
                  id: 'hydration',
                  icon: 'water_drop',
                  color: sky,
                  label: 'Hydration',
                  mode: 'Read & Write',
                  value: formatWater(currentDay.waterMl, settings.units.water),
                  sub: 'Two-way water sync',
                },
                {
                  id: 'weight',
                  icon: 'monitor_weight',
                  color: amber,
                  label: 'Body Weight',
                  mode: 'Read & Write',
                  value: formatWeight(profile.weightKg, settings.units.weight),
                  sub: 'Two-way weight sync',
                },
              ];

              return (
                <div className="flex flex-col gap-4">
                  {/* Status Hero Card */}
                  <div
                    className="rounded-[26px] p-4 flex flex-col gap-3 border"
                    style={{
                      backgroundColor: 'var(--m3e-surface)',
                      borderColor: `color-mix(in srgb, ${toneColor} 28%, var(--m3e-border))`,
                      backgroundImage: isLight
                        ? undefined
                        : `linear-gradient(150deg, color-mix(in srgb, ${toneColor} 8%, transparent) 0%, transparent 62%)`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <M3ExpressiveBadge
                          icon={badgeIcon}
                          color={toneColor}
                          size={52}
                          filled={!healthConnectSnapshot.syncing}
                          spin={healthConnectSnapshot.syncing}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-title text-[16px] font-bold oneui-text-primary leading-tight">
                              {status.headline}
                            </p>
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold leading-none whitespace-nowrap"
                              style={{
                                backgroundColor: `color-mix(in srgb, ${toneColor} 15%, transparent)`,
                                color: toneColor,
                              }}
                            >
                              {status.badgeLabel}
                            </span>
                          </div>
                          <p className="font-label text-[12px] oneui-text-secondary mt-1 leading-snug">
                            {status.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    {healthConnectSnapshot.syncing && (
                      <M3WavyProgress indeterminate color={toneColor} height={14} />
                    )}

                    {(recordTotal > 0 || healthConnectSnapshot.lastSuccessfulSyncAt) && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)] text-[11px] oneui-text-secondary font-mono tabular-nums">
                        <span>
                          {recordTotal > 0
                            ? `${recordTotal} records scanned`
                            : 'Ready to sync'}
                        </span>
                        <span>
                          {formatRelativeSyncTime(
                            healthConnectSnapshot.lastSuccessfulSyncAt ||
                              currentDay.lastWearableSyncAt
                          )}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Two-Way Metrics Segmented Group */}
                  <div className="flex flex-col gap-1.5">
                    <span className="ios-micro-label oneui-text-secondary px-1">
                      Synced Metrics
                    </span>
                    <div className="m3e-group">
                      {metrics.map((m) => (
                        <div
                          key={m.id}
                          className="m3e-item m3e-auto-item px-3.5 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `color-mix(in srgb, ${m.color} 14%, transparent)`,
                                color: m.color,
                              }}
                              aria-hidden="true"
                            >
                              <span className="material-symbols-rounded text-[19px]">
                                {m.icon}
                              </span>
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-[13.5px] font-semibold oneui-text-primary truncate">
                                  {m.label}
                                </p>
                                <span className="text-[10px] font-semibold oneui-text-secondary whitespace-nowrap">
                                  {m.mode}
                                </span>
                              </div>
                              <p className="text-[11px] oneui-text-secondary truncate mt-0.5">
                                {m.sub}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[12px] font-semibold oneui-text-primary tabular-nums text-right shrink-0">
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Permissions Diagnostics (Android native only when populated) */}
                  {(healthConnectSnapshot.grantedPermissions.length > 0 ||
                    healthConnectSnapshot.missingPermissions.length > 0) && (
                    <div className="rounded-[20px] oneui-subsurface p-3.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ios-micro-label oneui-text-secondary">
                          Permission Coverage
                        </span>
                        <span className="font-mono text-[11px] font-semibold oneui-text-primary tabular-nums">
                          {healthConnectSnapshot.grantedPermissions.length} /{' '}
                          {healthConnectSnapshot.grantedPermissions.length +
                            healthConnectSnapshot.missingPermissions.length}
                        </span>
                      </div>
                      {healthConnectSnapshot.missingPermissions.length > 0 && (
                        <p className="text-[11.5px] oneui-text-secondary leading-relaxed">
                          Missing:{' '}
                          {healthConnectSnapshot.missingPermissions
                            .slice(0, 5)
                            .map(formatPermissionLabel)
                            .join(', ')}
                          {healthConnectSnapshot.missingPermissions.length > 5
                            ? ` +${healthConnectSnapshot.missingPermissions.length - 5} more`
                            : ''}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Honest Inline Feedback */}
                  {(hcFeedback || healthConnectSnapshot.message) && (
                    <p className="font-body text-[12px] oneui-text-secondary text-center px-2">
                      {hcFeedback || healthConnectSnapshot.message}
                    </p>
                  )}

                  {/* Primary Action Buttons */}
                  {sensorCapabilities.isNative ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await connectHealthConnect();
                          setHcFeedback(
                            res.opened
                              ? 'Health Connect permissions opened.'
                              : res.error || 'Health Connect requires Android 14+ APK.'
                          );
                        }}
                        className="m3e-stadium-btn pebble-spring min-h-[48px] rounded-full oneui-subsurface oneui-text-primary font-label text-[12.5px] font-semibold cursor-pointer"
                      >
                        Manage Access
                      </button>
                      <button
                        type="button"
                        disabled={healthConnectSnapshot.syncing}
                        onClick={async () => {
                          const sync = await syncHealthConnect();
                          setHcFeedback(sync.message || 'Sync finished.');
                        }}
                        className="m3e-stadium-btn pebble-spring min-h-[48px] rounded-full font-label text-[12.5px] font-semibold cursor-pointer disabled:opacity-60"
                        style={{
                          backgroundColor: mint,
                          color: isLight ? '#FFFFFF' : '#06140D',
                        }}
                      >
                        {healthConnectSnapshot.syncing ? 'Syncing...' : 'Sync Records Now'}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5">
                      <button
                        type="button"
                        onClick={() => void openAppSettings()}
                        disabled
                        className="m3e-stadium-btn min-h-[46px] rounded-full oneui-subsurface oneui-text-secondary font-label text-[12.5px] font-semibold opacity-75 cursor-not-allowed"
                      >
                        Available in Zestia Health Android APK
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 10. CUSTOMIZE HOME & APPEARANCE SHEET */}
            {activeSheet === 'customize_home' && (
              <div className="flex flex-col gap-4">
                {/* Curated Accent Plates + Quick Reset */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ios-micro-label oneui-text-secondary">
                      Accent Palette
                    </span>
                    <button
                      type="button"
                      onClick={resetAppearanceDefaults}
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--accent-soft)' }}
                    >
                      Reset Default Glass
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {CURATED_ACCENT_PLATES.map((plate) => {
                      const active = !settings.customAccentHex && settings.colorPlate === plate.id;
                      return (
                        <button
                          key={plate.id}
                          type="button"
                          onClick={() => updateColorPlate(plate.id)}
                          aria-pressed={active}
                          className={`pebble-spring rounded-[14px] p-2.5 flex items-center gap-2.5 text-left border ${
                            active
                              ? 'ios-glass-card border-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] bg-transparent'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-full shrink-0 border border-white/35 flex items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${plate.primary}, ${plate.secondary})`,
                            }}
                          >
                            {active && (
                              <span className="material-symbols-rounded text-[15px] text-white">
                                check
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="text-[12px] font-bold oneui-text-primary block truncate">
                              {plate.name}
                            </span>
                            <span className="text-[10px] oneui-text-secondary block truncate">
                              {plate.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Theme Mode */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-2">
                  <span className="ios-micro-label oneui-text-secondary whitespace-nowrap">
                    Theme Mode
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'dark', label: 'Dark Obsidian' },
                        { id: 'amoled', label: 'Pure OLED' },
                        { id: 'light', label: 'Frosted Light' },
                        { id: 'auto', label: 'Auto' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateTheme(mode.id)}
                        className={`pebble-spring px-2.5 py-2 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                          settings.theme === mode.id
                            ? 'liquid-cta text-white'
                            : 'ios-glass-card oneui-text-secondary'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Liquid Glass Intensity & Specular Edge */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-3">
                  <span className="ios-micro-label oneui-text-secondary">
                    Liquid Glass Intensity &amp; Edge
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SPECULAR_PRESET_OPTIONS.map((spec) => (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => updateSpecularPreset(spec.id)}
                        className={`pebble-spring py-2 rounded-full text-[11px] font-semibold ${
                          settings.specularPreset === spec.id
                            ? 'liquid-cta text-white'
                            : 'ios-glass-card oneui-text-secondary'
                        }`}
                      >
                        {spec.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="oneui-text-secondary">Backdrop Blur</span>
                      <span className="font-bold tabular-nums">{settings.glassBlurPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={settings.glassBlurPx}
                      onChange={(e) => updateGlassBlur(Number(e.target.value))}
                      className="ios-slider w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="oneui-text-secondary">Surface Opacity</span>
                      <span className="font-bold tabular-nums">{settings.glassOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={95}
                      value={settings.glassOpacity}
                      onChange={(e) => updateGlassOpacity(Number(e.target.value))}
                      className="ios-slider w-full"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {SURFACE_EFFECT_OPTIONS.map((fx) => {
                      const active = settings.surfaceEffect === fx.id;
                      return (
                        <button
                          key={fx.id}
                          type="button"
                          onClick={() => updateSurfaceEffect(fx.id)}
                          aria-pressed={active}
                          className={`pebble-spring rounded-[14px] px-3 py-2 text-left border ${
                            active
                              ? 'liquid-cta text-white border-white/35'
                              : 'ios-glass-card oneui-text-primary border-[var(--border-hairline)]'
                          }`}
                        >
                          <span className="text-[12px] font-bold block whitespace-nowrap">
                            {fx.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t oneui-divider flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[12px] font-bold oneui-text-primary block">
                        Ambient Mesh Canvas
                      </span>
                      <span className="text-[10px] oneui-text-secondary block">
                        Subtle animated atmospheric backdrop
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.ambientGlow}
                      aria-label="Toggle ambient mesh canvas"
                      onClick={() => toggleAmbientGlow(!settings.ambientGlow)}
                      className={`pebble-spring w-[50px] h-[28px] rounded-full p-[3px] flex items-center transition-colors shrink-0 ${
                        settings.ambientGlow ? 'bg-[#30D158] shadow-sm' : 'oneui-subsurface'
                      }`}
                    >
                      <span
                        className={`block w-[22px] h-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          settings.ambientGlow ? 'translate-x-[22px]' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Card Radius Style + Font Scale */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-[20px] oneui-subsurface p-3.5 flex flex-col gap-2">
                    <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                      Card Corner Style
                    </span>
                    <div className="flex rounded-full oneui-card p-0.5">
                      {CARD_STYLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateCardStyle(opt.id)}
                          className={`flex-1 py-1.5 rounded-full font-label text-[11px] font-semibold ${
                            settings.cardStyle === opt.id
                              ? 'liquid-cta text-white'
                              : 'oneui-text-secondary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[20px] oneui-subsurface p-3.5 flex flex-col gap-2">
                    <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                      Font Scale
                    </span>
                    <div className="flex rounded-full oneui-card p-0.5">
                      {FONT_SCALE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateFontScale(opt.id)}
                          className={`flex-1 py-1.5 rounded-full font-label text-[11px] font-semibold ${
                            settings.fontScale === opt.id
                              ? 'liquid-cta text-white'
                              : 'oneui-text-secondary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Water Preset */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                    Quick Water Tap
                  </span>
                  <div className="flex gap-1.5">
                    {([150, 250, 330, 500] as const).map((ml) => (
                      <button
                        key={ml}
                        type="button"
                        onClick={() => updateQuickWaterMl(ml)}
                        className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold ${
                          settings.quickWaterMl === ml
                            ? 'text-white'
                            : 'oneui-card oneui-text-secondary'
                        }`}
                        style={
                          settings.quickWaterMl === ml
                            ? { backgroundColor: '#0284C7' }
                            : undefined
                        }
                      >
                        {ml}ml
                      </button>
                    ))}
                  </div>
                </div>

                {/* Home Cards Order & Visibility */}
                <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-title text-[13px] font-bold oneui-text-primary">
                      Home Cards Order
                    </span>
                    <button
                      type="button"
                      onClick={resetHomeLayout}
                      className="font-label text-[11px] font-semibold"
                      style={{ color: 'var(--accent-soft)' }}
                    >
                      Reset Default
                    </button>
                  </div>

                  {settings.homeCards.map((card, index) => (
                    <div
                      key={card.id}
                      className="rounded-[14px] oneui-card px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span
                        className={`font-label text-[12px] font-semibold ${
                          card.visible ? 'oneui-text-primary' : 'oneui-text-secondary opacity-60'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveHomeCard(card.id, 'up')}
                          aria-label={`Move ${card.label} up`}
                          className="w-7 h-7 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30"
                        >
                          <span className="material-symbols-rounded text-[16px]">
                            arrow_upward
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={index === settings.homeCards.length - 1}
                          onClick={() => moveHomeCard(card.id, 'down')}
                          aria-label={`Move ${card.label} down`}
                          className="w-7 h-7 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30"
                        >
                          <span className="material-symbols-rounded text-[16px]">
                            arrow_downward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHomeCard(card.id)}
                          className={`px-2.5 py-1 rounded-full font-label text-[11px] font-semibold ml-1 ${
                            card.visible
                              ? 'liquid-cta text-white'
                              : 'oneui-subsurface oneui-text-secondary'
                          }`}
                        >
                          {card.visible ? 'Shown' : 'Hidden'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
    </M3ExpressivePage>
  );
}
