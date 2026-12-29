import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FeedbackCard } from '../components/FeedbackCard';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import { extractSha1Fingerprint } from '../services/firebase/authErrors';
import { formatBytes, formatRelativeTime } from '../services/updater/appUpdater';
import type {
  FontScaleMode,
  GenderOption,
  ThemeMode,
} from '../types/health';
import { CURRENT_RELEASE_HIGHLIGHTS, formatDisplayVersion } from '../utils/appVersion';
import { calculateBmi, formatWater, formatWeight } from '../utils/healthMath';
import {
  ACTION_COOLDOWN_MS,
  sanitizeExternalUrl,
  sanitizeImageSrc,
} from '../utils/inputSecurity';
import {
  CURATED_ACCENT_PLATES,
  DESIGN_THEME_OPTIONS,
  getMotionSpring,
  getTabSwitchTransition,
  normalizeHexColor,
  resolveAccentTokens,
} from '../utils/uiCustomization';

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: string }[] = [
  { id: 'dark', label: 'Dark', icon: 'nights_stay' },
  { id: 'amoled', label: 'OLED Black', icon: 'contrast' },
  { id: 'light', label: 'Light', icon: 'light_mode' },
  { id: 'auto', label: 'System Auto', icon: 'brightness_auto' },
];

const FONT_SCALE_OPTIONS: { id: FontScaleMode; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
];

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Other' },
  { id: 'prefer_not_to_say', label: 'Private' },
];

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="ios-micro-label m3-section-label oneui-text-secondary px-1 mt-2 mb-1.5">
      {title}
    </h2>
  );
}

function IosRowIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <span
      aria-hidden="true"
      className="m3-flat-icon m3-row-icon w-[32px] h-[32px] rounded-[10px] flex items-center justify-center text-white shrink-0 border border-white/20"
      style={{
        backgroundColor: color,
        backgroundImage: `linear-gradient(155deg, ${color} 0%, color-mix(in srgb, ${color} 78%, #000000 22%) 100%)`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2)',
      }}
    >
      <span
        className="material-symbols-rounded text-[18px]"
        style={{ fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 20" }}
      >
        {icon}
      </span>
    </span>
  );
}

