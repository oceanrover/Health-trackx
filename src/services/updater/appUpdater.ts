import { App } from '@capacitor/app';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const GITHUB_RELEASES_LATEST_URL =
  'https://api.github.com/repos/oceanrover/Health-trackx/releases/latest';
export const UPDATE_CHECK_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const LAST_CHECK_STORAGE_KEY = 'aether_last_update_check_ms';
const FALLBACK_APP_VERSION = '1.0.0';

interface AppUpdaterNativePlugin {
  canRequestPackageInstalls(): Promise<{ allowed: boolean }>;
  openUnknownAppSourcesSettings(): Promise<{ opened: boolean; error?: string }>;
  checkLatestRelease(): Promise<{
    ok: boolean;
    statusCode: number;
    release?: GitHubLatestReleasePayload;
  }>;
  cancelDownload(): Promise<{ cancelled: boolean }>;
  downloadAndInstallApk(opts: {
    url: string;
    fileName?: string;
  }): Promise<{
    status: 'installing' | 'permission_required' | 'signature_mismatch' | 'cancelled';
    filePath?: string;
  }>;
  installCachedApk(): Promise<{
    status: 'installing' | 'permission_required' | 'signature_mismatch' | 'missing';
    filePath?: string;
  }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (data: {
      progress: number;
      bytesDownloaded: number;
      totalBytes: number;
    }) => void
  ): Promise<PluginListenerHandle>;
}

const AppUpdaterNative = registerPlugin<AppUpdaterNativePlugin>('AppUpdater');

export interface AppReleaseInfo {
  versionTag: string;
  versionNumber: string;
  notes: string;
  apkUrl: string | null;
  apkName: string | null;
  apkSizeBytes: number | null;
  releaseUrl: string;
  publishedAt: string | null;
}

export type UpdateCheckResult =
  | {
      status: 'update_available';
      currentVersion: string;
      release: AppReleaseInfo;
    }
  | {
      status: 'up_to_date';
      currentVersion: string;
      latestTag: string;
    }
  | {
      status: 'cooldown';
      currentVersion: string;
    }
  | {
      status: 'offline' | 'error';
      currentVersion: string;
      message: string;
    };

export interface ApkDownloadProgress {
  progress: number;
  bytesDownloaded: number;
  totalBytes: number;
}

export interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

export interface GitHubLatestReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  draft?: boolean;
  assets?: GitHubReleaseAsset[];
}

