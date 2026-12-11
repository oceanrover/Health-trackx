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
import {
  type ApkDownloadProgress,
  type AppReleaseInfo,
  cancelApkUpdateDownload,
  canInstallUnknownApps,
  checkForAppUpdate,
  downloadAndInstallApkUpdate,
  getCurrentAppVersion,
  installCachedApkUpdate,
  openUnknownAppsSettings,
  subscribeAppResume,
} from '../services/updater/appUpdater';

export type UpdateDownloadState =
  | 'idle'
  | 'downloading'
  | 'permission_required'
  | 'signature_mismatch'
  | 'installing'
  | 'error';

interface AppUpdaterContextValue {
  currentVersion: string;
  currentBuild: string;
  isNativeAndroid: boolean;
  checking: boolean;
  statusMessage: string | null;
  availableRelease: AppReleaseInfo | null;
  sheetOpen: boolean;
  downloadState: UpdateDownloadState;
  progress: ApkDownloadProgress;
  downloadError: string | null;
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
  const [progress, setProgress] = useState<ApkDownloadProgress>({
    progress: 0,
    bytesDownloaded: 0,
    totalBytes: -1,
  });
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const hasAutoCheckedRef = useRef(false);
  const isNativeAndroid = Capacitor.isNativePlatform();

  useEffect(() => {
    void getCurrentAppVersion().then(({ version, build }) => {
      setCurrentVersion(version);
      setCurrentBuild(build);
    });
  }, []);

  const checkNow = useCallback(async (opts?: { force?: boolean; silent?: boolean }) => {
    const force = opts?.force ?? true;
    const silent = Boolean(opts?.silent);
    setChecking(true);
    if (!silent) {
      setStatusMessage(null);
    }

    try {
      const result = await checkForAppUpdate({ force });
      setCurrentVersion(result.currentVersion);

      if (result.status === 'update_available') {
        setAvailableRelease(result.release);
        setDownloadState('idle');
        setDownloadError(null);
        setProgress({
          progress: 0,
          bytesDownloaded: 0,
          totalBytes: result.release.apkSizeBytes ?? -1,
        });
        setSheetOpen(true);
        setStatusMessage(`Update ${result.release.versionTag} available`);
        return;
      }

      if (result.status === 'up_to_date') {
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
    } catch (err) {
      if (!silent) {
        setStatusMessage(err instanceof Error ? err.message : 'Unable to check for updates.');
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!autoCheckEnabled || hasAutoCheckedRef.current) return;
    hasAutoCheckedRef.current = true;
    const timer = window.setTimeout(() => {
      void checkNow({ force: false, silent: true });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [autoCheckEnabled, checkNow]);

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
    setSheetOpen(false);
  }, [downloadState]);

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
          'This update APK uses a different signing key than your installed app (typical between debug CI builds). Uninstall the old app first after backing up, or install directly from GitHub Releases.'
        );
      } else {
        setDownloadState('installing');
      }
    } catch (err) {
      setDownloadState('error');
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download the update APK.'
      );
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
          'This update APK uses a different signing key than your installed app. Uninstall the old app first or download from GitHub Releases.'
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
      statusMessage,
      availableRelease,
      sheetOpen,
      downloadState,
      progress,
      downloadError,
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
      statusMessage,
      availableRelease,
      sheetOpen,
      downloadState,
      progress,
      downloadError,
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
