import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FeedbackCard } from '../components/FeedbackCard';
import {
  M3ExpressiveBadge,
  M3ExpressivePage,
  M3WavyProgress,
} from '../components/M3Expressive';
import {
  ProfileHeroSection,
  type ProfileSubPage,
} from '../components/ProfileHeroSection';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import { extractSha1Fingerprint } from '../services/firebase/authErrors';
import { triggerBackHaptic, triggerSectionHaptic } from '../services/sensors/sensorBridge';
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
import { computeProfileScoreSummary } from '../utils/profileScore';
import {
  CURATED_ACCENT_PLATES,
  DESIGN_THEME_OPTIONS,
  getMotionSpring,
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
    <h2 className="ios-micro-label oneui-text-secondary px-1.5 pt-2 mb-1.5">
      {title}
    </h2>
  );
}

function IosRowIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <span
      aria-hidden="true"
      className="w-[36px] h-[36px] rounded-[12px] flex items-center justify-center shrink-0"
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
      }}
    >
      <span
        className="material-symbols-rounded text-[19px]"
        style={{
          color,
          fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 20",
        }}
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
    monthDays,
    bestStepsDay,
    streakDays,
    readinessScore,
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

  // Separate full-screen navigation stack (NO pop-up dialogs!)
  const [pageStack, setPageStack] = useState<ProfileSubPage[]>([]);
  const activePage = pageStack.length > 0 ? pageStack[pageStack.length - 1] : null;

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
  const isMaterial = false;
  const mint = isLight ? '#059669' : '#66DA8E';
  const sky = isLight ? '#0284C7' : '#70C2FF';
  const violet = isLight ? '#6D28D9' : '#A78BFA';

  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const parsedCloudError = useMemo(() => extractSha1Fingerprint(cloudError), [cloudError]);

  const activeAccent = useMemo(
    () => resolveAccentTokens(settings.colorPlate, settings.accent, settings.customAccentHex),
    [settings.colorPlate, settings.accent, settings.customAccentHex]
  );

  const designThemeLabel = useMemo(() => {
    const match = DESIGN_THEME_OPTIONS.find((opt) => opt.id === settings.designTheme);
    return match ? match.label : 'Liquid Glass';
  }, [settings.designTheme]);

  const totalWorkouts = useMemo(
    () => monthDays.reduce((sum, d) => sum + d.workouts.length, 0),
    [monthDays]
  );

  const scoreSummary = useMemo(
    () =>
      computeProfileScoreSummary({
        unlockedBadges,
        streakDays,
        bestStepsCount: bestStepsDay?.stepsCount ?? 0,
        todayReadiness: readinessScore,
        totalWorkouts,
      }),
    [unlockedBadges, streakDays, bestStepsDay, readinessScore, totalWorkouts]
  );

  const pushPage = useCallback((page: ProfileSubPage) => {
    setPageStack((prev) => {
      if (prev[prev.length - 1] === page) return prev;
      void triggerSectionHaptic();
      return [...prev, page];
    });
  }, []);

  const popPage = useCallback(() => {
    setPageStack((prev) => {
      if (prev.length === 0) return prev;
      void triggerBackHaptic();
      return prev.slice(0, -1);
    });
  }, []);

  // Lock background scroll & support Escape key while a full-screen sub-page is open
  useEffect(() => {
    if (!activePage) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        popPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activePage, popPage]);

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
    a.download = `zestia-health-backup-${new Date().toISOString().slice(0, 10)}.json`;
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

  const lastCheckedLabel = lastCheckedAt ? formatRelativeTime(lastCheckedAt) : 'Tap to check';
  const updateBadgeColor = availableRelease ? sky : mint;
  const updateBadgeIcon = checkingUpdate
    ? 'sync'
    : availableRelease
    ? 'system_update'
    : 'verified';

  return (
    <div className="relative">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Primary Profile Overview (no duplicate Settings icon, no Activity grid, Update section last) */}
      <ProfileHeroSection
        profile={profile}
        unlockedBadges={unlockedBadges}
        streakDays={streakDays}
        bestStepsDay={bestStepsDay}
        scoreSummary={scoreSummary}
        authConnected={Boolean(authUser)}
        cloudSyncing={cloudSyncing}
        designThemeLabel={designThemeLabel}
        accentColor={activeAccent.tokens.primary}
        weightUnit={settings.units.weight}
        currentVersion={currentVersion}
        currentBuild={currentBuild}
        checkingUpdate={checkingUpdate}
        updateCooldownActive={updateCooldownActive}
        availableUpdateTag={availableRelease?.versionTag ?? null}
        lastCheckedLabel={lastCheckedLabel}
        isLight={isLight}
        reduceMotion={settings.reduceMotion}
        onOpenPage={pushPage}
        onOpenAchievements={() => setActiveSheet('achievements')}
        onTriggerPhotoUpload={() => photoInputRef.current?.click()}
        onCheckUpdate={() => void checkNow({ force: true })}
        onOpenAvailableUpdate={openUpdateSheet}
      />

      {/* Separate Full-Screen Pages (zero pop-ups / modal overlays!) */}
      <AnimatePresence mode="wait">
        {/* 1. SETTINGS HUB PAGE */}
        {activePage === 'settings_hub' && (
          <M3ExpressivePage
            key="page-settings-hub"
            title="Settings"
            subtitle="Account, appearance & system"
            onBack={popPage}
            backLabel="Back to Profile"
            reduceMotion={settings.reduceMotion}
          >
            <div className="m3e-group">
              <button
                type="button"
                onClick={() => pushPage('profile_settings')}
                className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <IosRowIcon icon="person" color={sky} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold oneui-text-primary leading-tight">
                      Profile Settings
                    </p>
                    <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                      Google account, personal details &amp; daily goals
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[11.5px] font-medium oneui-text-secondary">
                    {authUser ? 'Synced' : 'Local'}
                  </span>
                  <span className="material-symbols-rounded text-[19px] opacity-40">
                    chevron_right
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => pushPage('customization')}
                className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <IosRowIcon icon="palette" color={violet} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold oneui-text-primary leading-tight">
                      Customization
                    </p>
                    <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                      Theme, color mode, accent &amp; widgets
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: activeAccent.tokens.primary }}
                  />
                  <span className="material-symbols-rounded text-[19px] opacity-40">
                    chevron_right
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => pushPage('preferences')}
                className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <IosRowIcon icon="tune" color="#94A3B8" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold oneui-text-primary leading-tight">
                      Preferences &amp; System
                    </p>
                    <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                      Units, reminders, sensors, backup &amp; support
                    </p>
                  </div>
                </div>
                <span className="material-symbols-rounded text-[19px] opacity-40 shrink-0">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={() => pushPage('updates')}
                className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <IosRowIcon icon="system_update" color={mint} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold oneui-text-primary leading-tight">
                      Software update
                    </p>
                    <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                      {availableRelease
                        ? `Update ${availableRelease.versionTag} ready`
                        : `v${currentVersion} · Up to date`}
                    </p>
                  </div>
                </div>
                <span className="material-symbols-rounded text-[19px] opacity-40 shrink-0">
                  chevron_right
                </span>
              </button>
            </div>
          </M3ExpressivePage>
        )}

        {/* 2. PROFILE SETTINGS PAGE (Google Account + Personal Details + Daily Targets) */}
        {activePage === 'profile_settings' && (
          <M3ExpressivePage
            key="page-profile-settings"
            title="Profile Settings"
            subtitle="Google account, personal details & goals"
            onBack={popPage}
            backLabel="Back from Profile Settings"
            reduceMotion={settings.reduceMotion}
          >
            <div>
              <SectionTitle title="Google Account & Cloud Sync" />
              <div className="m3e-group">
                {!authReady ? (
                  <div className="m3e-item m3e-auto-item p-4 text-[12.5px] oneui-text-secondary">
                    Checking Google sign-in session...
                  </div>
                ) : authUser ? (
                  <>
                    <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {sanitizeImageSrc(authUser.photoURL) ? (
                          <img
                            src={sanitizeImageSrc(authUser.photoURL)!}
                            alt={authUser.displayName || 'Google User'}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover shrink-0 ring-1 ring-white/20"
                          />
                        ) : (
                          <div
                            className="w-11 h-11 rounded-full flex items-center justify-center text-[15px] font-bold shrink-0"
                            style={{ backgroundColor: mint, color: isLight ? '#fff' : '#06150E' }}
                          >
                            {profile.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[14px] font-bold oneui-text-primary truncate">
                              {authUser.displayName || profile.name}
                            </p>
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                              style={{
                                backgroundColor: `color-mix(in srgb, ${mint} 16%, transparent)`,
                                color: mint,
                              }}
                            >
                              {cloudSyncing ? 'Syncing' : 'Synced'}
                            </span>
                          </div>
                          <p className="text-[11.5px] oneui-text-secondary truncate">
                            {authUser.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void signOutAccount()}
                        className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] oneui-text-primary shrink-0 cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>

                    <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="text-[13.5px] font-semibold oneui-text-primary">
                          Automatic Cloud Backup
                        </p>
                        <p className="text-[11.5px] oneui-text-secondary">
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
                              window.setTimeout(
                                () => setSyncCooldownActive(false),
                                ACTION_COOLDOWN_MS
                              );
                            }
                          }}
                          className="m3e-stadium-btn min-h-[38px] px-4 text-[12px] disabled:opacity-60 cursor-pointer"
                          style={{ backgroundColor: mint, color: isLight ? '#fff' : '#06150E' }}
                        >
                          {cloudSyncing
                            ? 'Syncing...'
                            : syncCooldownActive
                            ? 'Synced'
                            : 'Sync Now'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAutoCloudSync(!settings.autoCloudSync)}
                          className="m3e-stadium-btn min-h-[38px] px-3.5 text-[12px] cursor-pointer"
                          style={{
                            backgroundColor: settings.autoCloudSync
                              ? `color-mix(in srgb, ${mint} 20%, transparent)`
                              : 'var(--m3e-chip-bg)',
                            color: settings.autoCloudSync ? mint : 'var(--text-secondary)',
                          }}
                        >
                          {settings.autoCloudSync ? 'Auto' : 'Manual'}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="m3e-item m3e-auto-item p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="text-[14.5px] font-bold oneui-text-primary">
                          Sync with Google Account
                        </p>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full oneui-subsurface text-[10px] font-semibold oneui-text-secondary">
                          Local Mode
                        </span>
                      </div>
                      <p className="text-[12px] oneui-text-secondary leading-relaxed">
                        Optional cloud backup &amp; cross-device sync for daily metrics and weight
                        logs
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
                      className="m3e-stadium-btn min-h-[44px] px-5 text-[12.5px] flex items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-60 cursor-pointer border"
                      style={{
                        backgroundColor: isLight ? '#0F172A' : '#F1F5F3',
                        color: isLight ? '#FFFFFF' : '#0B0F0E',
                        borderColor: isLight
                          ? 'rgba(15, 23, 42, 0.1)'
                          : 'rgba(255, 255, 255, 0.14)',
                      }}
                    >
                      <span className="material-symbols-rounded text-[17px]">login</span>
                      <span>{authBusy ? 'Connecting...' : 'Continue with Google'}</span>
                    </button>
                  </div>
                )}

                {cloudError && (
                  <div
                    role="alert"
                    className="m3e-item m3e-auto-item p-3.5 flex flex-col gap-2 min-w-0 overflow-hidden"
                    style={{
                      backgroundColor: authCancelled
                        ? 'color-mix(in srgb, #F59E0B 10%, var(--m3e-surface))'
                        : 'color-mix(in srgb, #EF4444 10%, var(--m3e-surface))',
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
                          className="shrink-0 px-2.5 py-1 rounded-full ios-glass-card text-[11px] font-semibold oneui-text-primary whitespace-nowrap cursor-pointer"
                        >
                          {copiedSha1 ? 'Copied' : 'Copy SHA-1'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <SectionTitle title="Personal Details & Metrics" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      aria-label="Upload profile photo"
                      className="pebble-spring relative w-14 h-14 rounded-full overflow-hidden oneui-subsurface flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {sanitizeImageSrc(profile.photoDataUrl) ? (
                        <img
                          src={sanitizeImageSrc(profile.photoDataUrl)!}
                          alt={profile.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[18px] font-bold" style={{ color: mint }}>
                          {profile.initials}
                        </span>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => updateProfile({ name: e.target.value })}
                        onBlur={(e) => {
                          if (!e.target.value.trim()) {
                            updateProfile({ name: 'Zestia Member' });
                          }
                        }}
                        maxLength={36}
                        aria-label="Full name"
                        className="w-full bg-transparent text-[16px] font-bold oneui-text-primary focus:outline-none border-b border-transparent focus:border-[var(--accent-primary)]"
                      />
                      <p className="text-[11.5px] oneui-text-secondary mt-0.5 tabular-nums">
                        Tap avatar to update photo · {bmi.category}
                      </p>
                    </div>
                  </div>
                  {profile.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => updateProfile({ photoDataUrl: null })}
                      className="text-[12px] oneui-text-secondary hover:oneui-text-primary px-2 py-1 shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="m3e-item m3e-auto-item grid grid-cols-4 divide-x oneui-divider">
                  <label className="p-3.5 flex flex-col gap-0.5">
                    <span className="ios-micro-label oneui-text-secondary">Height</span>
                    <div className="flex items-baseline gap-0.5">
                      <input
                        type="number"
                        min={100}
                        max={235}
                        value={profile.heightCm}
                        onChange={(e) =>
                          updateProfile({
                            heightCm: Math.max(100, Number(e.target.value) || 170),
                          })
                        }
                        className="w-12 bg-transparent text-[15px] font-bold oneui-text-primary focus:outline-none tabular-nums"
                      />
                      <span className="text-[10px] oneui-text-secondary">cm</span>
                    </div>
                  </label>
                  <div className="p-3.5 flex flex-col gap-0.5">
                    <span className="ios-micro-label oneui-text-secondary">Weight</span>
                    <p className="text-[15px] font-bold oneui-text-primary tabular-nums whitespace-nowrap">
                      {formatWeight(profile.weightKg, settings.units.weight)}
                    </p>
                  </div>
                  <label className="p-3.5 flex flex-col gap-0.5">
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
                  <div className="p-3.5 flex flex-col gap-0.5">
                    <span className="ios-micro-label oneui-text-secondary">BMI</span>
                    <p className="text-[15px] font-bold tabular-nums" style={{ color: mint }}>
                      {bmi.value}
                    </p>
                  </div>
                </div>

                <div className="m3e-item m3e-auto-item p-4 flex flex-col gap-2">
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
                          className={`relative min-h-[36px] px-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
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
              </div>
            </div>

            <div>
              <SectionTitle title="Daily Targets" />
              <div className="m3e-group">
                <TargetStepperRow
                  title="Steps"
                  value={`${targets.steps.toLocaleString()} steps`}
                  valueColor="#66DA8E"
                  onDecrease={() => updateTargets({ steps: targets.steps - 1000 })}
                  onIncrease={() => updateTargets({ steps: targets.steps + 1000 })}
                />
                <TargetStepperRow
                  title="Water"
                  value={formatWater(targets.waterMl, settings.units.water)}
                  valueColor="#70C2FF"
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
                  valueColor="#EC9A6A"
                  onDecrease={() => updateTargets({ calories: targets.calories - 100 })}
                  onIncrease={() => updateTargets({ calories: targets.calories + 100 })}
                />
              </div>
            </div>
          </M3ExpressivePage>
        )}

        {/* 3. CUSTOMIZATION PAGE */}
        {activePage === 'customization' && (
          <M3ExpressivePage
            key="page-customization"
            title="Customization"
            subtitle="Theme, colors, text size & widgets"
            onBack={popPage}
            backLabel="Back from Customization"
            reduceMotion={settings.reduceMotion}
            trailing={
              <button
                type="button"
                onClick={() => {
                  resetAppearanceDefaults();
                  setHexDraft('#0A84FF');
                }}
                className="m3e-stadium-btn min-h-[36px] px-3.5 text-[12px] oneui-text-primary cursor-pointer"
                style={{ backgroundColor: 'var(--m3e-chip-bg)' }}
              >
                Reset
              </button>
            }
          >
            <div>
              <SectionTitle title="Design Style" />
              <div className="m3e-group">
                {DESIGN_THEME_OPTIONS.map((themeOpt) => {
                  const active = settings.designTheme === themeOpt.id;
                  return (
                    <button
                      key={themeOpt.id}
                      type="button"
                      onClick={() => updateDesignTheme(themeOpt.id)}
                      aria-pressed={active}
                      className="m3e-item m3e-auto-item w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-primary)',
                              backgroundColor: isLight
                                ? 'color-mix(in srgb, var(--accent-primary) 9%, #FFFFFF)'
                                : 'color-mix(in srgb, var(--accent-primary) 11%, rgba(18,23,23,0.95))',
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <IosRowIcon
                          icon={themeOpt.icon}
                          color={
                            themeOpt.id === 'snow_animated'
                              ? isLight
                                ? '#0284C7'
                                : '#7DD3FC'
                              : activeAccent.tokens.primary
                          }
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[14.5px] font-semibold oneui-text-primary leading-tight">
                              {themeOpt.label}
                            </p>
                            {themeOpt.badge && (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold leading-none whitespace-nowrap border"
                                style={{
                                  backgroundColor: isLight
                                    ? 'rgba(2, 132, 199, 0.1)'
                                    : 'rgba(125, 211, 252, 0.14)',
                                  borderColor: isLight
                                    ? 'rgba(2, 132, 199, 0.24)'
                                    : 'rgba(125, 211, 252, 0.28)',
                                  color: isLight ? '#0369A1' : '#BAE6FD',
                                }}
                              >
                                <span
                                  aria-hidden="true"
                                  className="material-symbols-rounded leading-none shrink-0"
                                  style={{
                                    fontSize: 13,
                                    fontVariationSettings: "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 20",
                                  }}
                                >
                                  ac_unit
                                </span>
                                {themeOpt.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] oneui-text-secondary leading-snug mt-1">
                            {themeOpt.description}
                          </p>
                        </div>
                      </div>
                      {active && (
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                          style={{ backgroundColor: activeAccent.tokens.primary, color: '#fff' }}
                        >
                          <span className="material-symbols-rounded text-[15px]">check</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <SectionTitle title="Color Mode" />
              <div className="m3e-item m3e-item-only p-3 grid grid-cols-2 gap-2">
                {THEME_OPTIONS.map((t) => {
                  const active = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateTheme(t.id)}
                      aria-pressed={active}
                      className="m3e-stadium-btn min-h-[44px] px-3 text-[13px] flex items-center justify-center gap-1.5 border cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: mint,
                              color: isLight ? '#FFFFFF' : '#06150E',
                              borderColor: 'transparent',
                            }
                          : {
                              backgroundColor: 'var(--m3e-chip-bg)',
                              color: 'var(--text-secondary)',
                              borderColor: 'var(--m3e-border)',
                            }
                      }
                    >
                      <span aria-hidden="true" className="material-symbols-rounded text-[17px]">
                        {active ? 'check' : t.icon}
                      </span>
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <SectionTitle title="Accent Color" />
              <div className="m3e-item m3e-item-only p-4 flex flex-col gap-3">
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
                        className="rounded-[18px] px-3 py-2.5 flex items-center gap-2.5 text-left border transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? `color-mix(in srgb, ${plate.primary} 12%, var(--m3e-surface))`
                            : 'var(--m3e-chip-bg)',
                          borderColor: active ? plate.primary : 'var(--m3e-border)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 rounded-full shrink-0 border border-white/25 flex items-center justify-center"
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
                          <span className="text-[10.5px] oneui-text-secondary block truncate">
                            {plate.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2.5 border-t oneui-divider flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 relative border border-white/20">
                      <input
                        type="color"
                        aria-label="Custom accent color picker"
                        value={normalizeHexColor(hexDraft) ?? activeAccent.tokens.primary}
                        onChange={(e) => handleHexInputChange(e.target.value)}
                        className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] cursor-pointer border-0 bg-transparent p-0"
                      />
                    </span>
                    <div>
                      <span className="text-[13px] font-semibold oneui-text-primary block">
                        Custom Color
                      </span>
                      <span className="text-[11px] oneui-text-secondary block">
                        {settings.customAccentHex || 'Pick any accent hex'}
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
                        className="min-h-[34px] px-3 rounded-full oneui-subsurface text-[11px] font-semibold oneui-text-secondary cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <SectionTitle title="Display & Accessibility" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="text_fields" color={sky} />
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
                          className={`relative min-h-[36px] px-3 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer ${
                            active ? 'oneui-text-primary' : 'oneui-text-secondary'
                          }`}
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

                <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="accessibility_new" color={violet} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Reduce Motion
                      </p>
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
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between px-1.5 pt-2 mb-1.5">
                <span className="ios-micro-label oneui-text-secondary">Today Widgets</span>
                <button
                  type="button"
                  onClick={resetHomeLayout}
                  className="text-[12px] font-semibold cursor-pointer"
                  style={{ color: mint }}
                >
                  Reset order
                </button>
              </div>
              <div className="m3e-group">
                {settings.homeCards.map((card, index) => (
                  <div
                    key={card.id}
                    className="m3e-item m3e-auto-item px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <span
                      className={`text-[13.5px] font-semibold truncate ${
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
                        className="w-8 h-8 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-[16px]">arrow_upward</span>
                      </button>
                      <button
                        type="button"
                        disabled={index === settings.homeCards.length - 1}
                        onClick={() => moveHomeCard(card.id, 'down')}
                        aria-label={`Move ${card.label} down`}
                        className="w-8 h-8 rounded-full oneui-subsurface flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-[16px]">
                          arrow_downward
                        </span>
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
              </div>
            </div>
          </M3ExpressivePage>
        )}

        {/* 4. PREFERENCES & SYSTEM PAGE */}
        {activePage === 'preferences' && (
          <M3ExpressivePage
            key="page-preferences"
            title="Preferences & System"
            subtitle="Units, reminders, sensors & backup"
            onBack={popPage}
            backLabel="Back from Preferences"
            reduceMotion={settings.reduceMotion}
          >
            <div>
              <SectionTitle title="Measurement Units" />
              <div className="m3e-group">
                <UnitToggleRow
                  label="Distance"
                  icon="straighten"
                  color={sky}
                  options={['km', 'mi'] as const}
                  active={settings.units.distance}
                  isMaterial={isMaterial}
                  onSelect={(u) => updateUnits({ distance: u })}
                />
                <UnitToggleRow
                  label="Weight"
                  icon="monitor_weight"
                  color={mint}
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
              </div>
            </div>

            <div>
              <SectionTitle title="Notifications & Reminders" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="notifications_active" color={sky} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Water Reminder
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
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
                        updateNotifications({
                          waterEnabled: !settings.notifications.waterEnabled,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="bedtime" color={violet} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Bedtime Reminder
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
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
                      updateNotifications({
                        bedtimeEnabled: !settings.notifications.bedtimeEnabled,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div>
              <SectionTitle title="Hardware Sensors & Health" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="directions_walk" color={mint} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Background Step Service
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
                        Keep counting steps when app is closed
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.backgroundStepService}
                    label="Toggle background step service"
                    reduceMotion={settings.reduceMotion}
                    isMaterial={isMaterial}
                    onToggle={() =>
                      void toggleBackgroundStepService(!settings.backgroundStepService)
                    }
                  />
                </div>

                <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="health_and_safety" color="#FF6B6B" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Google Health Connect
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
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
                      className="m3e-stadium-btn min-h-[38px] px-4 text-[12px] cursor-pointer"
                      style={{ backgroundColor: mint, color: isLight ? '#fff' : '#06150E' }}
                    >
                      Permissions
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const summary = await syncHealthConnect();
                        setHcMessage(summary.message ?? null);
                      }}
                      className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] oneui-text-primary cursor-pointer"
                    >
                      Sync Vitals
                    </button>
                  </div>
                </div>
                {hcMessage && (
                  <div className="m3e-item m3e-auto-item px-4 py-2.5 text-[11.5px] text-[#70C2FF] break-words">
                    {hcMessage}
                  </div>
                )}
              </div>
            </div>

            <div>
              <SectionTitle title="Data & Backup" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="download" color={sky} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Export JSON Backup
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
                        Save all health logs and profile locally
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] oneui-text-primary cursor-pointer"
                  >
                    Export
                  </button>
                </div>

                <div className="m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="upload" color={mint} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Restore from JSON
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
                        Import previously saved backup file
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => restoreInputRef.current?.click()}
                    className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] oneui-text-primary cursor-pointer"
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
                  <div className="m3e-item m3e-auto-item px-4 py-2.5 text-[12px] text-[#66DA8E]">
                    {dataMessage}
                  </div>
                )}

                <div
                  className={`m3e-item m3e-auto-item p-4 flex items-center justify-between gap-3 ${
                    confirmReset ? 'flex-wrap' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <IosRowIcon icon="restart_alt" color="#FF6B6B" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#FF7A59]">
                        Factory Reset All Data
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary">
                        Wipes local storage and restarts onboarding
                      </p>
                    </div>
                  </div>
                  {confirmReset ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void resetAllData()}
                        className="m3e-stadium-btn min-h-[38px] px-4 bg-[#FF375F] text-white text-[12px] cursor-pointer"
                      >
                        Confirm Wipe
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="m3e-stadium-btn min-h-[38px] px-4 oneui-subsurface text-[12px] text-[#FF7A59] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <SectionTitle title="Feedback & Support" />
              <FeedbackCard
                authUser={authUser}
                designTheme={settings.designTheme}
                appVersion={currentVersion}
                appBuild={currentBuild}
                reduceMotion={settings.reduceMotion}
              />
            </div>
          </M3ExpressivePage>
        )}

        {/* 5. GOOGLE MATERIAL 3 EXPRESSIVE SOFTWARE UPDATE PAGE */}
        {activePage === 'updates' && (
          <M3ExpressivePage
            key="page-updates"
            title="Software update"
            subtitle="System & app updates"
            onBack={popPage}
            backLabel="Back from Software update"
            reduceMotion={settings.reduceMotion}
            maxWidthClass="max-w-2xl"
          >
            {/* Expressive Hero Card */}
            <section
              className="rounded-[32px] p-6 sm:p-7 flex flex-col items-center text-center gap-4 border"
              style={{
                backgroundColor: isLight ? '#FFFFFF' : 'rgba(18, 24, 23, 0.96)',
                borderColor: availableRelease
                  ? `color-mix(in srgb, ${sky} 34%, transparent)`
                  : 'var(--m3e-border)',
                backgroundImage: isLight
                  ? undefined
                  : `radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, ${updateBadgeColor} 9%, transparent) 0%, transparent 62%)`,
              }}
            >
              <M3ExpressiveBadge
                icon={updateBadgeIcon}
                color={updateBadgeColor}
                size={88}
                filled={!checkingUpdate}
                spin={checkingUpdate}
              />

              <div className="flex flex-col items-center gap-1.5">
                <span
                  className="px-3 py-1 rounded-full text-[11.5px] font-semibold leading-none"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${updateBadgeColor} 15%, transparent)`,
                    color: updateBadgeColor,
                  }}
                >
                  {checkingUpdate
                    ? 'Checking for updates...'
                    : availableRelease
                    ? `Update ${availableRelease.versionTag} available`
                    : 'Your app is up to date'}
                </span>

                <h2 className="ios-display-title text-[28px] sm:text-[32px] font-bold oneui-text-primary tabular-nums tracking-[-0.03em] leading-tight mt-1">
                  Zestia Health
                </h2>
                <p className="font-mono text-[13px] oneui-text-secondary tabular-nums">
                  {formatDisplayVersion(currentVersion, currentBuild)} · Checked {lastCheckedLabel}
                </p>
              </div>

              {checkingUpdate && (
                <div className="w-full max-w-sm pt-1">
                  <M3WavyProgress indeterminate color={updateBadgeColor} height={16} />
                </div>
              )}

              <div className="w-full max-w-sm flex flex-col sm:flex-row gap-2.5 pt-1">
                {availableRelease ? (
                  <button
                    type="button"
                    onClick={openUpdateSheet}
                    className="m3e-stadium-btn flex-1 px-5 text-[14px] flex items-center justify-center gap-2 cursor-pointer"
                    style={{
                      backgroundColor: sky,
                      color: isLight ? '#FFFFFF' : '#051524',
                    }}
                  >
                    <span className="material-symbols-rounded text-[19px]">download</span>
                    <span>View &amp; install</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={checkingUpdate || updateCooldownActive}
                    onClick={() => void checkNow({ force: true })}
                    className="m3e-stadium-btn flex-1 px-5 text-[14px] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    style={{
                      backgroundColor: mint,
                      color: isLight ? '#FFFFFF' : '#06150E',
                    }}
                  >
                    <span
                      className={`material-symbols-rounded text-[19px] ${
                        checkingUpdate ? 'animate-spin' : ''
                      }`}
                    >
                      refresh
                    </span>
                    <span>
                      {checkingUpdate
                        ? 'Checking...'
                        : updateCooldownActive
                        ? 'Checked just now'
                        : 'Check for updates'}
                    </span>
                  </button>
                )}
              </div>

              {availableRelease?.apkSizeBytes && (
                <p className="text-[11.5px] font-mono oneui-text-secondary tabular-nums">
                  Package size: {formatBytes(availableRelease.apkSizeBytes)}
                </p>
              )}
            </section>

            {/* M3 Expressive Segmented What's New Highlights */}
            <div>
              <div className="flex items-center justify-between px-1.5 mb-1.5">
                <span className="ios-micro-label oneui-text-secondary">
                  What&apos;s new in {currentVersion}
                </span>
                <span className="font-mono text-[10.5px] oneui-text-secondary">
                  {CURRENT_RELEASE_HIGHLIGHTS.length} highlights
                </span>
              </div>
              <div className="m3e-group">
                {CURRENT_RELEASE_HIGHLIGHTS.map((item) => (
                  <div
                    key={item.title}
                    className="m3e-item m3e-auto-item px-4 py-3.5 flex items-start gap-3"
                  >
                    <span
                      className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${mint} 14%, transparent)`,
                      }}
                    >
                      <span
                        className="material-symbols-rounded text-[17px]"
                        style={{ color: mint }}
                        aria-hidden="true"
                      >
                        auto_awesome
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold oneui-text-primary leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[12px] oneui-text-secondary leading-relaxed mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* M3 Expressive Update Settings Group */}
            <div>
              <SectionTitle title="Update settings" />
              <div className="m3e-group">
                <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="autorenew" color={mint} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Auto-check on launch
                      </p>
                      <p className="text-[11.5px] oneui-text-secondary leading-snug mt-0.5">
                        Check GitHub Releases automatically when opening the app
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={autoCheckOnLaunch}
                    label="Toggle auto check for updates"
                    reduceMotion={settings.reduceMotion}
                    isMaterial={true}
                    isLight={isLight}
                    onToggle={() => toggleAutoCheckOnLaunch(!autoCheckOnLaunch)}
                  />
                </div>

                <a
                  href={sanitizeExternalUrl(
                    availableRelease?.releaseUrl,
                    'https://github.com/oceanrover/Health-trackx/releases'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IosRowIcon icon="article" color={sky} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold oneui-text-primary">
                        Release channel
                      </p>
                      <p className="text-[11.5px] font-mono oneui-text-secondary truncate">
                        oceanrover/Health-trackx
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-rounded text-[18px] oneui-text-secondary shrink-0">
                    open_in_new
                  </span>
                </a>
              </div>
            </div>

            {updateStatusMessage && !availableRelease && (
              <p className="text-[12px] oneui-text-secondary text-center px-2">
                {updateStatusMessage}
              </p>
            )}
          </M3ExpressivePage>
        )}
      </AnimatePresence>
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
    <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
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
          className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center cursor-pointer"
        >
          <span className="material-symbols-rounded text-[18px]">remove</span>
        </button>
        <button
          type="button"
          onClick={onIncrease}
          aria-label={`Increase ${title}`}
          className="pebble-spring w-10 h-10 rounded-full oneui-subsurface flex items-center justify-center cursor-pointer"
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
    <div className="m3e-item m3e-auto-item px-4 py-3.5 flex items-center justify-between gap-3">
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
              className={`relative min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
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
                <span
                  aria-hidden="true"
                  className="material-symbols-rounded text-[14px] relative z-10"
                >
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
  isLight = false,
  onToggle,
}: {
  checked: boolean;
  label: string;
  reduceMotion: boolean;
  isMaterial: boolean;
  isLight?: boolean;
  onToggle: () => void;
}) {
  if (isMaterial) {
    const activeTrack = isLight ? '#059669' : '#66DA8E';
    const inactiveTrack = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
    const inactiveBorder = isLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.25)';
    const activeThumb = isLight ? '#FFFFFF' : '#06150E';
    const inactiveThumb = isLight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.65)';
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className="w-[52px] h-[32px] rounded-full relative flex items-center shrink-0 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        style={{
          backgroundColor: checked ? activeTrack : inactiveTrack,
          border: checked ? '2px solid transparent' : `2px solid ${inactiveBorder}`,
        }}
      >
        <motion.span
          animate={{
            x: checked ? 22 : 4,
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
            backgroundColor: checked ? activeThumb : inactiveThumb,
          }}
        >
          {checked && (
            <span
              aria-hidden="true"
              className="material-symbols-rounded text-[15px] font-bold leading-none"
              style={{ color: activeTrack }}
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
      className={`pebble-spring w-[50px] h-[28px] rounded-full transition-colors duration-200 relative p-[3px] flex items-center shrink-0 cursor-pointer ${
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