function parseSemver(raw: string): { nums: number[]; hasPrerelease: boolean } {
  const cleaned = raw.trim().replace(/^v/i, '');
  const [corePart, prePart] = cleaned.split(/[-+]/, 2);
  const nums = corePart
    .split('.')
    .map((seg) => {
      const parsed = Number.parseInt(seg.replace(/[^0-9]/g, ''), 10);
      return Number.isFinite(parsed) ? parsed : 0;
    });
  while (nums.length < 3) nums.push(0);
  return {
    nums,
    hasPrerelease: Boolean(prePart && !cleaned.includes('+')),
  };
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  const len = Math.max(pa.nums.length, pb.nums.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa.nums[i] ?? 0;
    const vb = pb.nums[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  if (pa.hasPrerelease !== pb.hasPrerelease) {
    return pa.hasPrerelease ? -1 : 1;
  }
  return 0;
}

export function pickBestReleaseFromList(
  releases: GitHubLatestReleasePayload[]
): GitHubLatestReleasePayload | null {
  return (
    releases.find(
      (rel) =>
        !rel.draft &&
        Boolean(rel.tag_name?.trim()) &&
        Array.isArray(rel.assets) &&
        rel.assets.some(
          (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
        )
    ) ??
    releases.find((rel) => !rel.draft && Boolean(rel.tag_name?.trim())) ??
    null
  );
}

export function evaluateReleasePayload(
  payload: GitHubLatestReleasePayload,
  currentVersion: string
): UpdateCheckResult {
  const rawTag = payload.tag_name?.trim();
  if (!rawTag) {
    return {
      status: 'error',
      currentVersion,
      message: 'Latest release metadata is missing a version tag.',
    };
  }

  const cleanVersion = rawTag.replace(/^v/i, '');
  const apkAsset =
    payload.assets?.find(
      (asset) =>
        typeof asset.name === 'string' &&
        asset.name.toLowerCase().endsWith('.apk') &&
        typeof asset.browser_download_url === 'string'
    ) ?? null;

  if (compareSemver(cleanVersion, currentVersion) > 0) {
    return {
      status: 'update_available',
      currentVersion,
      release: {
        versionTag: rawTag.startsWith('v') || rawTag.startsWith('V') ? rawTag : `v${rawTag}`,
        versionNumber: cleanVersion,
        notes: payload.body?.trim() || 'Performance improvements and bug fixes.',
        apkUrl: apkAsset?.browser_download_url ?? null,
        apkName: apkAsset?.name ?? 'Aether-Health.apk',
        apkSizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : null,
        releaseUrl: payload.html_url || GITHUB_RELEASES_WEB_URL,
        publishedAt: payload.published_at ?? null,
      },
    };
  }

  return {
    status: 'up_to_date',
    currentVersion,
    latestTag: rawTag,
  };
}

export async function getCurrentAppVersion(): Promise<{
  version: string;
  build: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await App.getInfo();
      return {
        version: info.version?.trim() || FALLBACK_APP_VERSION,
        build: info.build?.trim() || '1',
      };
    } catch {
      return { version: FALLBACK_APP_VERSION, build: '1' };
    }
  }
  return { version: FALLBACK_APP_VERSION, build: 'web' };
}

export async function getLastCheckTimestamp(): Promise<number | null> {
  try {
    const pref = await Preferences.get({ key: LAST_CHECK_STORAGE_KEY });
    if (pref.value) {
      const ts = Number(pref.value);
      if (Number.isFinite(ts) && ts > 0) return ts;
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LAST_CHECK_STORAGE_KEY);
      if (raw) {
        const ts = Number(raw);
        if (Number.isFinite(ts) && ts > 0) return ts;
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return null;
}

async function setLastCheckTimestamp(ts: number): Promise<void> {
  const val = String(ts);
  try {
    await Preferences.set({ key: LAST_CHECK_STORAGE_KEY, value: val });
  } catch {
    // Ignore Preferences failure
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LAST_CHECK_STORAGE_KEY, val);
    }
  } catch {
    // Ignore localStorage failure
  }
}

export const GITHUB_RELEASES_WEB_URL =
  'https://github.com/oceanrover/Health-trackx/releases/latest';

export async function checkForAppUpdate(options?: {
  force?: boolean;
}): Promise<UpdateCheckResult> {
  const { version: currentVersion } = await getCurrentAppVersion();
  const force = Boolean(options?.force);

  if (!force) {
    const lastTs = await getLastCheckTimestamp();
    if (lastTs !== null && Date.now() - lastTs < UPDATE_CHECK_COOLDOWN_MS) {
      return { status: 'cooldown', currentVersion };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      currentVersion,
      message: 'No internet connection. Connect to Wi-Fi or mobile data and try again.',
    };
  }

  // Prefer native Android HttpURLConnection first to avoid WebView CORS/cache issues
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeResp = await AppUpdaterNative.checkLatestRelease();
      if (nativeResp.ok && nativeResp.release) {
        await setLastCheckTimestamp(Date.now());
        return evaluateReleasePayload(nativeResp.release, currentVersion);
      }
      if (!nativeResp.ok && nativeResp.statusCode === 404) {
        return {
          status: 'error',
          currentVersion,
          message:
            'No public release accessible. If oceanrover/Health-trackx is Private, make it Public or download from GitHub Releases in your browser.',
        };
      }
      if (!nativeResp.ok && (nativeResp.statusCode === 403 || nativeResp.statusCode === 429)) {
        return {
          status: 'error',
          currentVersion,
          message: 'GitHub API rate limit reached. Please try again in a few minutes.',
        };
      }
      if (!nativeResp.ok && nativeResp.statusCode > 0) {
        return {
          status: 'error',
          currentVersion,
          message: `Update check failed (HTTP ${nativeResp.statusCode}).`,
        };
      }
    } catch {
      // Fall through to Web fetch fallback below
    }
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);

  try {
    let payload: GitHubLatestReleasePayload | null = null;
    const response = await fetch(GITHUB_RELEASES_LATEST_URL, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });

    if (response.status === 404) {
      const listRes = await fetch(
        'https://api.github.com/repos/oceanrover/Health-trackx/releases?per_page=5',
        {
          method: 'GET',
          cache: 'no-store',
          headers: {
            Accept: 'application/vnd.github+json',
          },
          signal: controller.signal,
        }
      );

      if (listRes.ok) {
        const listPayload = (await listRes.json()) as GitHubLatestReleasePayload[];
        payload = pickBestReleaseFromList(listPayload);
      }

      if (!payload) {
        return {
          status: 'error',
          currentVersion,
          message:
            'No public release accessible. If oceanrover/Health-trackx is Private, make it Public or download from GitHub Releases in your browser.',
        };
      }
    } else if (response.status === 403 || response.status === 429) {
      return {
        status: 'error',
        currentVersion,
        message: 'GitHub API rate limit reached. Please try again in a few minutes.',
      };
    } else if (!response.ok) {
      return {
        status: 'error',
        currentVersion,
        message: `Update check failed (HTTP ${response.status}).`,
      };
    } else {
      payload = (await response.json()) as GitHubLatestReleasePayload;
    }

    await setLastCheckTimestamp(Date.now());
    return evaluateReleasePayload(payload, currentVersion);
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error',
      currentVersion,
      message: isAbort
        ? 'Update check timed out. Check your internet connection and try again.'
        : 'Unable to reach GitHub right now. Check your internet connection.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function canInstallUnknownApps(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  try {
    const res = await AppUpdaterNative.canRequestPackageInstalls();
    return Boolean(res.allowed);
  } catch {
    return false;
  }
}

