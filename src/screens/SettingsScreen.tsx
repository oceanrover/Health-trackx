import React, { useRef, useState } from 'react';
import { useHealth } from '../hooks/useHealth';
import type { AccentTheme, GenderOption, ThemeMode } from '../types/health';
import { formatWater, formatWeight } from '../utils/healthMath';

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'amoled', label: 'AMOLED' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

const ACCENT_OPTIONS: { id: AccentTheme; label: string; hex: string }[] = [
  { id: 'blue', label: 'Blue', hex: '#0381FE' },
  { id: 'green', label: 'Green', hex: '#12B76A' },
  { id: 'purple', label: 'Purple', hex: '#7C5CFF' },
  { id: 'coral', label: 'Coral', hex: '#F56630' },
];

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Non-binary' },
  { id: 'prefer_not_to_say', label: 'Private' },
];

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="font-label text-[12px] font-semibold uppercase tracking-wider oneui-text-secondary px-2 mt-2">
      {title}
    </h2>
  );
}

export function SettingsScreen() {
  const {
    profile,
    targets,
    settings,
    currentDay,
    deviceSnapshot,
    permissionMatrix,
    updateProfile,
    updateTargets,
    updateUnits,
    updateTheme,
    updateAccent,
    updateNotifications,
    toggleBackgroundStepService,
    connectHealthConnect,
    syncHealthConnect,
    refreshDeviceAndPermissions,
    setActiveSheet,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useHealth();

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [hcMessage, setHcMessage] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aether-health-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDataMessage('JSON backup downloaded.');
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const res = await importBackupJson(reader.result);
        setDataMessage(res.ok ? 'Backup restored cleanly.' : res.error || 'Restore failed.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 1. PROFILE */}
      <SectionTitle title="Profile" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              aria-label="Upload profile photo"
              className="pebble-spring relative w-14 h-14 rounded-full overflow-hidden oneui-subsurface flex items-center justify-center shrink-0"
            >
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="font-headline text-[18px] font-bold"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  {profile.initials}
                </span>
              )}
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                maxLength={36}
                aria-label="Full name"
                className="w-full bg-transparent font-title text-[16px] font-bold oneui-text-primary focus:outline-none border-b border-transparent focus:border-[var(--accent-primary)]"
              />
              <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                Tap avatar to change photo
              </p>
            </div>
          </div>
          {profile.photoDataUrl && (
            <button
              type="button"
              onClick={() => updateProfile({ photoDataUrl: null })}
              className="font-label text-[11px] oneui-text-secondary hover:oneui-text-primary px-2 py-1"
            >
              Remove
            </button>
          )}
        </div>

        <div className="p-4 grid grid-cols-3 gap-2">
          <label className="rounded-[16px] oneui-subsurface p-2.5 flex flex-col gap-0.5">
            <span className="font-label text-[10px] oneui-text-secondary">Height (cm)</span>
            <input
              type="number"
              min={100}
              max={235}
              value={profile.heightCm}
              onChange={(e) =>
                updateProfile({ heightCm: Math.max(100, Number(e.target.value) || 170) })
              }
              className="w-full bg-transparent font-mono text-[15px] font-bold oneui-text-primary focus:outline-none tabular-nums"
            />
          </label>

          <label className="rounded-[16px] oneui-subsurface p-2.5 flex flex-col gap-0.5">
            <span className="font-label text-[10px] oneui-text-secondary">
              Weight ({settings.units.weight})
            </span>
            <p className="font-mono text-[15px] font-bold oneui-text-primary tabular-nums">
              {formatWeight(profile.weightKg, settings.units.weight).replace(/ (kg|lb)$/, '')}
            </p>
          </label>

          <label className="rounded-[16px] oneui-subsurface p-2.5 flex flex-col gap-0.5">
            <span className="font-label text-[10px] oneui-text-secondary">Age</span>
            <input
              type="number"
              min={12}
              max={105}
              value={profile.age}
              onChange={(e) =>
                updateProfile({ age: Math.max(12, Number(e.target.value) || 25) })
              }
              className="w-full bg-transparent font-mono text-[15px] font-bold oneui-text-primary focus:outline-none tabular-nums"
            />
          </label>
        </div>

        <div className="p-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="font-label text-[13px] oneui-text-primary">Gender calibration</span>
          <div className="flex flex-wrap gap-1.5">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => updateProfile({ gender: g.id })}
                className={`px-3 py-1.5 rounded-full font-label text-[11px] font-semibold ${
                  profile.gender === g.id
                    ? 'text-white'
                    : 'oneui-subsurface oneui-text-secondary'
                }`}
                style={
                  profile.gender === g.id
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. DAILY GOALS */}
      <SectionTitle title="Daily Goals" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">Steps</p>
            <p className="font-mono text-[12px] text-[#25C77A] tabular-nums">
              {targets.steps.toLocaleString()} steps
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateTargets({ steps: targets.steps - 1000 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => updateTargets({ steps: targets.steps + 1000 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">Water</p>
            <p className="font-mono text-[12px] text-[#32B5F9] tabular-nums">
              {formatWater(targets.waterMl, settings.units.water)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateTargets({ waterMl: targets.waterMl - 250 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => updateTargets({ waterMl: targets.waterMl + 250 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">Sleep</p>
            <p className="font-mono text-[12px] text-[#8B7CFF] tabular-nums">
              {targets.sleepHrs.toFixed(1)} hrs
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateTargets({ sleepHrs: targets.sleepHrs - 0.5 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => updateTargets({ sleepHrs: targets.sleepHrs + 0.5 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Calorie Intake Target
            </p>
            <p className="font-mono text-[12px] text-[#FF7A45] tabular-nums">
              {targets.calories.toLocaleString()} kcal · {targets.proteinG}g protein
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateTargets({ calories: targets.calories - 100 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => updateTargets({ calories: targets.calories + 100 })}
              className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>
      </section>

      {/* 3. UNITS */}
      <SectionTitle title="Units" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="font-title text-[14px] font-semibold oneui-text-primary">
            Distance
          </span>
          <div className="flex rounded-full oneui-subsurface p-0.5">
            {(['km', 'mi'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => updateUnits({ distance: u })}
                className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold ${
                  settings.units.distance === u ? 'text-white' : 'oneui-text-secondary'
                }`}
                style={
                  settings.units.distance === u
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="font-title text-[14px] font-semibold oneui-text-primary">
            Weight
          </span>
          <div className="flex rounded-full oneui-subsurface p-0.5">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => updateUnits({ weight: u })}
                className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold ${
                  settings.units.weight === u ? 'text-white' : 'oneui-text-secondary'
                }`}
                style={
                  settings.units.weight === u
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="font-title text-[14px] font-semibold oneui-text-primary">
            Water
          </span>
          <div className="flex rounded-full oneui-subsurface p-0.5">
            {(['ml', 'oz'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => updateUnits({ water: u })}
                className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold ${
                  settings.units.water === u ? 'text-white' : 'oneui-text-secondary'
                }`}
                style={
                  settings.units.water === u
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. NOTIFICATIONS & REMINDERS */}
      <SectionTitle title="Notifications & Reminders" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Water Reminder
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              Every {settings.notifications.waterIntervalHours} hours
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={settings.notifications.waterIntervalHours}
              onChange={(e) =>
                updateNotifications({ waterIntervalHours: Number(e.target.value) })
              }
              aria-label="Water reminder interval"
              className="rounded-full oneui-subsurface px-2.5 py-1.5 font-mono text-[12px] oneui-text-primary"
            >
              <option value={1}>1h</option>
              <option value={2}>2h</option>
              <option value={3}>3h</option>
              <option value={4}>4h</option>
            </select>
            <button
              type="button"
              onClick={() =>
                updateNotifications({
                  waterEnabled: !settings.notifications.waterEnabled,
                })
              }
              className="pebble-spring px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold text-white"
              style={{
                backgroundColor: settings.notifications.waterEnabled
                  ? '#25C77A'
                  : 'var(--bg-elevated)',
                color: settings.notifications.waterEnabled ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {settings.notifications.waterEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Smart Bedtime Alert
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              Daily wind-down notification
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={settings.notifications.bedtimeTime}
              onChange={(e) => updateNotifications({ bedtimeTime: e.target.value })}
              aria-label="Bedtime reminder time"
              className="rounded-full oneui-subsurface px-2.5 py-1.5 font-mono text-[12px] oneui-text-primary"
            />
            <button
              type="button"
              onClick={() =>
                updateNotifications({
                  bedtimeEnabled: !settings.notifications.bedtimeEnabled,
                })
              }
              className="pebble-spring px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold"
              style={{
                backgroundColor: settings.notifications.bedtimeEnabled
                  ? '#25C77A'
                  : 'var(--bg-elevated)',
                color: settings.notifications.bedtimeEnabled
                  ? '#fff'
                  : 'var(--text-secondary)',
              }}
            >
              {settings.notifications.bedtimeEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Inactivity Move Alert
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              Gentle nudge every 3 hours
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateNotifications({
                inactivityEnabled: !settings.notifications.inactivityEnabled,
              })
            }
            className="pebble-spring px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold"
            style={{
              backgroundColor: settings.notifications.inactivityEnabled
                ? '#25C77A'
                : 'var(--bg-elevated)',
              color: settings.notifications.inactivityEnabled
                ? '#fff'
                : 'var(--text-secondary)',
            }}
          >
            {settings.notifications.inactivityEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* 5. THEME & ACCENT */}
      <SectionTitle title="Theme & Appearance" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between gap-2">
          <span className="font-title text-[14px] font-semibold oneui-text-primary">
            Surface Theme
          </span>
          <div className="flex rounded-full oneui-subsurface p-0.5">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => updateTheme(t.id)}
                className={`px-3 py-1.5 rounded-full font-label text-[11px] font-semibold ${
                  settings.theme === t.id ? 'text-white' : 'oneui-text-secondary'
                }`}
                style={
                  settings.theme === t.id
                    ? { backgroundColor: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-2">
          <span className="font-title text-[14px] font-semibold oneui-text-primary">
            Accent Color
          </span>
          <div className="flex items-center gap-2">
            {ACCENT_OPTIONS.map((a) => {
              const active = settings.accent === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => updateAccent(a.id)}
                  aria-label={`${a.label} accent`}
                  className="pebble-spring w-8 h-8 rounded-full flex items-center justify-center border-2"
                  style={{
                    backgroundColor: a.hex,
                    borderColor: active ? '#FFFFFF' : 'transparent',
                  }}
                >
                  {active && (
                    <span className="material-symbols-rounded text-[16px] text-white">
                      check
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CONNECTED DEVICES, SENSORS & PERMISSIONS */}
      <SectionTitle title="Devices, Health Connect & Permissions" />
      <section className="oneui-card rounded-[26px] divide-y oneui-divider overflow-hidden">
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Background Step Service
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              Counts Android steps when app is closed
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              void toggleBackgroundStepService(!settings.backgroundStepService)
            }
            className="pebble-spring px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold"
            style={{
              backgroundColor: settings.backgroundStepService
                ? '#25C77A'
                : 'var(--bg-elevated)',
              color: settings.backgroundStepService ? '#fff' : 'var(--text-secondary)',
            }}
          >
            {settings.backgroundStepService ? 'Running' : 'Start'}
          </button>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Health Connect Wearable
            </p>
            <p className="font-label text-[11px] oneui-text-secondary truncate">
              {currentDay.wearableDeviceName
                ? `Connected: ${currentDay.wearableDeviceName}`
                : hcMessage || 'No device connected (HR / HRV / SpO2)'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const res = await connectHealthConnect();
                if (!res.opened && res.error) setHcMessage(res.error);
              }}
              className="pebble-spring px-3 py-1.5 rounded-full text-white font-label text-[12px] font-semibold"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Connect
            </button>
            <button
              type="button"
              onClick={async () => {
                const s = await syncHealthConnect();
                setHcMessage(s.message || (s.connected ? 'Synced' : 'No data found'));
              }}
              className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[12px] oneui-text-primary"
            >
              Sync
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            void refreshDeviceAndPermissions();
            setActiveSheet('permissions');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90"
        >
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Permissions Status
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              Activity: {permissionMatrix.activityRecognition} · GPS:{' '}
              {permissionMatrix.location}
            </p>
          </div>
          <span className="material-symbols-rounded text-[20px] oneui-text-secondary">
            chevron_right
          </span>
        </button>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-[14px] font-semibold oneui-text-primary">
              Device &amp; Battery
            </p>
            <p className="font-label text-[11px] oneui-text-secondary">
              {deviceSnapshot.manufacturer} {deviceSnapshot.model} ({deviceSnapshot.operatingSystem}{' '}
              {deviceSnapshot.osVersion})
            </p>
          </div>
          <span className="font-mono text-[13px] font-semibold oneui-text-primary tabular-nums">
            {deviceSnapshot.batteryLevelPct !== null
              ? `${deviceSnapshot.batteryLevelPct}%${
                  deviceSnapshot.isCharging ? ' ⚡' : ''
                }`
              : '--'}
          </span>
        </div>
      </section>

      {/* 7. DATA BACKUP, RESTORE & RESET */}
      <SectionTitle title="Data & Backup" />
      <section className="oneui-card rounded-[26px] p-4 flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="pebble-spring min-h-[44px] rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary"
          >
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="pebble-spring min-h-[44px] rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary"
          >
            Restore JSON
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreJson}
            className="hidden"
          />
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="pebble-spring min-h-[44px] rounded-full oneui-subsurface font-label text-[12px] font-semibold text-[#EF4444]"
          >
            Reset All Data
          </button>
        ) : (
          <div className="rounded-[18px] oneui-subsurface p-3 flex items-center justify-between gap-2">
            <span className="font-label text-[12px] text-[#EF4444] font-semibold">
              Erase all local logs?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-full oneui-card font-label text-[11px] oneui-text-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  void resetAllData();
                }}
                className="px-3 py-1.5 rounded-full bg-[#EF4444] text-white font-label text-[11px] font-semibold"
              >
                Confirm Erase
              </button>
            </div>
          </div>
        )}

        {dataMessage && (
          <p className="font-body text-[12px] oneui-text-secondary text-center">
            {dataMessage}
          </p>
        )}
      </section>

      {/* 8. ABOUT & PRIVACY */}
      <SectionTitle title="About" />
      <section className="oneui-card rounded-[26px] p-4 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="font-title text-[14px] font-bold oneui-text-primary">
            Aether Health
          </span>
          <span className="font-mono text-[12px] oneui-text-secondary">v2.0.0</span>
        </div>
        <p className="font-body text-[12px] oneui-text-secondary leading-relaxed">
          All steps, GPS routes, sleep estimates, body logs, and Health Connect vitals
          stay strictly on your device in offline storage. Zero analytics servers or
          fabricated numbers.
        </p>
      </section>
    </div>
  );
}
