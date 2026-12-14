import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CustomFirebaseSheet } from '../components/CustomFirebaseSheet';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import { extractSha1Fingerprint } from '../services/firebase/authErrors';
import { formatBytes, formatRelativeTime } from '../services/updater/appUpdater';
import type {
  CardStyleMode,
  FontScaleMode,
  GenderOption,
  ThemeMode,
} from '../types/health';
import { calculateBmi, formatWater, formatWeight } from '../utils/healthMath';
import {
  COLOR_COMBINATION_PLATES,
  detectMotionPreset,
  getInteractiveMotionProps,
  getMotionSpring,
  MOTION_PRESET_OPTIONS,
  SURFACE_EFFECT_OPTIONS,
} from '../utils/uiCustomization';

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'amoled', label: 'AMOLED' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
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
    <h2 className="font-label text-[12px] font-semibold oneui-text-secondary px-1 mt-2 mb-1.5">
      {title}
    </h2>
  );
}

function IosRowIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <span
      aria-hidden="true"
      className="ios-plate-icon w-[30px] h-[30px] rounded-[9px] flex items-center justify-center text-white shrink-0 border border-white/25"
      style={{
        background: `linear-gradient(180deg, color-mix(in srgb, #ffffff 18%, ${color}) 0%, ${color} 100%)`,
        boxShadow: '0 3px 10px -3px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.4)',
      }}
    >
      <span className="material-symbols-rounded text-[17px]">{icon}</span>
    </span>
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
    updateColorPlate,
    updateSurfaceEffect,
    updateMotionEffects,
    applyMotionPreset,
    updateCardStyle,
    updateFontScale,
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

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'customize' | 'settings'>('profile');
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
  const activeMotionPreset = detectMotionPreset(settings.motionEffects);
  const testFeelMotion = useMemo(
    () => getInteractiveMotionProps(settings.motionEffects, 'button'),
    [settings.motionEffects]
  );
  const [feelPulseCount, setFeelPulseCount] = useState(0);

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
      {/* iOS Liquid Glass 3-Section Switcher: Profile, Customize UI, App Settings */}
      <div className="p-1.5 rounded-[20px] oneui-card grid grid-cols-3 gap-1 max-w-xl w-full">
        {(
          [
            { id: 'profile', label: 'Profile & Cloud' },
            { id: 'customize', label: 'Customize UI' },
            { id: 'settings', label: 'App Settings' },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`pebble-spring relative min-h-[42px] px-2 rounded-[15px] font-label text-[12px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                active ? 'text-white' : 'oneui-text-secondary hover:oneui-text-primary'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-subtab-pill"
                  transition={getMotionSpring(settings.motionEffects, 'lens')}
                  className="absolute inset-0 rounded-[15px] liquid-cta"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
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
                          className="pebble-spring liquid-cta min-h-[38px] px-3.5 rounded-full text-white font-label text-[12px] font-semibold disabled:opacity-60 whitespace-nowrap"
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
                      className="pebble-spring liquid-cta min-h-[42px] px-4 rounded-full text-white font-label text-[12px] font-semibold flex items-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-60"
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
                          ? 'liquid-cta text-white'
                          : 'oneui-subsurface oneui-text-secondary'
                      }`}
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
                className="pebble-spring liquid-cta min-h-[40px] px-4 rounded-full text-white font-label text-[12px] font-semibold shrink-0 whitespace-nowrap"
              >
                View Badges
              </button>
            </section>
          </div>
        </motion.div>
      ) : activeSubTab === 'customize' ? (
        <motion.div
          key="subtab-customize"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={getMotionSpring(settings.motionEffects, 'default')}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Theme Mode, Colour Plates, Card Radius & Text Size */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Theme & Colour Plates" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="dark_mode" color="#5856D6" />
                  <span className="font-title text-[14px] font-semibold oneui-text-primary whitespace-nowrap">
                    Theme Mode
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:flex rounded-full oneui-subsurface p-0.5">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateTheme(t.id)}
                      className={`pebble-spring min-h-[36px] px-3.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
                        settings.theme === t.id ? 'liquid-cta text-white' : 'oneui-text-secondary'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-4 py-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <IosRowIcon icon="palette" color="var(--accent-primary)" />
                    <div>
                      <span className="font-title text-[14px] font-semibold oneui-text-primary block">
                        Colour Combination Plates
                      </span>
                      <span className="font-label text-[11px] oneui-text-secondary">
                        Coordinated two-tone gradients across rings &amp; controls
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {COLOR_COMBINATION_PLATES.map((plate) => {
                    const active = settings.colorPlate === plate.id;
                    return (
                      <button
                        key={plate.id}
                        type="button"
                        onClick={() => updateColorPlate(plate.id)}
                        aria-pressed={active}
                        className={`pebble-spring rounded-[16px] px-3 py-2.5 flex items-center gap-2.5 text-left border transition-colors ${
                          active
                            ? 'bg-[var(--bg-hover)] border-[var(--glass-border-strong)]'
                            : 'oneui-subsurface border-[var(--border-hairline)] hover:border-[var(--glass-border)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-8 h-8 rounded-[10px] shrink-0 border border-white/35 flex items-center justify-center relative overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${plate.primary} 0%, ${plate.primary} 48%, ${plate.secondary} 52%, ${plate.secondary} 100%)`,
                          }}
                        >
                          {active && (
                            <span className="material-symbols-rounded text-[16px] text-white drop-shadow-sm">
                              check
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="font-title text-[12px] font-bold oneui-text-primary block truncate">
                            {plate.name}
                          </span>
                          <span className="font-label text-[10px] oneui-text-secondary block truncate">
                            {plate.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="rounded_corner" color="#32ADE6" />
                  <span className="font-title text-[14px] font-semibold oneui-text-primary whitespace-nowrap">
                    Card Radius
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:flex rounded-full oneui-subsurface p-0.5">
                  {CARD_STYLE_OPTIONS.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      onClick={() => updateCardStyle(cs.id)}
                      className={`pebble-spring min-h-[36px] px-3 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
                        settings.cardStyle === cs.id ? 'liquid-cta text-white' : 'oneui-text-secondary'
                      }`}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="text_fields" color="#8B5CF6" />
                  <span className="font-title text-[14px] font-semibold oneui-text-primary whitespace-nowrap">
                    Text Size
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:flex rounded-full oneui-subsurface p-0.5">
                  {FONT_SCALE_OPTIONS.map((fs) => (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => updateFontScale(fs.id)}
                      className={`pebble-spring min-h-[36px] px-3 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
                        settings.fontScale === fs.id ? 'liquid-cta text-white' : 'oneui-text-secondary'
                      }`}
                    >
                      {fs.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Surface Materials, Ambient Glow & Motion Effects */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Surface & Visual Effects" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <IosRowIcon icon="water_drop" color="var(--accent-secondary)" />
                  <div>
                    <span className="font-title text-[14px] font-semibold oneui-text-primary block">
                      Glass, Pure Water &amp; Surface Effects
                    </span>
                    <span className="font-label text-[11px] oneui-text-secondary">
                      Optical water meniscus, frost blur, and mirror glass presets
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {SURFACE_EFFECT_OPTIONS.map((fx) => {
                    const active = settings.surfaceEffect === fx.id;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => updateSurfaceEffect(fx.id)}
                        aria-pressed={active}
                        className={`pebble-spring rounded-[16px] p-3 text-left border flex flex-col gap-0.5 transition-colors ${
                          active
                            ? 'liquid-cta text-white border-white/35'
                            : 'oneui-subsurface border-[var(--border-hairline)] oneui-text-primary'
                        }`}
                      >
                        <span className="font-title text-[12px] font-bold whitespace-nowrap">
                          {fx.label}
                        </span>
                        <span
                          className={`font-label text-[10px] leading-snug ${
                            active ? 'text-white/85' : 'oneui-text-secondary'
                          }`}
                        >
                          {fx.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="flare" color="#F59E0B" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Ambient Glow
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Optional soft plate aura in background (off by default)
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.ambientGlow}
                  label="Toggle ambient glow"
                  onToggle={() => toggleAmbientGlow(!settings.ambientGlow)}
                />
              </div>
            </section>

            <SectionTitle title="Motion & Tactile Effects" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] font-semibold oneui-text-secondary">
                    Motion Style Preset
                  </span>
                  <span className="font-label text-[11px] font-semibold" style={{ color: 'var(--accent-soft)' }}>
                    {activeMotionPreset === 'custom'
                      ? 'Custom Mix'
                      : MOTION_PRESET_OPTIONS.find((m) => m.id === activeMotionPreset)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 rounded-full oneui-subsurface p-1">
                  {MOTION_PRESET_OPTIONS.map((preset) => {
                    const active = activeMotionPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyMotionPreset(preset.id)}
                        className={`pebble-spring min-h-[34px] px-1.5 rounded-full font-label text-[11px] font-semibold whitespace-nowrap ${
                          active ? 'liquid-cta text-white' : 'oneui-text-secondary'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="sports_basketball" color="#0A84FF" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Bouncy Physics
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Spring overshoot on tabs, cards &amp; sheets
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.motionEffects.bounce}
                  label="Toggle bouncy physics"
                  onToggle={() =>
                    updateMotionEffects({ bounce: !settings.motionEffects.bounce })
                  }
                />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="open_in_full" color="#10B981" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Stretching Effect
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Elastic squash &amp; stretch across taps and dock lens
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.motionEffects.stretch}
                  label="Toggle stretching effect"
                  onToggle={() =>
                    updateMotionEffects({ stretch: !settings.motionEffects.stretch })
                  }
                />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="vibration" color="#F56630" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Jiggle Effect
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Playful wobble on buttons, icons &amp; interactive cards
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.motionEffects.jiggle}
                  label="Toggle jiggle effect"
                  onToggle={() =>
                    updateMotionEffects({ jiggle: !settings.motionEffects.jiggle })
                  }
                />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="water" color="#32B5F9" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Water Droplet Ripple
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Pure concentric water ripple expanding from every tap
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.motionEffects.ripple}
                  label="Toggle water droplet ripple"
                  onToggle={() =>
                    updateMotionEffects({ ripple: !settings.motionEffects.ripple })
                  }
                />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-title text-[13px] font-semibold oneui-text-primary">
                    Interactive Physics Test
                  </p>
                  <p className="font-label text-[11px] oneui-text-secondary">
                    Tap to preview bounce, stretch, jiggle &amp; water ripple
                  </p>
                </div>
                <motion.button
                  key={`feel-${feelPulseCount}`}
                  type="button"
                  whileHover={testFeelMotion.whileHover}
                  whileTap={testFeelMotion.whileTap}
                  transition={testFeelMotion.transition}
                  onClick={() => setFeelPulseCount((c) => c + 1)}
                  className="pebble-spring liquid-cta min-h-[40px] px-4 rounded-full text-white font-label text-[12px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <span className="material-symbols-rounded text-[16px]">touch_app</span>
                  <span>Test Feel</span>
                </motion.button>
              </div>
            </section>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="subtab-settings"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={getMotionSpring(settings.motionEffects, 'default')}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Units & Reminders */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Measurement Units" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <UnitToggleRow
                label="Distance"
                icon="straighten"
                color="#0A84FF"
                options={['km', 'mi'] as const}
                active={settings.units.distance}
                onSelect={(u) => updateUnits({ distance: u })}
              />
              <UnitToggleRow
                label="Weight"
                icon="monitor_weight"
                color="#30D158"
                options={['kg', 'lb'] as const}
                active={settings.units.weight}
                onSelect={(u) => updateUnits({ weight: u })}
              />
              <UnitToggleRow
                label="Water"
                icon="water_drop"
                color="#32ADE6"
                options={['ml', 'oz'] as const}
                active={settings.units.water}
                onSelect={(u) => updateUnits({ water: u })}
              />
            </section>

            <SectionTitle title="Notifications & Reminders" />
            <section className="oneui-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="notifications_active" color="#32ADE6" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Water Reminder
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Every {settings.notifications.waterIntervalHours} hours
                    </p>
                  </div>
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
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="bedtime" color="#5856D6" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Bedtime Reminder
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Wind down notice at {settings.notifications.bedtimeTime}
                    </p>
                  </div>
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
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="directions_walk" color="#30D158" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Background Step Service
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Keep counting steps when app is closed
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.backgroundStepService}
                  label="Toggle background step service"
                  onToggle={() => void toggleBackgroundStepService(!settings.backgroundStepService)}
                />
              </div>

              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="health_and_safety" color="#FF375F" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Google Health Connect
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Sync wearables, heart rate, SpO2 &amp; sleep
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await connectHealthConnect();
                      if (!res.opened && res.error) setHcMessage(res.error);
                      else setHcMessage('Health Connect permissions opened.');
                    }}
                    className="pebble-spring liquid-cta min-h-[38px] px-3.5 rounded-full text-white font-label text-[12px] font-semibold whitespace-nowrap"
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
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="download" color="#0A84FF" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Export JSON Backup
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Save all health logs and profile locally
                    </p>
                  </div>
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
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="upload" color="#30D158" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold oneui-text-primary">
                      Restore from JSON
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Import previously saved backup file
                    </p>
                  </div>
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
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="restart_alt" color="#FF6B4A" />
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold text-[#FF7A45]">
                      Factory Reset All Data
                    </p>
                    <p className="font-label text-[11px] oneui-text-secondary">
                      Wipes local storage and restarts onboarding
                    </p>
                  </div>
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
              {/* Version & Main Status Row */}
              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-10 h-10 rounded-[14px] oneui-subsurface flex items-center justify-center shrink-0">
                    {checkingUpdate ? (
                      <span className="material-symbols-rounded text-[20px] text-[var(--accent-soft)] animate-spin">
                        progress_activity
                      </span>
                    ) : availableRelease ? (
                      <span className="material-symbols-rounded text-[20px] text-[var(--accent-primary)]">
                        system_update
                      </span>
                    ) : (
                      <span className="material-symbols-rounded text-[20px] text-[#25C77A]">
                        check_circle
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-title text-[14px] font-bold oneui-text-primary">
                        Aether Health
                      </p>
                      <span className="font-mono text-[11px] oneui-text-secondary">
                        · v{currentVersion}{currentBuild !== 'web' ? ` (b${currentBuild})` : ''}
                      </span>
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
                  className="pebble-spring liquid-cta min-h-[40px] px-4 rounded-full text-white font-label text-[12px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 flex items-center gap-1.5"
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
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="p-4 flex flex-col gap-3"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--accent-primary) 10%, transparent)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-[13px] font-bold oneui-text-primary">
                          New Release {availableRelease.versionTag}
                        </span>
                        {availableRelease.apkSizeBytes && (
                          <span className="font-mono text-[11px] oneui-text-secondary">
                            · {formatBytes(availableRelease.apkSizeBytes)}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-[12px] oneui-text-secondary mt-1 leading-relaxed">
                        Includes latest performance enhancements, sensor telemetry upgrades, and bug fixes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={openUpdateSheet}
                      className="pebble-spring liquid-cta min-h-[38px] px-4 rounded-full text-white font-label text-[12px] font-bold flex items-center gap-1.5"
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
  icon,
  color,
  options,
  active,
  onSelect,
}: {
  label: string;
  icon: string;
  color: string;
  options: readonly T[];
  active: T;
  onSelect: (val: T) => void;
}) {
  return (
    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <IosRowIcon icon={icon} color={color} />
        <span className="font-title text-[14px] font-semibold oneui-text-primary truncate">{label}</span>
      </div>
      <div className="flex rounded-full oneui-subsurface p-0.5">
        {options.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => onSelect(u)}
            className={`min-h-[34px] px-3.5 rounded-full font-label text-[12px] font-semibold whitespace-nowrap ${
              active === u ? 'liquid-cta text-white' : 'oneui-text-secondary'
            }`}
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
  const { settings } = useHealth();
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      whileTap={{
        scaleX: settings.motionEffects.stretch ? 1.12 : 0.94,
        scaleY: settings.motionEffects.stretch ? 0.86 : 0.94,
        rotate: settings.motionEffects.jiggle ? -3 : 0,
      }}
      transition={getMotionSpring(settings.motionEffects, 'lens')}
      onClick={onToggle}
      className={`pebble-spring w-[50px] h-[30px] rounded-full transition-colors duration-200 relative p-[3px] shrink-0 border ${
        checked
          ? 'bg-[#30D158] border-white/30 shadow-sm'
          : 'oneui-subsurface border-[var(--glass-border)]'
      }`}
    >
      <motion.div
        layout
        transition={getMotionSpring(settings.motionEffects, 'lens')}
        className={`w-[22px] h-[22px] rounded-full bg-white shadow-md ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </motion.button>
  );
}