export async function openUnknownAppsSettings(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await AppUpdaterNative.openUnknownAppSourcesSettings();
    return Boolean(res.opened);
  } catch {
    return false;
  }
}

export async function downloadAndInstallApkUpdate(
  url: string,
  fileName: string,
  onProgress: (progress: ApkDownloadProgress) => void
): Promise<'installing' | 'permission_required' | 'signature_mismatch' | 'cancelled'> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('In-app APK installation is only available on Android devices.');
  }

  let listenerHandle: PluginListenerHandle | null = null;
  try {
    listenerHandle = await AppUpdaterNative.addListener('downloadProgress', (data) => {
      onProgress(data);
    });
    const result = await AppUpdaterNative.downloadAndInstallApk({
      url,
      fileName,
    });
    return result.status;
  } finally {
    if (listenerHandle) {
      await listenerHandle.remove().catch(() => {});
    }
  }
}

export async function installCachedApkUpdate(): Promise<
  'installing' | 'permission_required' | 'signature_mismatch' | 'missing'
> {
  if (!Capacitor.isNativePlatform()) return 'missing';
  const result = await AppUpdaterNative.installCachedApk();
  return result.status;
}

export async function cancelApkUpdateDownload(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await AppUpdaterNative.cancelDownload();
  } catch {
    // Ignore cancellation failures
  }
}

export function subscribeAppResume(onResume: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let handle: PluginListenerHandle | null = null;
  let disposed = false;

  void App.addListener('appStateChange', ({ isActive }) => {
    if (isActive && !disposed) {
      onResume();
    }
  }).then((h) => {
    if (disposed) {
      void h.remove().catch(() => {});
    } else {
      handle = h;
    }
  });

  return () => {
    disposed = true;
    if (handle) {
      void handle.remove().catch(() => {});
      handle = null;
    }
  };
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function formatRelativeTime(ts: number | null): string {
  if (!ts) return 'Never checked';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs} hour${diffHrs > 1 ? 's' : ''} ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
