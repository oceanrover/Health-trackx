import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CustomFirebaseSheet } from '../components/CustomFirebaseSheet';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import { extractSha1Fingerprint } from '../services/firebase/authErrors';
import { formatBytes, formatRelativeTime } from '../services/updater/appUpdater';
import type {
  AccentTheme,
  CardStyleMode,
  GenderOption,
  ThemeMode,
} from '../types/health';
import { calculateBmi, formatWater, formatWeight } from '../utils/healthMath';

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'amoled', label: 'AMOLED' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

const ACCENT_OPTIONS: { id: AccentTheme; label: string; hex: string }[] = [
  { id: 'blue', label: 'Blue', hex: '#0A84FF' },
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

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Non-binary' },
  { id: 'prefer_not_to_say', label: 'Private' },
];

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="font-label text-[12px] font-semibold oneui-text-secondary px-1 mt-2 mb-1.5">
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
    authUser,
    authReady,
    cloudSyncing,
    cloudError,
    lastCloudSyncAt,
    activeFirebaseSummary,
    signInGoogle,
    signOutAccount,
    syncNowToCloud,
    updateProfile,
    updateTargets,
    updateUnits,
    updateTheme,
    updateAccent,
    updateCardStyle,
    toggleAmbientGlow,
    toggleAutoCloudSync,
    updateNotifications,
    toggleBackgroundStepService,
    connectHealthConnect,
    syncHealthConnect,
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
  const [copiedSha1, setCopiedSha1] = useState(false);
  const [firebaseSheetOpen, setFirebaseSheetOpen] = useState(false);

  const {
    currentVersion,
    currentBuild,
    checking: checkingUpdate,
    statusMessage: updateStatusMessage,
    availableRelease,
    lastCheckedAt,
    autoCheckOnLaunch,
    toggleAutoCheckOnLaunch,
    openUpdateSheet,
    checkNow,
  } = useAppUpdater();

  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const parsedCloudError = useMemo(() => extractSha1Fingerprint(cloudError), [cloudError]);

  const handleCopySha1 = async () => {
    if (!parsedCloudError.sha1) return;
    try {
      await navigator.clipboard?.writeText(parsedCloudError.sha1);
      setCopiedSha1(true);
      window.setTimeout(() => setCopiedSha1(false), 2000);
    } catch {
      // Clipboard unavailable in restricted WebView
    }
  };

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
    <div className="flex flex-col gap-3.5">
      {/* Clean Segmented Sub-Tab Switcher */}
      <div className="p-1 rounded-[18px] oneui-card grid grid-cols-2 gap-1 max-w-md w-full">
        <button
          type="button"
          onClick={() => setActiveSubTab('profile')}
          className={`pebble-spring min-h-[42px] rounded-[14px] font-label text-[13px] font-semibold transition-colors whitespace-nowrap ${
            activeSubTab === 'profile'
              ? 'text-white'
              : 'oneui-text-secondary hover:oneui-text-primary'
          }`}
          style={
            activeSubTab === 'profile'
              ? {
                  backgroundColor: 'var(--accent-primary)',
                  boxShadow: '0 4px 12px var(--accent-glow)',
                }
              : undefined
          }
        >
          Profile &amp; Cloud
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('settings')}
          className={`pebble-spring min-h-[42px] rounded-[14px] font-label text-[13px] font-semibold transition-colors whitespace-nowrap ${
            activeSubTab === 'settings'
              ? 'text-white'
              : 'oneui-text-secondary hover:oneui-text-primary'
          }`}
          style={
            activeSubTab === 'settings'
              ? {
                  backgroundColor: 'var(--accent-primary)',
                  boxShadow: '0 4px 12px var(--accent-glow)',
                }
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
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Cloud + Personal Details */}
          <div className="lg:col-span-6 flex flex-col gap-3">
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
                            referrerPolicy="no-referrer"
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
                        className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary shrink-0 whitespace-nowrap"
                      >
                        Sign Out
                      </button>
                    </div>

                    <div className="px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap">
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
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={cloudSyncing}
                          onClick={() => void syncNowToCloud()}
                          className="pebble-spring min-h-[38px] px-3.5 rounded-full text-white font-label text-[12px] font-semibold disabled:opacity-60 whitespace-nowrap"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          {cloudSyncing ? 'Syncing...' : 'Sync Now'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAutoCloudSync(!settings.autoCloudSync)}
                          className="pebble-spring min-h-[38px] px-3.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap"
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
                      <p className="font-label text-[11px] oneui-text-secondary mt-0.5 leading-relaxed">
                        Optional cloud backup &amp; cross-device sync for daily metrics and weight logs
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={async () => {
                        setAuthBusy(true);
                        setAuthCancelled(false);
                        setCopiedSha1(false);
                        const res = await signInGoogle();
                        if (!res.ok) {
                          setAuthCancelled(Boolean(res.cancelled));
                        }
                        setAuthBusy(false);
                      }}
                      className="pebble-spring min-h-[42px] px-4 rounded-full text-white font-label text-[12px] font-semibold flex items-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-60"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      <span className="material-symbols-rounded text-[16px]">login</span>
                      <span>{authBusy ? 'Connecting...' : 'Continue with Google'}</span>
                    </button>
                  </div>
                )}

                {cloudError && (
                  <div
                    role="alert"
                    className="p-3.5 flex flex-col gap-2 min-w-0 overflow-hidden"
                    style={{
                      backgroundColor: authCancelled
                        ? 'color-mix(in srgb, #F59E0B 10%, transparent)'
                        : 'color-mix(in srgb, #EF4444 10%, transparent)',
                    }}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-rounded text-[17px] shrink-0 mt-0.5 ${
                          authCancelled ? 'text-[#F59E0B]' : 'text-[#EF4444]'
                        }`}
                      >
                        {authCancelled ? 'info' : 'error'}
                      </span>
                      <p className="font-body text-[12px] oneui-text-primary leading-relaxed min-w-0 flex-1 break-words">
                        {parsedCloudError.summary}
                      </p>
                    </div>

                    {parsedCloudError.sha1 && (
                      <div className="rounded-[12px] oneui-subsurface px-3 py-2 flex items-center justify-between gap-2 min-w-0">
                        <code className="font-mono text-[11px] oneui-text-primary break-all min-w-0 flex-1 select-all">
                          {parsedCloudError.sha1}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopySha1()}
                          className="pebble-spring shrink-0 px-2.5 py-1 rounded-full oneui-card font-label text-[11px] font-semibold oneui-text-primary whitespace-nowrap"
                        >
                          {copiedSha1 ? 'Copied' : 'Copy SHA-1'}
                        </button>
                      </div>
                    )}

                    {!authCancelled && (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="font-label text-[11px] oneui-text-secondary truncate">
                          Project: <span className="font-mono">{activeFirebaseSummary.projectId}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setFirebaseSheetOpen(true)}
                          className="pebble-spring shrink-0 px-3 py-1 rounded-full oneui-subsurface font-label text-[11px] font-semibold whitespace-nowrap"
                          style={{ color: 'var(--accent-soft)' }}
                        >
                          Configure Firebase
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-label text-[12px] font-semibold oneui-text-primary">
                      Firebase Project
                    </p>
                    <p className="font-mono text-[11px] oneui-text-secondary truncate">
                      {activeFirebaseSummary.projectId} ·{' '}
                      {activeFirebaseSummary.isCustom ? 'Custom config' : 'AI Studio default'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFirebaseSheetOpen(true)}
                    className="pebble-spring min-h-[36px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
                    style={{ color: 'var(--accent-soft)' }}
                  >
                    Configure
                  </button>
                </div>
              </section>
            </RevealOnScroll>

            <CustomFirebaseSheet
              open={firebaseSheetOpen}
              onClose={() => setFirebaseSheetOpen(false)}
              fallbackSha1={parsedCloudError.sha1}
            />

            <SectionTitle title="Personal Details" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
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
                    <p className="font-label text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
                      BMI {bmi.value} ({bmi.category}) · Tap avatar to update photo
                    </p>
                  </div>
                </div>
                {profile.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateProfile({ photoDataUrl: null })}
                    className="font-label text-[12px] oneui-text-secondary hover:oneui-text-primary px-2 py-1 shrink-0"
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* Hairline-divided 3-column body metrics (zero nested boxes) */}
              <div className="grid grid-cols-3 divide-x oneui-divider">
                <label className="p-3.5 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] oneui-text-secondary">Height (cm)</span>
                  <input
                    type="number"
                    min={100}
                    max={235}
                    value={profile.heightCm}
                    onChange={(e) =>
                      updateProfile({ heightCm: Math.max(100, Number(e.target.value) || 170) })
                    }
                    className="w-full bg-transparent font-mono text-[16px] font-bold oneui-text-primary focus:outline-none tabular-nums"
                  />
                </label>

                <div className="p-3.5 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] oneui-text-secondary">
                    Weight ({settings.units.weight})
                  </span>
                  <p className="font-mono text-[16px] font-bold oneui-text-primary tabular-nums">
                    {formatWeight(profile.weightKg, settings.units.weight).replace(/ (kg|lb)$/, '')}
                  </p>
                </div>

                <label className="p-3.5 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] oneui-text-secondary">Age</span>
                  <input
                    type="number"
                    min={12}
                    max={105}
                    value={profile.age}
                    onChange={(e) =>
                      updateProfile({ age: Math.max(12, Number(e.target.value) || 25) })
                    }
                    className="w-full bg-transparent font-mono text-[16px] font-bold oneui-text-primary focus:outline-none tabular-nums"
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
                      className={`min-h-[34px] px-3 rounded-full font-label text-[11px] font-semibold whitespace-nowrap ${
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
          </div>

          {/* Right Column: Daily Targets & Achievements */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Daily Targets" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <TargetStepperRow
                title="Steps"
                value={`${targets.steps.toLocaleString()} steps`}
                valueColor="#25C77A"
                onDecrease={() => updateTargets({ steps: targets.steps - 1000 })}
                onIncrease={() => updateTargets({ steps: targets.steps + 1000 })}
              />
              <TargetStepperRow
                title="Water"
                value={formatWater(targets.waterMl, settings.units.water)}
                valueColor="#32B5F9"
                onDecrease={() => updateTargets({ waterMl: targets.waterMl - 250 })}
                onIncrease={() => updateTargets({ waterMl: targets.waterMl + 250 })}
              />
              <TargetStepperRow
                title="Sleep"
                value={`${targets.sleepHrs.toFixed(1)} hrs`}
                valueColor="#8B7CFF"
                onDecrease={() => updateTargets({ sleepHrs: targets.sleepHrs - 0.5 })}
                onIncrease={() => updateTargets({ sleepHrs: targets.sleepHrs + 0.5 })}
              />
              <TargetStepperRow
                title="Calorie Intake Target"
                value={`${targets.calories.toLocaleString()} kcal · ${targets.proteinG}g protein`}
                valueColor="#FF7A45"
                onDecrease={() => updateTargets({ calories: targets.calories - 100 })}
                onIncrease={() => updateTargets({ calories: targets.calories + 100 })}
              />
            </section>

            <SectionTitle title="Achievements & Summary" />
            <section className="oneui-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-[15px] font-bold oneui-text-primary">
                  {unlockedBadges.length} Badges Unlocked
                </p>
                <p className="font-label text-[12px] oneui-text-secondary mt-0.5">
                  Keep walking and logging to earn wellness streaks
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('achievements')}
                className="pebble-spring min-h-[40px] px-4 rounded-full text-white font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                View Badges
              </button>
            </section>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="subtab-settings"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Appearance, Units, Reminders */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Appearance & Theme" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                <span className="font-title text-[14px] font-semibold oneui-text-primary">
                  Theme Mode
                </span>
                <div className="flex rounded-full oneui-subsurface p-0.5">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateTheme(t.id)}
                      className={`min-h-[34px] px-3.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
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
                <div className="flex items-center gap-2.5">
                  {ACCENT_OPTIONS.map((acc) => {
                    const active = settings.accent === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        title={acc.label}
                        aria-label={`Accent ${acc.label}`}
                        onClick={() => updateAccent(acc.id)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          active ? 'scale-115 ring-2 ring-offset-2 ring-[var(--text-primary)]' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: acc.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                <span className="font-title text-[14px] font-semibold oneui-text-primary">
                  Card Radius
                </span>
                <div className="flex rounded-full oneui-subsurface p-0.5">
                  {CARD_STYLE_OPTIONS.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      onClick={() => updateCardStyle(cs.id)}
                      className={`min-h-[34px] px-3 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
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

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-title text-[14px] font-semibold oneui-text-primary">
                    Ambient Glow
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary">
                    Subtle radial canvas highlight
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.ambientGlow}
                  label="Toggle ambient glow"
                  onToggle={() => toggleAmbientGlow(!settings.ambientGlow)}
                />
              </div>
            </section>

            <SectionTitle title="Measurement Units" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <UnitToggleRow
                label="Distance"
                options={['km', 'mi'] as const}
                active={settings.units.distance}
                onSelect={(u) => updateUnits({ distance: u })}
              />
              <UnitToggleRow
                label="Weight"
                options={['kg', 'lb'] as const}
                active={settings.units.weight}
                onSelect={(u) => updateUnits({ weight: u })}
              />
              <UnitToggleRow
                label="Water"
                options={['ml', 'oz'] as const}
                active={settings.units.water}
                onSelect={(u) => updateUnits({ water: u })}
              />
            </section>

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
                  <ToggleSwitch
                    checked={settings.notifications.waterEnabled}
                    label="Toggle water reminder"
                    onToggle={() =>
                      updateNotifications({ waterEnabled: !settings.notifications.waterEnabled })
                    }
                  />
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
                <ToggleSwitch
                  checked={settings.notifications.bedtimeEnabled}
                  label="Toggle bedtime reminder"
                  onToggle={() =>
                    updateNotifications({ bedtimeEnabled: !settings.notifications.bedtimeEnabled })
                  }
                />
              </div>
            </section>
          </div>

          {/* Right Column: Hardware, Data, Updates */}
          <div className="lg:col-span-6 flex flex-col gap-3">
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
                <ToggleSwitch
                  checked={settings.backgroundStepService}
                  label="Toggle background step service"
                  onToggle={() => void toggleBackgroundStepService(!settings.backgroundStepService)}
                />
              </div>

              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-title text-[14px] font-semibold oneui-text-primary">
                    Google Health Connect
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary">
                    Sync wearables, heart rate, SpO2 &amp; sleep
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await connectHealthConnect();
                      if (!res.opened && res.error) setHcMessage(res.error);
                      else setHcMessage('Health Connect permissions opened.');
                    }}
                    className="pebble-spring min-h-[38px] px-3.5 rounded-full text-white font-label text-[12px] font-semibold whitespace-nowrap"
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
                    className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary whitespace-nowrap"
                  >
                    Sync Vitals
                  </button>
                </div>
              </div>
              {hcMessage && (
                <div className="px-4 py-2.5 font-label text-[11px] text-[#32B5F9] break-words">
                  {hcMessage}
                </div>
              )}
            </section>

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
                  className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary whitespace-nowrap shrink-0"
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
                  className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary whitespace-nowrap shrink-0"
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
                <div className="px-4 py-2.5 font-label text-[12px] text-[#25C77A]">
                  {dataMessage}
                </div>
              )}

              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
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
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full bg-[#FF7A45] text-white font-label text-[12px] font-semibold whitespace-nowrap"
                    >
                      Confirm Wipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-semibold whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface font-label text-[12px] font-semibold text-[#FF7A45] whitespace-nowrap shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            </section>

            <SectionTitle title="About & In-App Updates" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden relative">
              {/* Animated ambient glow when update available */}
              {availableRelease && (
                <div
                  className="absolute -top-16 -right-16 w-36 h-36 rounded-full blur-2xl opacity-20 pointer-events-none animate-pulse"
                  style={{ backgroundColor: 'var(--accent-glow)' }}
                  aria-hidden="true"
                />
              )}

              {/* Version & Main Status Row */}
              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-10 h-10 rounded-2xl oneui-subsurface flex items-center justify-center shrink-0 border border-white/5">
                    {checkingUpdate ? (
                      <span className="material-symbols-rounded text-[20px] text-[var(--accent-soft)] animate-spin">
                        progress_activity
                      </span>
                    ) : availableRelease ? (
                      <span className="material-symbols-rounded text-[20px] text-[var(--accent-primary)] animate-bounce">
                        system_update
                      </span>
                    ) : (
                      <span className="material-symbols-rounded text-[20px] text-[#25C77A]">
                        check_circle
                      </span>
                    )}
                    {availableRelease && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[var(--accent-primary)] ring-2 ring-[var(--bg-card)] animate-ping" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-title text-[14px] font-bold oneui-text-primary">
                        Aether Health
                      </p>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full oneui-subsurface text-[var(--accent-soft)] border border-white/5">
                        v{currentVersion}
                      </span>
                      {currentBuild !== 'web' && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full oneui-subsurface oneui-text-secondary">
                          b{currentBuild}
                        </span>
                      )}
                    </div>
                    <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                      {checkingUpdate
                        ? 'Checking GitHub Releases...'
                        : availableRelease
                        ? `Update ${availableRelease.versionTag} ready`
                        : `Up to date · Checked ${formatRelativeTime(lastCheckedAt)}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={() => void checkNow({ force: true })}
                  className="pebble-spring min-h-[40px] px-4 rounded-full text-white font-label text-[12px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 flex items-center gap-1.5 shadow-sm"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span
                    className={`material-symbols-rounded text-[16px] ${
                      checkingUpdate ? 'animate-spin' : ''
                    }`}
                  >
                    refresh
                  </span>
                  <span>{checkingUpdate ? 'Checking...' : 'Check Now'}</span>
                </button>
              </div>

              {/* Highlighted Update Ready Announcement Card */}
              {availableRelease && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ duration: 0.3 }}
                  className="p-4 bg-[var(--bg-elevated)] flex flex-col gap-3 border-l-4"
                  style={{ borderColor: 'var(--accent-primary)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-title text-[13px] font-bold oneui-text-primary">
                          New Release {availableRelease.versionTag}
                        </span>
                        {availableRelease.apkSizeBytes && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full oneui-subsurface oneui-text-secondary">
                            {formatBytes(availableRelease.apkSizeBytes)}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-[11px] oneui-text-secondary mt-1 leading-relaxed">
                        Includes latest performance enhancements, sensor telemetry upgrades, and bug fixes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={openUpdateSheet}
                      className="pebble-spring min-h-[38px] px-4 rounded-full text-white font-label text-[12px] font-bold flex items-center gap-1.5 shadow-sm"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      <span className="material-symbols-rounded text-[16px]">download</span>
                      <span>View &amp; Install Update</span>
                    </button>
                    <a
                      href={availableRelease.releaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-primary flex items-center gap-1.5"
                    >
                      <span>Notes</span>
                      <span className="material-symbols-rounded text-[14px]">open_in_new</span>
                    </a>
                  </div>
                </motion.div>
              )}

              {/* Auto-check on Launch Switch */}
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-title text-[13px] font-semibold oneui-text-primary">
                    Auto-check on Launch
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary mt-0.5 leading-snug">
                    Checks for new GitHub releases automatically when opening the app
                  </p>
                </div>
                <ToggleSwitch
                  checked={autoCheckOnLaunch}
                  label="Toggle auto check for updates"
                  onToggle={() => toggleAutoCheckOnLaunch(!autoCheckOnLaunch)}
                />
              </div>

              {/* Status Message or Manual Release Link */}
              {updateStatusMessage && !availableRelease && (
                <div className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                  <p className="font-label text-[12px] oneui-text-secondary leading-relaxed break-words flex-1 min-w-0">
                    {updateStatusMessage}
                  </p>
                  <a
                    href="https://github.com/oceanrover/Health-trackx/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-label text-[12px] font-semibold shrink-0"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <span>Releases</span>
                    <span className="material-symbols-rounded text-[14px]">open_in_new</span>
                  </a>
                </div>
              )}

              {/* Release Channel Details */}
              <div className="px-4 py-2.5 oneui-subsurface flex items-center justify-between gap-2 text-[10px] font-mono oneui-text-secondary">
                <span>Channel: GitHub Releases</span>
                <a
                  href="https://github.com/oceanrover/Health-trackx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline flex items-center gap-1"
                >
                  <span>oceanrover/Health-trackx</span>
                  <span className="material-symbols-rounded text-[12px]">open_in_new</span>
                </a>
              </div>
            </section>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function TargetStepperRow({
  title,
  value,
  valueColor,
  onDecrease,
  onIncrease,
}: {
  title: string;
  value: string;
  valueColor: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-title text-[14px] font-semibold oneui-text-primary">{title}</p>
        <p className="font-mono text-[12px] tabular-nums mt-0.5" style={{ color: valueColor }}>
          {value}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onDecrease}
          aria-label={`Decrease ${title}`}
          className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center"
        >
          <span className="material-symbols-rounded text-[18px]">remove</span>
        </button>
        <button
          type="button"
          onClick={onIncrease}
          aria-label={`Increase ${title}`}
          className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center"
        >
          <span className="material-symbols-rounded text-[18px]">add</span>
        </button>
      </div>
    </div>
  );
}

function UnitToggleRow<T extends string>({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: readonly T[];
  active: T;
  onSelect: (val: T) => void;
}) {
  return (
    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
      <span className="font-title text-[14px] font-semibold oneui-text-primary">{label}</span>
      <div className="flex rounded-full oneui-subsurface p-0.5">
        {options.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => onSelect(u)}
            className={`min-h-[34px] px-3.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
              active === u ? 'text-white' : 'oneui-text-secondary'
            }`}
            style={active === u ? { backgroundColor: 'var(--accent-primary)' } : undefined}
          >
            {u}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-12 h-7 rounded-full transition-colors relative p-1 shrink-0 ${
        checked ? 'bg-[var(--accent-primary)]' : 'oneui-subsurface'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
