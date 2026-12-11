import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import type {
  AccentTheme,
  CardStyleMode,
  FontScaleMode,
  GenderOption,
  ThemeMode,
} from '../types/health';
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
  { id: 'teal', label: 'Teal', hex: '#0D9488' },
  { id: 'amber', label: 'Amber', hex: '#D97706' },
];

const CARD_STYLE_OPTIONS: { id: CardStyleMode; label: string }[] = [
  { id: 'pillowy', label: 'Pillowy' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'compact', label: 'Compact' },
];

const FONT_SCALE_OPTIONS: { id: FontScaleMode; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
];

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Non-binary' },
  { id: 'prefer_not_to_say', label: 'Private' },
];

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="font-label text-[12px] font-semibold uppercase tracking-wider oneui-text-secondary px-2 mt-3 mb-1.5">
      {title}
    </h2>
  );
}

export function SettingsScreen() {
  const {
    profile,
    targets,
    settings,
    unlockedBadges,
    weightHistory,
    authUser,
    authReady,
    cloudSyncing,
    cloudError,
    lastCloudSyncAt,
    signInGoogle,
    signOutAccount,
    syncNowToCloud,
    updateProfile,
    updateTargets,
    updateUnits,
    updateTheme,
    updateAccent,
    updateCardStyle,
    updateFontScale,
    toggleAmbientGlow,
    updateQuickWaterMl,
    updateWeekStart,
    toggleAutoCloudSync,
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

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'settings'>('profile');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [hcMessage, setHcMessage] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authCancelled, setAuthCancelled] = useState(false);
  const {
    currentVersion,
    checking: checkingUpdate,
    statusMessage: updateStatusMessage,
    checkNow,
  } = useAppUpdater();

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
      {/* Segmented Sub-Tab Switcher */}
      <div className="p-1 rounded-[22px] oneui-card flex items-center gap-1 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveSubTab('profile')}
          className={`pebble-spring flex-1 py-2.5 rounded-[18px] font-label text-[13px] font-bold transition-all ${
            activeSubTab === 'profile'
              ? 'text-white shadow-md'
              : 'oneui-text-secondary hover:oneui-text-primary'
          }`}
          style={
            activeSubTab === 'profile'
              ? { backgroundColor: 'var(--accent-primary)', boxShadow: '0 6px 16px var(--accent-glow)' }
              : undefined
          }
        >
          Profile & Cloud
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('settings')}
          className={`pebble-spring flex-1 py-2.5 rounded-[18px] font-label text-[13px] font-bold transition-all ${
            activeSubTab === 'settings'
              ? 'text-white shadow-md'
              : 'oneui-text-secondary hover:oneui-text-primary'
          }`}
          style={
            activeSubTab === 'settings'
              ? { backgroundColor: 'var(--accent-primary)', boxShadow: '0 6px 16px var(--accent-glow)' }
              : undefined
          }
        >
          App Settings
        </button>
      </div>

      {activeSubTab === 'profile' ? (
        <motion.div
          key="subtab-profile"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-3"
        >
          {/* GOOGLE ACCOUNT & CLOUD SYNC */}
          <SectionTitle title="Google Account & Cloud Sync" />
          <RevealOnScroll>
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              {!authReady ? (
                <div className="p-4 font-label text-[12px] oneui-text-secondary">
                  Checking Google sign-in session...
                </div>
              ) : authUser ? (
                <>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {authUser.photoURL ? (
                        <img
                          src={authUser.photoURL}
                          alt={authUser.displayName || 'Google User'}
                          className="w-11 h-11 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center font-headline text-[15px] font-bold text-white shrink-0"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          {profile.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-title text-[14px] font-bold oneui-text-primary truncate">
                          {authUser.displayName || profile.name}
                        </p>
                        <p className="font-label text-[11px] oneui-text-secondary truncate">
                          {authUser.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void signOutAccount()}
                      className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold oneui-text-primary shrink-0"
                    >
                      Sign Out
                    </button>
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title text-[13px] font-semibold oneui-text-primary">
                        Automatic Cloud Backup
                      </p>
                      <p className="font-label text-[11px] oneui-text-secondary">
                        {lastCloudSyncAt
                          ? `Last synced at ${lastCloudSyncAt}`
                          : 'Syncs profile, daily logs & weight to Firestore'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cloudSyncing}
                        onClick={() => void syncNowToCloud()}
                        className="pebble-spring px-3 py-1.5 rounded-full text-white font-label text-[11px] font-semibold disabled:opacity-60"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        {cloudSyncing ? 'Syncing...' : 'Sync Now'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAutoCloudSync(!settings.autoCloudSync)}
                        className="pebble-spring px-3 py-1.5 rounded-full font-label text-[11px] font-semibold"
                        style={{
                          backgroundColor: settings.autoCloudSync
                            ? '#25C77A'
                            : 'var(--bg-elevated)',
                          color: settings.autoCloudSync ? '#fff' : 'var(--text-secondary)',
                        }}
                      >
                        {settings.autoCloudSync ? 'Auto' : 'Manual'}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-[14px] font-bold oneui-text-primary">
                      Sync with Google Account
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                      Optional cloud backup &amp; cross-device sync for daily metrics and weight logs
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      setAuthBusy(true);
                      setAuthCancelled(false);
                      const res = await signInGoogle();
                      if (!res.ok) {
                        setAuthCancelled(Boolean(res.cancelled));
                      }
                      setAuthBusy(false);
                    }}
                    className="pebble-spring px-4 py-2 rounded-full text-white font-label text-[12px] font-semibold flex items-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span className="material-symbols-rounded text-[16px]">login</span>
                    <span>{authBusy ? 'Connecting...' : 'Continue with Google'}</span>
                  </button>
                </div>
              )}

              {cloudError && (
                <div
                  className="mx-4 mb-3.5 rounded-[14px] px-3 py-2.5 flex items-start gap-2"
                  style={{
                    backgroundColor: authCancelled
                      ? 'color-mix(in srgb, #F59E0B 12%, transparent)'
                      : 'color-mix(in srgb, #EF4444 12%, transparent)',
                  }}
                >
                  <span
                    className={`material-symbols-rounded text-[17px] shrink-0 mt-0.5 ${
                      authCancelled ? 'text-[#F59E0B]' : 'text-[#EF4444]'
                    }`}
                  >
                    {authCancelled ? 'info' : 'error'}
                  </span>
                  <p className="font-body text-[12px] oneui-text-primary leading-relaxed">
                    {cloudError}
                  </p>
                </div>
              )}
            </section>
          </RevealOnScroll>

          {/* PERSONAL PROFILE */}
          <SectionTitle title="Personal Details" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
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

          {/* DAILY TARGETS */}
          <SectionTitle title="Daily Targets" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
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
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTargets({ steps: targets.steps + 1000 })}
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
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
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTargets({ waterMl: targets.waterMl + 250 })}
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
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
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTargets({ sleepHrs: targets.sleepHrs + 0.5 })}
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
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
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTargets({ calories: targets.calories + 100 })}
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </section>

          {/* BADGES & STATS SUMMARY */}
          <SectionTitle title="Achievements & Summary" />
          <section className="oneui-card p-4 flex items-center justify-between">
            <div>
              <p className="font-title text-[15px] font-bold oneui-text-primary">
                {unlockedBadges.length} Badges Unlocked
              </p>
              <p className="font-label text-[12px] oneui-text-secondary mt-0.5">
                Keep walking and logging to earn more wellness streaks
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSheet('achievements')}
              className="pebble-spring px-4 py-2 rounded-full text-white font-label text-[12px] font-semibold"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              View Badges
            </button>
          </section>
        </motion.div>
      ) : (
        <motion.div
          key="subtab-settings"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-3"
        >
          {/* APPEARANCE */}
          <SectionTitle title="Appearance & Theme" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="font-title text-[14px] font-semibold oneui-text-primary">
                Theme Mode
              </span>
              <div className="flex rounded-full oneui-subsurface p-0.5">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateTheme(t.id)}
                    className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold ${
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

            <div className="px-4 py-3.5 flex items-center justify-between flex-wrap gap-3">
              <span className="font-title text-[14px] font-semibold oneui-text-primary">
                Accent Color
              </span>
              <div className="flex items-center gap-2">
                {ACCENT_OPTIONS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    title={acc.label}
                    onClick={() => updateAccent(acc.id)}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      settings.accent === acc.id ? 'scale-125 ring-2 ring-white' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: acc.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="font-title text-[14px] font-semibold oneui-text-primary">
                Card Radius
              </span>
              <div className="flex rounded-full oneui-subsurface p-0.5">
                {CARD_STYLE_OPTIONS.map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => updateCardStyle(cs.id)}
                    className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold ${
                      settings.cardStyle === cs.id ? 'text-white' : 'oneui-text-secondary'
                    }`}
                    style={
                      settings.cardStyle === cs.id
                        ? { backgroundColor: 'var(--accent-primary)' }
                        : undefined
                    }
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Ambient Glow
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Subtle background accent gradient
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleAmbientGlow(!settings.ambientGlow)}
                className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                  settings.ambientGlow ? 'bg-[var(--accent-primary)]' : 'oneui-subsurface'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.ambientGlow ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* UNITS */}
          <SectionTitle title="Measurement Units" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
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

          {/* NOTIFICATIONS & REMINDERS */}
          <SectionTitle title="Notifications & Reminders" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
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
                  className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                    settings.notifications.waterEnabled
                      ? 'bg-[var(--accent-primary)]'
                      : 'oneui-subsurface'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      settings.notifications.waterEnabled
                        ? 'translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Bedtime Reminder
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Wind down notice at {settings.notifications.bedtimeTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateNotifications({
                    bedtimeEnabled: !settings.notifications.bedtimeEnabled,
                  })
                }
                className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                  settings.notifications.bedtimeEnabled
                    ? 'bg-[var(--accent-primary)]'
                    : 'oneui-subsurface'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.notifications.bedtimeEnabled
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* HARDWARE SENSORS & HEALTH CONNECT */}
          <SectionTitle title="Hardware Sensors & Health" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Background Step Service
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Keep counting steps when app is closed
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleBackgroundStepService(!settings.backgroundStepService)}
                className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                  settings.backgroundStepService ? 'bg-[var(--accent-primary)]' : 'oneui-subsurface'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.backgroundStepService ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Google Health Connect
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Sync wearables, heart rate, SpO2 &amp; sleep
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await connectHealthConnect();
                    if (!res.opened && res.error) setHcMessage(res.error);
                    else setHcMessage('Health Connect permissions opened.');
                  }}
                  className="pebble-spring px-3.5 py-1.5 rounded-full text-white font-label text-[11px] font-semibold whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Permissions
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const summary = await syncHealthConnect();
                    setHcMessage(summary.message ?? null);
                  }}
                  className="pebble-spring px-3.5 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold oneui-text-primary whitespace-nowrap shrink-0"
                >
                  Sync Vitals
                </button>
              </div>
            </div>
            {hcMessage && (
              <div className="px-4 py-2 font-label text-[11px] text-[#32B5F9]">
                {hcMessage}
              </div>
            )}
          </section>

          {/* BACKUP & DATA */}
          <SectionTitle title="Data & Backup" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Export JSON Backup
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Save all health logs and profile locally
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="pebble-spring px-3.5 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold oneui-text-primary"
              >
                Export
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Restore from JSON
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Import previously saved backup file
                </p>
              </div>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="pebble-spring px-3.5 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold oneui-text-primary"
              >
                Restore
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json"
                onChange={handleRestoreJson}
                className="hidden"
              />
            </div>

            {dataMessage && (
              <div className="px-4 py-2 font-label text-[11px] text-[#25C77A]">
                {dataMessage}
              </div>
            )}

            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold text-[#FF7A45]">
                  Factory Reset All Data
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Wipes local storage and restarts onboarding
                </p>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void resetAllData()}
                    className="pebble-spring px-3 py-1.5 rounded-full bg-[#FF7A45] text-white font-label text-[11px] font-semibold"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="pebble-spring px-3.5 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold text-[#FF7A45]"
                >
                  Reset
                </button>
              )}
            </div>
          </section>

          {/* ABOUT & UPDATES */}
          <SectionTitle title="About & In-App Updates" />
          <section className="oneui-card divide-y oneui-divider overflow-hidden">
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[14px] font-semibold oneui-text-primary">
                  Aether Health
                </p>
                <p className="font-label text-[11px] oneui-text-secondary">
                  Version {currentVersion} · Hardware Sensor &amp; Cloud Wellness
                </p>
              </div>
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={() => void checkNow({ force: true })}
                className="pebble-spring px-3.5 py-1.5 rounded-full text-white font-label text-[11px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {checkingUpdate ? 'Checking...' : 'Check for Updates'}
              </button>
            </div>
            {updateStatusMessage && (
              <div className="px-4 py-2.5 flex flex-col gap-1.5">
                <p className="font-label text-[11px] oneui-text-secondary leading-relaxed">
                  {updateStatusMessage}
                </p>
                <a
                  href="https://github.com/oceanrover/Health-trackx/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-label text-[11px] font-semibold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <span>Open GitHub Releases</span>
                  <span className="material-symbols-rounded text-[14px]">open_in_new</span>
                </a>
              </div>
            )}
          </section>
        </motion.div>
      )}
    </div>
  );
}
