import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Capacitor } from '@capacitor/core';
import { triggerBackHaptic, triggerSectionHaptic } from '../services/sensors/sensorBridge';
import { BACK_PRIORITY, appBackStack } from '../utils/backNavigation';
import {
  type ApkDownloadProgress,
  type AppReleaseInfo,
  cancelApkUpdateDownload,
  canInstallUnknownApps,
  checkForAppUpdate,
  downloadAndInstallApkUpdate,
  getCurrentAppVersion,
  getLastCheckTimestamp,
  installCachedApkUpdate,
  openUnknownAppsSettings,
  subscribeAppResume,
} from '../services/updater/appUpdater';
import {
  ACTION_COOLDOWN_MS,
  GENERIC_SERVICE_ERROR,
  isCooldownActive,
} from '../utils/inputSecurity';

export type UpdateDownloadState =
  | 'idle'
  | 'downloading'
  | 'permission_required'
  | 'signature_mismatch'
  | 'installing'
  | 'error';

const AUTO_CHECK_STORAGE_KEY = 'aether_auto_check_updates_enabled';
const DISMISSED_TAG_STORAGE_KEY = 'aether_dismissed_update_tag';

function readDismissedTag(): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(DISMISSED_TAG_STORAGE_KEY);
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function writeDismissedTag(tag: string | null): void {
  try {
    if (typeof localStorage !== 'undefined') {
      if (tag) {
        localStorage.setItem(DISMISSED_TAG_STORAGE_KEY, tag);
      } else {
        localStorage.removeItem(DISMISSED_TAG_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage error
  }
}

interface AppUpdaterContextValue {
  currentVersion: string;
  currentBuild: string;
  isNativeAndroid: boolean;
  checking: boolean;
  manualCooldownActive: boolean;
  statusMessage: string | null;
  availableRelease: AppReleaseInfo | null;
  sheetOpen: boolean;
  downloadState: UpdateDownloadState;
  progress: ApkDownloadProgress;
  downloadError: string | null;
  lastCheckedAt: number | null;
  autoCheckOnLaunch: boolean;
  toggleAutoCheckOnLaunch: (enabled: boolean) => void;
  openUpdateSheet: () => void;
  checkNow: (opts?: { force?: boolean; silent?: boolean }) => Promise<void>;
  dismissSheet: () => void;
  startUpdate: () => Promise<void>;
  cancelUpdate: () => Promise<void>;
  openInstallPermissionSettings: () => Promise<void>;
  retryInstallCached: () => Promise<void>;
}

const AppUpdaterContext = createContext<AppUpdaterContextValue | null>(null);

export function AppUpdaterProvider({
  children,
  autoCheckEnabled,
}: {
  children: React.ReactNode;
  autoCheckEnabled: boolean;
}) {
  const [currentVersion, setCurrentVersion] = useState('1.0.0');
  const [currentBuild, setCurrentBuild] = useState('1');
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [availableRelease, setAvailableRelease] = useState<AppReleaseInfo | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [downloadState, setDownloadState] = useState<UpdateDownloadState>('idle');
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [autoCheckOnLaunch, setAutoCheckOnLaunch] = useState<boolean>(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const val = localStorage.getItem(AUTO_CHECK_STORAGE_KEY);
        if (val !== null) return val === 'true';
      }
    } catch {
      // Ignore storage error
    }
    return true;
  });
  const [progress, setProgress] = useState<ApkDownloadProgress>({
    progress: 0,
    bytesDownloaded: 0,
    totalBytes: -1,
  });
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [manualCooldownActive, setManualCooldownActive] = useState(false);
  const lastManualCheckAtRef = useRef<number | null>(null);
  const cooldownTimerRef = useRef<number | null>(null);
  const hasAutoCheckedRef = useRef(false);
  const checkingRef = useRef(false);
  const isNativeAndroid = Capacitor.isNativePlatform();

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getCurrentAppVersion().then(({ version, build }) => {
      if (cancelled) return;
      setCurrentVersion(version);
      setCurrentBuild(build);
    });
    void getLastCheckTimestamp().then((ts) => {
      if (cancelled || !ts) return;
      setLastCheckedAt(ts);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleAutoCheckOnLaunch = useCallback((enabled: boolean) => {
    setAutoCheckOnLaunch(enabled);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(AUTO_CHECK_STORAGE_KEY, String(enabled));
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const checkNow = useCallback(
    async (opts?: { force?: boolean; silent?: boolean }) => {
      const force = opts?.force ?? true;
      const silent = Boolean(opts?.silent);
      if (checkingRef.current) {
        return;
      }
      if (!silent && isCooldownActive(lastManualCheckAtRef.current)) {
        return;
      }
      checkingRef.current = true;
      setChecking(true);
      if (!silent) {
        setStatusMessage(null);
      }

      try {
        const result = await checkForAppUpdate({ force });
        setCurrentVersion(result.currentVersion);
        const ts = await getLastCheckTimestamp();
        if (ts) setLastCheckedAt(ts);

        if (result.status === 'update_available') {
          setAvailableRelease(result.release);
          setDownloadState('idle');
          setDownloadError(null);
          setProgress({
            progress: 0,
            bytesDownloaded: 0,
            totalBytes: result.release.apkSizeBytes ?? -1,
          });
          setStatusMessage(`Update ${result.release.versionTag} available`);

          const dismissedTag = readDismissedTag();
          const shouldAutoPresent =
            !silent || (isNativeAndroid && dismissedTag !== result.release.versionTag);
          if (shouldAutoPresent) {
            setSheetOpen(true);
          }
          return;
        }

        if (result.status === 'up_to_date') {
          setAvailableRelease(null);
          writeDismissedTag(null);
          if (!silent) {
            setStatusMessage(`You're up to date (v${result.currentVersion}).`);
          }
          return;
        }

        if (result.status === 'cooldown') {
          if (!silent) {
            setStatusMessage(`Checked recently (v${result.currentVersion}).`);
          }
          return;
        }

        if ((result.status === 'offline' || result.status === 'error') && !silent) {
          setStatusMessage(result.message);
        }
      } catch {
        if (!silent) {
          setStatusMessage(GENERIC_SERVICE_ERROR);
        }
      } finally {
        checkingRef.current = false;
        setChecking(false);
        if (!silent) {
          lastManualCheckAtRef.current = Date.now();
          setManualCooldownActive(true);
          if (cooldownTimerRef.current) window.clearTimeout(cooldownTimerRef.current);
          cooldownTimerRef.current = window.setTimeout(() => {
            setManualCooldownActive(false);
          }, ACTION_COOLDOWN_MS);
        }
      }
    },
    [isNativeAndroid]
  );

  const openUpdateSheet = useCallback(() => {
    void triggerSectionHaptic();
    if (availableRelease) {
      setSheetOpen(true);
    } else {
      void checkNow({ force: true, silent: false });
    }
  }, [availableRelease, checkNow]);

  // Automatic silent check on cold startup (respects cooldown; only auto-opens sheet on native Android for unseen releases)
  useEffect(() => {
    if (!autoCheckEnabled || !autoCheckOnLaunch || hasAutoCheckedRef.current) return;
    hasAutoCheckedRef.current = true;
    const timer = window.setTimeout(() => {
      void checkNow({ force: false, silent: true });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autoCheckEnabled, autoCheckOnLaunch, checkNow]);

  // Automatic check when returning to native Android app from background
  useEffect(() => {
    if (!autoCheckOnLaunch) return;
    return subscribeAppResume(() => {
      void checkNow({ force: false, silent: true });
    });
  }, [autoCheckOnLaunch, checkNow]);

  useEffect(() => {
    if (downloadState !== 'permission_required' || !sheetOpen) return;
    return subscribeAppResume(() => {
      void canInstallUnknownApps().then(async (allowed) => {
        if (!allowed) return;
        try {
          const status = await installCachedApkUpdate();
          if (status === 'installing') {
            setDownloadState('installing');
            setDownloadError(null);
          }
        } catch (err) {
          setDownloadState('error');
          setDownloadError(
            err instanceof Error ? err.message : 'Unable to start the Android installer.'
          );
        }
      });
    });
  }, [downloadState, sheetOpen]);

  const dismissSheet = useCallback(() => {
    if (downloadState === 'downloading') {
      void cancelApkUpdateDownload();
      setDownloadState('idle');
    }
    if (availableRelease?.versionTag) {
      writeDismissedTag(availableRelease.versionTag);
    }
    void triggerBackHaptic();
    setSheetOpen(false);
  }, [availableRelease, downloadState]);

  useEffect(() => {
    if (!sheetOpen || !availableRelease) return undefined;
    return appBackStack.register(BACK_PRIORITY.UPDATE_SHEET, () => {
      dismissSheet();
      return true;
    });
  }, [sheetOpen, availableRelease, dismissSheet]);

  const startUpdate = useCallback(async () => {
    if (!availableRelease?.apkUrl) {
      setDownloadState('error');
      setDownloadError('No APK file was found in this GitHub release.');
      return;
    }

    if (!isNativeAndroid) {
      setDownloadState('error');
      setDownloadError('Open the APK download link on an Android device to install.');
      return;
    }

    setDownloadState('downloading');
    setDownloadError(null);
    setProgress({
      progress: 0,
      bytesDownloaded: 0,
      totalBytes: availableRelease.apkSizeBytes ?? -1,
    });

    try {
      const outcome = await downloadAndInstallApkUpdate(
        availableRelease.apkUrl,
        availableRelease.apkName || `Aether-Health-${availableRelease.versionTag}.apk`,
        (p) => setProgress(p)
      );

      if (outcome === 'cancelled') {
        setDownloadState('idle');
      } else if (outcome === 'permission_required') {
        setDownloadState('permission_required');
      } else if (outcome === 'signature_mismatch') {
        setDownloadState('signature_mismatch');
        setDownloadError(
          'Your currently installed build used an older temporary signing key. After one clean reinstall of this release (which locks in the permanent key), all future updates will install directly in-place without uninstalling.'
        );
      } else {
        setDownloadState('installing');
      }
    } catch {
      setDownloadState('error');
      setDownloadError(GENERIC_SERVICE_ERROR);
    }
  }, [availableRelease, isNativeAndroid]);

  const cancelUpdate = useCallback(async () => {
    await cancelApkUpdateDownload();
    setDownloadState('idle');
  }, []);

  const openInstallPermissionSettings = useCallback(async () => {
    await openUnknownAppsSettings();
  }, []);

  const retryInstallCached = useCallback(async () => {
    try {
      const status = await installCachedApkUpdate();
      if (status === 'installing') {
        setDownloadState('installing');
        setDownloadError(null);
      } else if (status === 'permission_required') {
        setDownloadState('permission_required');
        await openUnknownAppsSettings();
      } else if (status === 'signature_mismatch') {
        setDownloadState('signature_mismatch');
        setDownloadError(
          'Your currently installed build used an older temporary signing key. After one clean reinstall of this release (which locks in the permanent key), all future updates will install directly in-place without uninstalling.'
        );
      } else {
        await startUpdate();
      }
    } catch (err) {
      setDownloadState('error');
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to start the Android installer.'
      );
    }
  }, [startUpdate]);

  const value = useMemo<AppUpdaterContextValue>(
    () => ({
      currentVersion,
      currentBuild,
      isNativeAndroid,
      checking,
      manualCooldownActive,
      statusMessage,
      availableRelease,
      sheetOpen,
      downloadState,
      progress,
      downloadError,
      lastCheckedAt,
      autoCheckOnLaunch,
      toggleAutoCheckOnLaunch,
      openUpdateSheet,
      checkNow,
      dismissSheet,
      startUpdate,
      cancelUpdate,
      openInstallPermissionSettings,
      retryInstallCached,
    }),
    [
      currentVersion,
      currentBuild,
      isNativeAndroid,
      checking,
      manualCooldownActive,
      statusMessage,
      availableRelease,
      sheetOpen,
      downloadState,
      progress,
      downloadError,
      lastCheckedAt,
      autoCheckOnLaunch,
      toggleAutoCheckOnLaunch,
      openUpdateSheet,
      checkNow,
      dismissSheet,
      startUpdate,
      cancelUpdate,
      openInstallPermissionSettings,
      retryInstallCached,
    ]
  );

  return <AppUpdaterContext.Provider value={value}>{children}</AppUpdaterContext.Provider>;
}

export function useAppUpdater(): AppUpdaterContextValue {
  const ctx = useContext(AppUpdaterContext);
  if (!ctx) {
    throw new Error('useAppUpdater must be used inside AppUpdaterProvider');
  }
  return ctx;
}