export const SettingsScreen = React.memo(function SettingsScreen() {
  const {
    profile,
    targets,
    settings,
    effectiveTheme,
    unlockedBadges,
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
    updateDesignTheme,
    updateColorPlate,
    updateCustomAccentHex,
    updateFontScale,
    toggleReduceMotion,
    resetAppearanceDefaults,
    toggleHomeCard,
    moveHomeCard,
    resetHomeLayout,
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
  const [syncCooldownActive, setSyncCooldownActive] = useState(false);
  const [authCancelled, setAuthCancelled] = useState(false);
  const [copiedSha1, setCopiedSha1] = useState(false);
  const [hexDraft, setHexDraft] = useState<string>(
    () =>
      settings.customAccentHex ||
      resolveAccentTokens(settings.colorPlate, settings.accent, settings.customAccentHex).tokens
        .primary
  );

  const {
    currentVersion,
    currentBuild,
    checking: checkingUpdate,
    manualCooldownActive: updateCooldownActive,
    statusMessage: updateStatusMessage,
    availableRelease,
    lastCheckedAt,
    autoCheckOnLaunch,
    toggleAutoCheckOnLaunch,
    openUpdateSheet,
    checkNow,
  } = useAppUpdater();

  const isLight = effectiveTheme === 'light';
  const isMaterial = settings.designTheme === 'material_design';
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const parsedCloudError = useMemo(() => extractSha1Fingerprint(cloudError), [cloudError]);

  const activeAccent = useMemo(
    () => resolveAccentTokens(settings.colorPlate, settings.accent, settings.customAccentHex),
    [settings.colorPlate, settings.accent, settings.customAccentHex]
  );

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
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setDataMessage('Photo must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const safeSrc = sanitizeImageSrc(reader.result);
        if (safeSrc) {
          updateProfile({ photoDataUrl: safeSrc });
        } else {
          setDataMessage('Unsupported image format. Choose PNG, JPG, GIF, or WebP.');
        }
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
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setDataMessage('Backup file is too large (max 5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const res = await importBackupJson(reader.result);
        setDataMessage(res.ok ? 'Backup restored cleanly.' : res.error || 'Restore failed.');
      }
    };
    reader.readAsText(file);
  };

  const handleHexInputChange = (raw: string) => {
    setHexDraft(raw);
    const valid = normalizeHexColor(raw);
    if (valid) {
      updateCustomAccentHex(valid);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* iOS Sliding-Thumb Segmented Picker: Profile & Cloud | Customize UI | App Settings */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="ios-segment-track p-1 rounded-full grid grid-cols-3 gap-1 max-w-xl w-full"
      >
        {(
          [
            { id: 'profile', label: 'Profile' },
            { id: 'customize', label: 'Appearance' },
            { id: 'settings', label: 'Settings' },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSubTab(tab.id)}
              className={`pebble-spring relative min-h-[42px] px-2 rounded-full text-[12px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                active ? 'oneui-text-primary' : 'oneui-text-secondary hover:oneui-text-primary'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-subtab-thumb"
                  transition={getMotionSpring(
                    settings.motionEffects,
                    'lens',
                    settings.reduceMotion,
                    settings.designTheme
                  )}
                  className="absolute inset-0 rounded-full ios-segment-thumb"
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
          initial={settings.reduceMotion ? false : { y: 5 }}
          animate={{ y: 0 }}
          transition={getTabSwitchTransition(
            settings.motionEffects,
            settings.reduceMotion,
            settings.designTheme
          )}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Cloud + Personal Details */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Google Account & Cloud Sync" />
            <RevealOnScroll>
              <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
                {!authReady ? (
                  <div className="p-4 text-[12px] oneui-text-secondary">
                    Checking Google sign-in session...
                  </div>
                ) : authUser ? (
                  <>
                    <div className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {sanitizeImageSrc(authUser.photoURL) ? (
                          <img
                            src={sanitizeImageSrc(authUser.photoURL)!}
                            alt={authUser.displayName || 'Google User'}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover shrink-0 ring-1 ring-white/25"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full liquid-cta flex items-center justify-center text-[15px] font-bold text-white shrink-0">
                            {profile.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[14px] font-bold oneui-text-primary truncate">
                              {authUser.displayName || profile.name}
                            </p>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#30D158]/15 text-[#30D158] text-[10px] font-bold shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
                              {cloudSyncing ? 'Syncing' : 'Synced'}
                            </span>
                          </div>
                          <p className="text-[11px] oneui-text-secondary truncate">
                            {authUser.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void signOutAccount()}
                        className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary shrink-0 whitespace-nowrap"
                      >
                        Sign Out
                      </button>
                    </div>

                    <div className="px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="text-[13px] font-semibold oneui-text-primary">
                          Automatic Cloud Backup
                        </p>
                        <p className="text-[11px] oneui-text-secondary">
                          {lastCloudSyncAt
                            ? `Last synced at ${lastCloudSyncAt}`
                            : 'Syncs profile, daily logs & weight to Firestore'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={cloudSyncing || syncCooldownActive}
                          onClick={async () => {
                            if (cloudSyncing || syncCooldownActive) return;
                            try {
                              await syncNowToCloud();
                            } finally {
                              setSyncCooldownActive(true);
                              window.setTimeout(() => setSyncCooldownActive(false), ACTION_COOLDOWN_MS);
                            }
                          }}
                          className="pebble-spring liquid-cta min-h-[38px] px-3.5 rounded-full text-white text-[12px] font-semibold disabled:opacity-60 whitespace-nowrap"
                        >
                          {cloudSyncing ? 'Syncing...' : syncCooldownActive ? 'Synced' : 'Sync Now'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAutoCloudSync(!settings.autoCloudSync)}
                          className="pebble-spring min-h-[38px] px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap"
                          style={{
                            backgroundColor: settings.autoCloudSync
                              ? '#30D158'
                              : 'rgba(255,255,255,0.08)',
                            color: settings.autoCloudSync ? '#fff' : 'var(--text-secondary)',
                          }}
                        >
                          {settings.autoCloudSync ? 'Auto' : 'Manual'}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="text-[14px] font-bold oneui-text-primary">
                          Sync with Google Account
                        </p>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full oneui-subsurface text-[10px] font-semibold oneui-text-secondary whitespace-nowrap shrink-0">
                          Local Mode
                        </span>
                      </div>
                      <p className="text-[11px] oneui-text-secondary leading-relaxed">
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
                      className="pebble-spring liquid-cta min-h-[42px] px-4 rounded-full text-white text-[12px] font-semibold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-60"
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
                          authCancelled ? 'text-[#FF9F0A]' : 'text-[#FF375F]'
                        }`}
                      >
                        {authCancelled ? 'info' : 'error'}
                      </span>
                      <p className="text-[12px] oneui-text-primary leading-relaxed min-w-0 flex-1 break-words">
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
                          className="pebble-spring shrink-0 px-2.5 py-1 rounded-full ios-glass-card text-[11px] font-semibold oneui-text-primary whitespace-nowrap"
                        >
                          {copiedSha1 ? 'Copied' : 'Copy SHA-1'}
                        </button>
                      </div>
                    )}

                  </div>
                )}
              </section>
            </RevealOnScroll>

            <SectionTitle title="Personal Details & Metrics" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    aria-label="Upload profile photo"
                    className="pebble-spring relative w-14 h-14 rounded-full overflow-hidden oneui-subsurface flex items-center justify-center shrink-0"
                  >
                    {sanitizeImageSrc(profile.photoDataUrl) ? (
                      <img
                        src={sanitizeImageSrc(profile.photoDataUrl)!}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className="text-[18px] font-bold"
                        style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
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
                      onBlur={(e) => {
                        if (!e.target.value.trim()) {
                          updateProfile({ name: 'Aether Member' });
                        }
                      }}
                      maxLength={36}
                      aria-label="Full name"
                      className="w-full bg-transparent text-[16px] font-bold oneui-text-primary focus:outline-none border-b border-transparent focus:border-[var(--accent-primary)]"
                    />
                    <p className="text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
                      Tap avatar to update photo · {bmi.category}
                    </p>
                  </div>
                </div>
                {profile.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateProfile({ photoDataUrl: null })}
                    className="text-[12px] oneui-text-secondary hover:oneui-text-primary px-2 py-1 shrink-0"
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* Clean 4-Column Personal Metrics Grid (Height, Weight, Age, BMI) */}
              <div className="grid grid-cols-4 divide-x oneui-divider">
                <label className="p-3 flex flex-col gap-0.5">
                  <span className="ios-micro-label oneui-text-secondary">Height</span>
                  <div className="flex items-baseline gap-0.5">
                    <input
                      type="number"
                      min={100}
                      max={235}
                      value={profile.heightCm}
                      onChange={(e) =>
                        updateProfile({ heightCm: Math.max(100, Number(e.target.value) || 170) })
                      }
                      className="w-12 bg-transparent text-[15px] font-bold oneui-text-primary focus:outline-none tabular-nums"
                    />
                    <span className="text-[10px] oneui-text-secondary">cm</span>
                  </div>
                </label>

                <div className="p-3 flex flex-col gap-0.5">
                  <span className="ios-micro-label oneui-text-secondary">Weight</span>
                  <p className="text-[15px] font-bold oneui-text-primary tabular-nums whitespace-nowrap">
                    {formatWeight(profile.weightKg, settings.units.weight)}
                  </p>
                </div>

                <label className="p-3 flex flex-col gap-0.5">
                  <span className="ios-micro-label oneui-text-secondary">Age</span>
                  <input
                    type="number"
                    min={12}
                    max={105}
                    value={profile.age}
                    onChange={(e) =>
                      updateProfile({ age: Math.max(12, Number(e.target.value) || 25) })
                    }
                    className="w-full bg-transparent text-[15px] font-bold oneui-text-primary focus:outline-none tabular-nums"
                  />
                </label>

                <div className="p-3 flex flex-col gap-0.5">
                  <span className="ios-micro-label oneui-text-secondary">BMI</span>
                  <p
                    className="text-[15px] font-bold tabular-nums"
                    style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
                  >
                    {bmi.value}
                  </p>
                </div>
              </div>

              {/* Sliding-Thumb Gender Calibration Segmented Control */}
              <div className="p-4 flex flex-col gap-2">
                <span className="text-[13px] font-semibold oneui-text-primary">
                  Gender calibration
                </span>
                <div className="ios-segment-track p-1 rounded-full grid grid-cols-4 gap-1">
                  {GENDER_OPTIONS.map((g) => {
                    const active = profile.gender === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => updateProfile({ gender: g.id })}
                        className={`relative min-h-[36px] px-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                          active ? 'oneui-text-primary' : 'oneui-text-secondary'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="gender-segment-thumb"
                            transition={getMotionSpring(
                              settings.motionEffects,
                              'lens',
                              settings.reduceMotion
                            )}
                            className="absolute inset-0 rounded-full ios-segment-thumb"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Daily Targets & Achievements */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Daily Targets" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <TargetStepperRow
                title="Steps"
                value={`${targets.steps.toLocaleString()} steps`}
                valueColor="#30D158"
                onDecrease={() => updateTargets({ steps: targets.steps - 1000 })}
                onIncrease={() => updateTargets({ steps: targets.steps + 1000 })}
              />
              <TargetStepperRow
                title="Water"
                value={formatWater(targets.waterMl, settings.units.water)}
                valueColor="#38BDF8"
                onDecrease={() => updateTargets({ waterMl: targets.waterMl - 250 })}
                onIncrease={() => updateTargets({ waterMl: targets.waterMl + 250 })}
              />
              <TargetStepperRow
                title="Sleep"
                value={`${targets.sleepHrs.toFixed(1)} hrs`}
                valueColor="#A78BFA"
                onDecrease={() => updateTargets({ sleepHrs: targets.sleepHrs - 0.5 })}
                onIncrease={() => updateTargets({ sleepHrs: targets.sleepHrs + 0.5 })}
              />
              <TargetStepperRow
                title="Calorie Intake Target"
                value={`${targets.calories.toLocaleString()} kcal · ${targets.proteinG}g protein`}
                valueColor="#FF9F0A"
                onDecrease={() => updateTargets({ calories: targets.calories - 100 })}
                onIncrease={() => updateTargets({ calories: targets.calories + 100 })}
              />
            </section>

            <SectionTitle title="Achievements & Streaks" />
            <section className="ios-glass-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold oneui-text-primary">
                  {unlockedBadges.length} Badges Unlocked
                </p>
                <p className="text-[12px] oneui-text-secondary mt-0.5">
                  Keep walking and logging to earn wellness streaks
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('achievements')}
                className="pebble-spring liquid-cta min-h-[40px] px-4 rounded-full text-white text-[12px] font-semibold shrink-0 whitespace-nowrap"
              >
                View Badges
              </button>
            </section>
          </div>
        </motion.div>
      ) : activeSubTab === 'customize' ? (
        <motion.div
          key="subtab-customize"
          initial={settings.reduceMotion ? false : { y: 5 }}
          animate={{ y: 0 }}
          transition={getTabSwitchTransition(
            settings.motionEffects,
            settings.reduceMotion,
            settings.designTheme
          )}
          className="flex flex-col gap-4"
        >
          {/* THEME SECTION: Liquid Glass | Material Design 3 | Snow Animated */}
          <div>
            <SectionTitle title="Theme" />
            <section
              aria-label="Theme selection"
              className="ios-glass-card p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-bold oneui-text-primary">Design Style</h3>
                  <p className="text-[12px] oneui-text-secondary mt-0.5 leading-snug">
                    Choose Liquid Glass, Material Design 3, or Snow Animated
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetAppearanceDefaults();
                    setHexDraft('#0A84FF');
                  }}
                  className="pebble-spring min-h-[36px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span aria-hidden="true" className="material-symbols-rounded text-[16px]">
                    restart_alt
                  </span>
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DESIGN_THEME_OPTIONS.map((themeOpt) => {
                  const active = settings.designTheme === themeOpt.id;
                  const isMaterialOpt = themeOpt.id === 'material_design';
                  const isSnowOpt = themeOpt.id === 'snow_animated';
                  return (
                    <button
                      key={themeOpt.id}
                      type="button"
                      onClick={() => updateDesignTheme(themeOpt.id)}
                      aria-pressed={active}
                      className={`pebble-spring relative rounded-[18px] p-3 text-left border flex flex-row sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2.5 overflow-hidden transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)]'
                          : 'oneui-subsurface border-transparent hover:border-white/15'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: isMaterial
                                ? 'var(--md-secondary-container)'
                                : isLight
                                ? 'color-mix(in srgb, var(--accent-primary) 9%, #FFFFFF)'
                                : 'color-mix(in srgb, var(--accent-primary) 12%, rgba(255,255,255,0.04))',
                            }
                          : undefined
                      }
                    >
                      {/* Clean Compact Theme Swatch Thumbnail */}
                      <div
                        aria-hidden="true"
                        className="relative w-[84px] h-[54px] shrink-0 sm:w-full sm:h-[62px] rounded-[12px] overflow-hidden border p-2 flex flex-col justify-between"
                        style={{
                          borderColor: isMaterialOpt
                            ? 'rgba(142,145,153,0.3)'
                            : isSnowOpt
                            ? 'rgba(186,230,253,0.32)'
                            : 'rgba(255,255,255,0.16)',
                          background: isMaterialOpt
                            ? isLight
                              ? '#EFF3FA'
                              : '#181B22'
                            : isSnowOpt
                            ? isLight
                              ? 'linear-gradient(160deg, #CFE4FF 0%, #EDF5FF 100%)'
                              : 'linear-gradient(160deg, #07192E 0%, #102B4A 100%)'
                            : isLight
                            ? 'linear-gradient(145deg, #DCEBFF 0%, #F1F6FF 100%)'
                            : 'linear-gradient(145deg, #0C1A32 0%, #070E1C 100%)',
                        }}
                      >
                        <div className="relative z-10 flex items-center justify-between">
                          <span
                            className="material-symbols-rounded text-[16px]"
                            style={{
                              color: isSnowOpt
                                ? isLight
                                  ? '#0284C7'
                                  : '#BAE6FD'
                                : activeAccent.tokens.primary,
                            }}
                          >
                            {themeOpt.icon}
                          </span>
                          {active && (
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center text-white"
                              style={{ backgroundColor: activeAccent.tokens.primary }}
                            >
                              <span className="material-symbols-rounded text-[13px]">check</span>
                            </span>
                          )}
                        </div>

                        {isMaterialOpt ? (
                          <div
                            className="relative z-10 h-5 -mx-2 -mb-2 px-2.5 flex items-center justify-between border-t"
                            style={{
                              backgroundColor: isLight ? '#E6EDF8' : '#222630',
                              borderColor: 'rgba(142,145,153,0.22)',
                            }}
                          >
                            <span
                              className="h-3 w-7 rounded-full flex items-center justify-center"
                              style={{
                                backgroundColor: isLight
                                  ? `color-mix(in srgb, ${activeAccent.tokens.primary} 24%, #FFFFFF)`
                                  : `color-mix(in srgb, ${activeAccent.tokens.primary} 34%, #1E2430)`,
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{
                                  backgroundColor: isLight
                                    ? activeAccent.tokens.primary
                                    : `color-mix(in srgb, ${activeAccent.tokens.primary} 56%, #FFFFFF)`,
                                }}
                              />
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-30" />
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-30" />
                          </div>
                        ) : (
                          <div
                            className="relative z-10 h-4 rounded-[7px] px-2 flex items-center justify-between"
                            style={{
                              background: isSnowOpt
                                ? isLight
                                  ? 'rgba(255,255,255,0.72)'
                                  : 'rgba(15, 36, 62, 0.72)'
                                : isLight
                                ? 'rgba(255,255,255,0.7)'
                                : 'rgba(255,255,255,0.1)',
                              border: '1px solid rgba(255,255,255,0.18)',
                            }}
                          >
                            <span
                              className="h-1.5 w-10 rounded-full"
                              style={{
                                backgroundColor: isSnowOpt
                                  ? isLight
                                    ? '#0284C7'
                                    : '#BAE6FD'
                                  : activeAccent.tokens.primary,
                              }}
                            />
                            <span className="h-1.5 w-3.5 rounded-full bg-current opacity-30" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <span className="text-[13px] font-bold oneui-text-primary block truncate">
                          {themeOpt.label}
                        </span>
                        <span className="text-[11px] oneui-text-secondary block leading-snug mt-0.5">
                          {themeOpt.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT COLUMN: Appearance & Display */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <SectionTitle title="Appearance" />
              <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
                <div className="p-4 flex flex-col gap-2.5">
                  <span className="text-[13px] font-semibold oneui-text-primary">Color Mode</span>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_OPTIONS.map((t) => {
                      const active = settings.theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => updateTheme(t.id)}
                          aria-pressed={active}
                          className={`pebble-spring relative min-h-[44px] px-3 text-[13px] font-semibold flex items-center justify-center gap-1.5 border whitespace-nowrap overflow-hidden transition-colors ${
                            isMaterial ? 'rounded-full' : 'rounded-[14px]'
                          } ${
                            active
                              ? isMaterial
                                ? 'border-[var(--accent-primary)]'
                                : 'text-white border-white/25 liquid-cta'
                              : isMaterial
                              ? 'bg-transparent oneui-text-secondary border-[var(--md-outline)] hover:bg-[var(--md-state-hover)]'
                              : 'oneui-subsurface oneui-text-secondary border-transparent hover:oneui-text-primary'
                          }`}
                          style={
                            active && isMaterial
                              ? {
                                  backgroundColor: 'var(--md-secondary-container)',
                                  color: 'var(--md-on-secondary-container)',
                                  borderColor: 'transparent',
                                }
                              : undefined
                          }
                        >
                          <span
                            aria-hidden="true"
                            className="material-symbols-rounded text-[17px]"
                          >
                            {active && isMaterial ? 'check' : t.icon}
                          </span>
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <SectionTitle title="Display & Accessibility" />
              <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
                <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="text_fields" color="#0A84FF" />
                    <span className="text-[14px] font-semibold oneui-text-primary">
                      Text Size
                    </span>
                  </div>
                  <div className="ios-segment-track p-1 rounded-full grid grid-cols-3 gap-0.5">
                    {FONT_SCALE_OPTIONS.map((fs) => {
                      const active = settings.fontScale === fs.id;
                      return (
                        <button
                          key={fs.id}
                          type="button"
                          onClick={() => updateFontScale(fs.id)}
                          className={`relative min-h-[36px] px-3 rounded-full text-[12px] font-semibold whitespace-nowrap ${
                            active ? 'oneui-text-primary' : 'oneui-text-secondary'
                          }`}
                          style={
                            active && isMaterial
                              ? { color: 'var(--md-on-secondary-container)' }
                              : undefined
                          }
                        >
                          {active && (
                            <motion.span
                              layoutId="text-scale-thumb"
                              transition={getMotionSpring(
                                settings.motionEffects,
                                'lens',
                                settings.reduceMotion,
                                settings.designTheme
                              )}
                              className="absolute inset-0 rounded-full ios-segment-thumb"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{fs.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="accessibility_new" color="#8B5CF6" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">Reduce Motion</p>
                      <p className="text-[12px] oneui-text-secondary">
                        Minimizes animations and transitions
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.reduceMotion}
                    label="Toggle reduce motion"
                    reduceMotion={settings.reduceMotion}
                    isMaterial={isMaterial}
                    onToggle={() => toggleReduceMotion(!settings.reduceMotion)}
                  />
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Accent Color & Today Widgets */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <SectionTitle title="Accent Color" />
              <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
                <div className="p-4 flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {CURATED_ACCENT_PLATES.map((plate) => {
                      const active =
                        !settings.customAccentHex && settings.colorPlate === plate.id;
                      return (
                        <button
                          key={plate.id}
                          type="button"
                          onClick={() => {
                            updateColorPlate(plate.id);
                            setHexDraft(plate.primary);
                          }}
                          aria-pressed={active}
                          className={`pebble-spring rounded-[16px] px-3 py-2.5 flex items-center gap-2.5 text-left border transition-colors ${
                            active
                              ? isMaterial
                                ? 'border-transparent'
                                : 'border-[var(--accent-primary)] bg-white/10'
                              : 'oneui-subsurface border-transparent hover:border-white/15'
                          }`}
                          style={
                            active && isMaterial
                              ? { backgroundColor: 'var(--md-secondary-container)' }
                              : undefined
                          }
                        >
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-full shrink-0 border border-white/30 flex items-center justify-center"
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
                            <span className="text-[11px] oneui-text-secondary block truncate">
                              {plate.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Accent Color Picker */}
                  <div className="pt-2.5 border-t oneui-divider flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 relative border border-white/20">
                        <input
                          type="color"
                          aria-label="Custom accent color picker"
                          value={
                            normalizeHexColor(hexDraft) ?? activeAccent.tokens.primary
                          }
                          onChange={(e) => handleHexInputChange(e.target.value)}
                          className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] cursor-pointer border-0 bg-transparent p-0"
                        />
                      </span>
                      <div>
                        <span className="text-[13px] font-semibold oneui-text-primary block">
                          Custom Color
                        </span>
                        <span className="text-[11px] oneui-text-secondary block">
                          {settings.customAccentHex
                            ? settings.customAccentHex
                            : 'Pick any accent hex'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label="Custom accent hex code"
                        value={hexDraft}
                        onChange={(e) => handleHexInputChange(e.target.value)}
                        maxLength={7}
                        placeholder="#0A84FF"
                        className="w-24 rounded-full oneui-subsurface px-3 py-1.5 font-mono text-[12px] oneui-text-primary uppercase focus:outline-2 focus:outline-[var(--accent-primary)]"
                      />
                      {settings.customAccentHex && (
                        <button
                          type="button"
                          onClick={() => updateCustomAccentHex(null)}
                          className="min-h-[34px] px-3 rounded-full oneui-subsurface text-[11px] font-semibold oneui-text-secondary hover:oneui-text-primary"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <SectionTitle title="Today Widgets" />
              <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[12px] font-medium oneui-text-secondary">
                    Show, hide, or reorder cards
                  </span>
                  <button
                    type="button"
                    onClick={resetHomeLayout}
                    className="text-[12px] font-semibold"
                    style={{ color: isLight ? 'var(--accent-primary)' : 'var(--accent-soft)' }}
                  >
                    Reset
                  </button>
                </div>

                {settings.homeCards.map((card, index) => (
                  <div
                    key={card.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span
                      className={`text-[13px] font-semibold truncate ${
                        card.visible ? 'oneui-text-primary' : 'oneui-text-secondary opacity-60'
                      }`}
                    >
                      {card.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveHomeCard(card.id, 'up')}
                        aria-label={`Move ${card.label} up`}
                        className="w-8 h-8 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30"
                      >
                        <span className="material-symbols-rounded text-[16px]">arrow_upward</span>
                      </button>
                      <button
                        type="button"
                        disabled={index === settings.homeCards.length - 1}
                        onClick={() => moveHomeCard(card.id, 'down')}
                        aria-label={`Move ${card.label} down`}
                        className="w-8 h-8 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30"
                      >
                        <span className="material-symbols-rounded text-[16px]">arrow_downward</span>
                      </button>
                      <div className="pl-1">
                        <ToggleSwitch
                          checked={card.visible}
                          label={`Toggle ${card.label} widget`}
                          reduceMotion={settings.reduceMotion}
                          isMaterial={isMaterial}
                          onToggle={() => toggleHomeCard(card.id)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="subtab-settings"
          initial={settings.reduceMotion ? false : { y: 5 }}
          animate={{ y: 0 }}
          transition={getTabSwitchTransition(
            settings.motionEffects,
            settings.reduceMotion,
            settings.designTheme
          )}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* Left Column: Units & Reminders */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <SectionTitle title="Measurement Units" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <UnitToggleRow
                label="Distance"
                icon="straighten"
                color="#0A84FF"
                options={['km', 'mi'] as const}
                active={settings.units.distance}
                isMaterial={isMaterial}
                onSelect={(u) => updateUnits({ distance: u })}
              />
              <UnitToggleRow
                label="Weight"
                icon="monitor_weight"
                color="#30D158"
                options={['kg', 'lb'] as const}
                active={settings.units.weight}
                isMaterial={isMaterial}
                onSelect={(u) => updateUnits({ weight: u })}
              />
              <UnitToggleRow
                label="Water"
                icon="water_drop"
                color="#38BDF8"
                options={['ml', 'oz'] as const}
                active={settings.units.water}
                isMaterial={isMaterial}
                onSelect={(u) => updateUnits({ water: u })}
              />
            </section>

            <SectionTitle title="Notifications & Reminders" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="notifications_active" color="#38BDF8" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">Water Reminder</p>
                    <p className="text-[11px] oneui-text-secondary">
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
                    className="rounded-full oneui-subsurface px-2.5 py-1.5 text-[12px] oneui-text-primary tabular-nums"
                  >
                    <option value={1}>1h</option>
                    <option value={2}>2h</option>
                    <option value={3}>3h</option>
                    <option value={4}>4h</option>
                  </select>
                  <ToggleSwitch
                    checked={settings.notifications.waterEnabled}
                    label="Toggle water reminder"
                    reduceMotion={settings.reduceMotion}
                    isMaterial={isMaterial}
                    onToggle={() =>
                      updateNotifications({ waterEnabled: !settings.notifications.waterEnabled })
                    }
                  />
                </div>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="bedtime" color="#8B5CF6" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">
                      Bedtime Reminder
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
                      Wind down notice at {settings.notifications.bedtimeTime}
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.notifications.bedtimeEnabled}
                  label="Toggle bedtime reminder"
                  reduceMotion={settings.reduceMotion}
                  isMaterial={isMaterial}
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
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="directions_walk" color="#30D158" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">
                      Background Step Service
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
                      Keep counting steps when app is closed
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.backgroundStepService}
                  label="Toggle background step service"
                  reduceMotion={settings.reduceMotion}
                  isMaterial={isMaterial}
                  onToggle={() => void toggleBackgroundStepService(!settings.backgroundStepService)}
                />
              </div>

              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="health_and_safety" color="#FF375F" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">
                      Google Health Connect
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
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
                    className="pebble-spring liquid-cta min-h-[38px] px-3.5 rounded-full text-white text-[12px] font-semibold whitespace-nowrap"
                  >
                    Permissions
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const summary = await syncHealthConnect();
                      setHcMessage(summary.message ?? null);
                    }}
                    className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary whitespace-nowrap"
                  >
                    Sync Vitals
                  </button>
                </div>
              </div>
              {hcMessage && (
                <div className="px-4 py-2.5 text-[11px] text-[#38BDF8] break-words">
                  {hcMessage}
                </div>
              )}
            </section>

            <SectionTitle title="Data & Backup" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="download" color="#0A84FF" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">
                      Export JSON Backup
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
                      Save all health logs and profile locally
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary whitespace-nowrap shrink-0"
                >
                  Export
                </button>
              </div>

              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosRowIcon icon="upload" color="#30D158" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold oneui-text-primary">
                      Restore from JSON
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
                      Import previously saved backup file
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary whitespace-nowrap shrink-0"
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
                <div className="px-4 py-2.5 text-[12px] text-[#30D158]">{dataMessage}</div>
              )}

              <div className={`p-4 flex items-center justify-between gap-3 ${confirmReset ? 'flex-wrap' : ''}`}>
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <IosRowIcon icon="restart_alt" color="#FF375F" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#FF7A59]">
                      Factory Reset All Data
                    </p>
                    <p className="text-[11px] oneui-text-secondary">
                      Wipes local storage and restarts onboarding
                    </p>
                  </div>
                </div>
                {confirmReset ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void resetAllData()}
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full bg-[#FF375F] text-white text-[12px] font-semibold whitespace-nowrap"
                    >
                      Confirm Wipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="pebble-spring min-h-[38px] px-4 rounded-full oneui-subsurface text-[12px] font-semibold text-[#FF7A59] whitespace-nowrap shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            </section>

            <SectionTitle title="Feedback & Support" />
            <FeedbackCard
              authUser={authUser}
              designTheme={settings.designTheme}
              appVersion={currentVersion}
              appBuild={currentBuild}
              reduceMotion={settings.reduceMotion}
            />

            <SectionTitle title="About & In-App Updates" />
            <section className="ios-glass-card divide-y oneui-divider overflow-hidden relative">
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
                      <span className="material-symbols-rounded text-[20px] text-[#30D158]">
                        check_circle
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[14px] font-bold oneui-text-primary">Aether Health</p>
                      <span className="font-mono text-[11px] oneui-text-secondary">
                        · {formatDisplayVersion(currentVersion, currentBuild)}
                      </span>
                    </div>
                    <p className="text-[11px] oneui-text-secondary mt-0.5">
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
                  disabled={checkingUpdate || updateCooldownActive}
                  onClick={() => void checkNow({ force: true })}
                  className="pebble-spring liquid-cta min-h-[40px] px-4 rounded-full text-white text-[12px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 flex items-center gap-1.5"
                >
                  <span
                    className={`material-symbols-rounded text-[16px] ${
                      checkingUpdate ? 'animate-spin' : ''
                    }`}
                  >
                    refresh
                  </span>
                  <span>
                    {checkingUpdate
                      ? 'Checking...'
                      : updateCooldownActive
                      ? 'Please wait...'
                      : 'Check Now'}
                  </span>
                </button>
              </div>

              {availableRelease && (
                <div
                  className="p-4 flex flex-col gap-3"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--accent-primary) 10%, transparent)',
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13px] font-bold oneui-text-primary">
                        New Release {availableRelease.versionTag}
                      </span>
                      {availableRelease.apkSizeBytes && (
                        <span className="font-mono text-[11px] oneui-text-secondary">
                          · {formatBytes(availableRelease.apkSizeBytes)}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-1 leading-relaxed">
                      Includes latest performance enhancements, sensor telemetry upgrades, and bug fixes.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={openUpdateSheet}
                      className="pebble-spring liquid-cta min-h-[38px] px-4 rounded-full text-white text-[12px] font-bold flex items-center gap-1.5"
                    >
                      <span className="material-symbols-rounded text-[16px]">download</span>
                      <span>View &amp; Install Update</span>
                    </button>
                    <a
                      href={sanitizeExternalUrl(
                        availableRelease.releaseUrl,
                        'https://github.com/oceanrover/Health-trackx/releases'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary flex items-center gap-1.5"
                    >
                      <span>Notes</span>
                      <span className="material-symbols-rounded text-[14px]">open_in_new</span>
                    </a>
                  </div>
                </div>
              )}

              <div className="px-4 py-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="material-symbols-rounded text-[16px] shrink-0"
                      style={{ color: 'var(--accent-soft)' }}
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                    <p className="text-[13px] font-bold oneui-text-primary truncate">
                      What&apos;s New in {currentVersion}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] oneui-text-secondary shrink-0">
                    {CURRENT_RELEASE_HIGHLIGHTS.length} highlights
                  </span>
                </div>

                <ul className="flex flex-col">
                  {CURRENT_RELEASE_HIGHLIGHTS.map((item, idx) => (
                    <li
                      key={item.title}
                      className={`py-2 first:pt-0.5 last:pb-0.5 flex items-start gap-2.5 ${
                        idx > 0 ? 'border-t oneui-divider' : ''
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-[7px] shrink-0"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold oneui-text-primary leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[11px] oneui-text-secondary leading-relaxed mt-0.5">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold oneui-text-primary">
                    Auto-check on Launch
                  </p>
                  <p className="text-[11px] oneui-text-secondary mt-0.5 leading-snug">
                    Checks for new GitHub releases automatically when opening the app
                  </p>
                </div>
                <ToggleSwitch
                  checked={autoCheckOnLaunch}
                  label="Toggle auto check for updates"
                  reduceMotion={settings.reduceMotion}
                  isMaterial={isMaterial}
                  onToggle={() => toggleAutoCheckOnLaunch(!autoCheckOnLaunch)}
                />
              </div>

              {updateStatusMessage && !availableRelease && (
                <div className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-[12px] oneui-text-secondary leading-relaxed break-words flex-1 min-w-0">
                    {updateStatusMessage}
                  </p>
                  <a
                    href="https://github.com/oceanrover/Health-trackx/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold shrink-0"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <span>Releases</span>
                    <span className="material-symbols-rounded text-[14px]">open_in_new</span>
                  </a>
                </div>
              )}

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
});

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
        <p className="text-[14px] font-semibold oneui-text-primary">{title}</p>
        <p className="text-[12px] font-semibold tabular-nums mt-0.5" style={{ color: valueColor }}>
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
  isMaterial,
  onSelect,
}: {
  label: string;
  icon: string;
  color: string;
  options: readonly T[];
  active: T;
  isMaterial: boolean;
  onSelect: (val: T) => void;
}) {
  return (
    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <IosRowIcon icon={icon} color={color} />
        <span className="text-[14px] font-semibold oneui-text-primary truncate">{label}</span>
      </div>
      <div className="ios-segment-track flex rounded-full p-0.5">
        {options.map((u) => {
          const isSelected = active === u;
          return (
            <button
              key={u}
              type="button"
              onClick={() => onSelect(u)}
              className={`relative min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap flex items-center gap-1 ${
                isSelected ? 'oneui-text-primary' : 'oneui-text-secondary'
              }`}
              style={
                isSelected && isMaterial
                  ? { color: 'var(--md-on-secondary-container)' }
                  : undefined
              }
            >
              {isSelected && (
                <motion.span
                  layoutId={`unit-thumb-${label}`}
                  transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }}
                  className="absolute inset-0 rounded-full ios-segment-thumb"
                  aria-hidden="true"
                />
              )}
              {isSelected && isMaterial && (
                <span aria-hidden="true" className="material-symbols-rounded text-[14px] relative z-10">
                  check
                </span>
              )}
              <span className="relative z-10">{u}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  label,
  reduceMotion,
  isMaterial,
  onToggle,
}: {
  checked: boolean;
  label: string;
  reduceMotion: boolean;
  isMaterial: boolean;
  onToggle: () => void;
}) {
  if (isMaterial) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className="w-[52px] h-[32px] rounded-full relative flex items-center shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        style={{
          backgroundColor: checked ? 'var(--accent-primary)' : 'var(--md-surface-container-highest)',
          border: checked ? '2px solid transparent' : '2px solid var(--md-outline)',
        }}
      >
        <motion.span
          animate={{
            x: checked ? 20 : 4,
            width: checked ? 24 : 16,
            height: checked ? 24 : 16,
          }}
          transition={
            reduceMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 }
          }
          className="rounded-full flex items-center justify-center shrink-0"
          style={{
            backgroundColor: checked ? '#FFFFFF' : 'var(--md-outline)',
          }}
        >
          {checked && (
            <span
              aria-hidden="true"
              className="material-symbols-rounded text-[15px] font-bold leading-none"
              style={{ color: 'var(--accent-primary)' }}
            >
              check
            </span>
          )}
        </motion.span>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`pebble-spring w-[50px] h-[28px] rounded-full transition-colors duration-200 relative p-[3px] flex items-center shrink-0 ${
        checked ? 'bg-[#30D158] shadow-sm' : 'oneui-subsurface'
      }`}
    >
      <motion.span
        animate={{ x: checked ? 22 : 0 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 520, damping: 34, mass: 0.6 }
        }
        className="block w-[22px] h-[22px] rounded-full bg-white shadow-sm"
      />
    </button>
  );
}
