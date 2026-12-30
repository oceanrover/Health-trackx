import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useHealth } from '../hooks/useHealth';
import { formatBytes, GITHUB_RELEASES_WEB_URL } from '../services/updater/appUpdater';
import { parseReleaseNotesLines } from '../utils/appVersion';
import { sanitizeExternalUrl } from '../utils/inputSecurity';
import { M3ExpressiveBadge, M3ExpressivePage, M3WavyProgress } from './M3Expressive';

export function UpdateBottomSheet() {
  const {
    currentVersion,
    isNativeAndroid,
    availableRelease,
    sheetOpen,
    downloadState,
    progress,
    downloadError,
    dismissSheet,
    startUpdate,
    cancelUpdate,
    openInstallPermissionSettings,
    retryInstallCached,
  } = useAppUpdater();
  const { settings, effectiveTheme } = useHealth();
  const isLight = effectiveTheme === 'light';

  const mint = isLight ? '#059669' : '#66DA8E';
  const sky = isLight ? '#0284C7' : '#70C2FF';
  const amber = isLight ? '#B45309' : '#F5C451';
  const danger = isLight ? '#DC2626' : '#FF6B6B';

  useEffect(() => {
    if (!sheetOpen || !availableRelease) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissSheet();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sheetOpen, availableRelease, dismissSheet]);

  const totalLabel = formatBytes(
    progress.totalBytes > 0 ? progress.totalBytes : availableRelease?.apkSizeBytes ?? null
  );
  const downloadedLabel = formatBytes(progress.bytesDownloaded);
  const clampedPct = Math.max(0, Math.min(100, Math.round(progress.progress)));

  const cleanNotes = availableRelease?.notes
    ? availableRelease.notes
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/^#{1,3}\s+/gm, '')
        .trim()
    : 'Performance improvements, bug fixes, and stability updates.';

  const formattedPublishedDate = availableRelease?.publishedAt
    ? new Date(availableRelease.publishedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const safeReleaseUrl = sanitizeExternalUrl(
    availableRelease?.releaseUrl,
    GITHUB_RELEASES_WEB_URL
  );
  const safeApkUrl = availableRelease?.apkUrl
    ? sanitizeExternalUrl(availableRelease.apkUrl, safeReleaseUrl)
    : null;

  const badgeIcon =
    downloadState === 'downloading'
      ? 'downloading'
      : downloadState === 'installing'
      ? 'check_circle'
      : downloadState === 'error'
      ? 'error'
      : 'system_update';

  const badgeColor =
    downloadState === 'downloading'
      ? sky
      : downloadState === 'installing'
      ? mint
      : downloadState === 'error'
      ? danger
      : mint;

  const lines = parseReleaseNotesLines(cleanNotes);

  return (
    <AnimatePresence>
      {sheetOpen && availableRelease && (
        <M3ExpressivePage
          key="m3-software-update-page"
          title="Software update"
          subtitle={formattedPublishedDate ? `Released ${formattedPublishedDate}` : 'GitHub Releases'}
          onBack={dismissSheet}
          backLabel="Close update page"
          reduceMotion={settings.reduceMotion}
          maxWidthClass="max-w-2xl"
        >
          {/* Material 3 Expressive Hero Card */}
          <section className="ios-glass-card rounded-[28px] p-6 flex flex-col items-center text-center gap-3">
            <M3ExpressiveBadge
              icon={badgeIcon}
              color={badgeColor}
              size={84}
              filled={downloadState === 'installing'}
            />

            <div className="flex flex-col items-center gap-1.5">
              <span
                className="px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide"
                style={{
                  backgroundColor: `color-mix(in srgb, ${badgeColor} 15%, transparent)`,
                  color: badgeColor,
                }}
              >
                {downloadState === 'downloading'
                  ? 'Downloading package'
                  : downloadState === 'installing'
                  ? 'Ready to install'
                  : downloadState === 'error'
                  ? 'Update interrupted'
                  : 'New version available'}
              </span>
              <h2 className="ios-display-title text-[26px] font-bold oneui-text-primary tabular-nums tracking-[-0.025em]">
                {availableRelease.versionTag}
              </h2>
              <p className="text-[12.5px] oneui-text-secondary">
                Current version <span className="font-mono font-semibold">v{currentVersion}</span>
                {totalLabel ? ` · ${totalLabel}` : ''}
              </p>
            </div>
          </section>

          {/* M3 Expressive Download Progress */}
          {downloadState === 'downloading' && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="m3e-item m3e-item-only p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold oneui-text-primary">
                  Downloading update...
                </span>
                <span className="font-mono text-[15px] font-bold tabular-nums" style={{ color: sky }}>
                  {clampedPct}%
                </span>
              </div>
              <M3WavyProgress value={clampedPct / 100} color={sky} height={16} />
              <div className="flex items-center justify-between font-mono text-[11.5px] oneui-text-secondary tabular-nums">
                <span>
                  {downloadedLabel || '0.0 MB'}
                  {totalLabel ? ` / ${totalLabel}` : ''}
                </span>
                <span>Verifying integrity</span>
              </div>
            </motion.section>
          )}

          {/* Permission Required */}
          {downloadState === 'permission_required' && (
            <section
              className="rounded-[24px] p-5 flex flex-col gap-3 border"
              style={{
                backgroundColor: `color-mix(in srgb, ${amber} 10%, var(--m3e-surface))`,
                borderColor: `color-mix(in srgb, ${amber} 28%, transparent)`,
              }}
            >
              <div className="flex items-start gap-3">
                <M3ExpressiveBadge icon="admin_panel_settings" color={amber} size={46} />
                <div>
                  <p className="text-[14px] font-bold oneui-text-primary">
                    Allow &ldquo;Install unknown apps&rdquo;
                  </p>
                  <p className="text-[12px] oneui-text-secondary leading-relaxed mt-1">
                    The package is downloaded. Allow Zestia Health to launch the Android installer in Settings.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void openInstallPermissionSettings()}
                  className="m3e-stadium-btn text-[13px] px-4 cursor-pointer"
                  style={{ backgroundColor: mint, color: isLight ? '#FFFFFF' : '#06140D' }}
                >
                  Open Settings
                </button>
                <button
                  type="button"
                  onClick={() => void retryInstallCached()}
                  className="m3e-stadium-btn oneui-subsurface text-[13px] oneui-text-primary px-4 cursor-pointer"
                >
                  Install Now
                </button>
              </div>
            </section>
          )}

          {/* Signing Mismatch */}
          {downloadState === 'signature_mismatch' && (
            <section
              className="rounded-[24px] p-5 flex flex-col gap-3 border"
              style={{
                backgroundColor: `color-mix(in srgb, ${amber} 10%, var(--m3e-surface))`,
                borderColor: `color-mix(in srgb, ${amber} 28%, transparent)`,
              }}
            >
              <div className="flex items-start gap-3">
                <M3ExpressiveBadge icon="key_off" color={amber} size={46} />
                <div>
                  <p className="text-[14px] font-bold oneui-text-primary">
                    Different app signing key
                  </p>
                  <p className="text-[12px] oneui-text-secondary leading-relaxed mt-1">
                    {downloadError ||
                      'Back up or sync your data, uninstall the older APK, then install the new release.'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Installer Launched */}
          {downloadState === 'installing' && (
            <section
              className="rounded-[24px] p-4 flex items-center gap-3 border"
              style={{
                backgroundColor: `color-mix(in srgb, ${mint} 10%, var(--m3e-surface))`,
                borderColor: `color-mix(in srgb, ${mint} 28%, transparent)`,
              }}
            >
              <M3ExpressiveBadge icon="check_circle" color={mint} size={44} filled />
              <p className="text-[12.5px] oneui-text-primary leading-relaxed">
                Android installer opened. Follow the prompt on screen to complete the update.
              </p>
            </section>
          )}

          {/* Error Notice */}
          {downloadState === 'error' && downloadError && (
            <section
              className="rounded-[24px] p-4 flex items-start gap-3 border"
              style={{
                backgroundColor: `color-mix(in srgb, ${danger} 10%, var(--m3e-surface))`,
                borderColor: `color-mix(in srgb, ${danger} 28%, transparent)`,
              }}
            >
              <M3ExpressiveBadge icon="error" color={danger} size={42} />
              <p className="text-[12.5px] oneui-text-primary leading-relaxed min-w-0 flex-1 break-words pt-1">
                {downloadError}
              </p>
            </section>
          )}

          {/* M3 Expressive Segmented What's New List */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="ios-micro-label oneui-text-secondary">What&apos;s new</span>
              <a
                href={safeReleaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] font-semibold inline-flex items-center gap-1"
                style={{ color: mint }}
              >
                <span>Release notes</span>
                <span className="material-symbols-rounded text-[14px]">open_in_new</span>
              </a>
            </div>
            <div className="m3e-group">
              {(lines.length > 0 ? lines : [cleanNotes]).map((line, idx) => (
                <div
                  key={idx}
                  className="m3e-item m3e-auto-item px-4 py-3.5 flex items-start gap-3"
                >
                  <span
                    className="w-2 h-2 rounded-full mt-[7px] shrink-0"
                    style={{ backgroundColor: mint }}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] oneui-text-primary leading-relaxed break-words">
                    {line}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Stadium Action Footer */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {downloadState === 'downloading' ? (
              <button
                type="button"
                onClick={() => void cancelUpdate()}
                className="m3e-stadium-btn w-full oneui-subsurface text-[14px] oneui-text-primary px-5 cursor-pointer"
              >
                Cancel download
              </button>
            ) : !isNativeAndroid && availableRelease.apkUrl ? (
              <>
                <a
                  href={safeApkUrl ?? safeReleaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="m3e-stadium-btn flex-1 text-[14px] px-5 flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: mint, color: isLight ? '#FFFFFF' : '#06140D' }}
                >
                  <span className="material-symbols-rounded text-[19px]">download</span>
                  <span>Download APK</span>
                </a>
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="m3e-stadium-btn oneui-subsurface text-[14px] oneui-text-primary px-6 cursor-pointer"
                >
                  Later
                </button>
              </>
            ) : downloadState === 'installing' ? (
              <>
                <button
                  type="button"
                  onClick={() => void retryInstallCached()}
                  className="m3e-stadium-btn flex-1 text-[14px] px-5 flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: mint, color: isLight ? '#FFFFFF' : '#06140D' }}
                >
                  <span className="material-symbols-rounded text-[19px]">install_mobile</span>
                  <span>Open installer</span>
                </button>
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="m3e-stadium-btn oneui-subsurface text-[14px] oneui-text-primary px-6 cursor-pointer"
                >
                  Done
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!availableRelease.apkUrl}
                  onClick={() => void startUpdate()}
                  className="m3e-stadium-btn flex-1 text-[14px] px-5 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: mint, color: isLight ? '#FFFFFF' : '#06140D' }}
                >
                  <span className="material-symbols-rounded text-[19px]">download</span>
                  <span>{downloadState === 'error' ? 'Retry update' : 'Update now'}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="m3e-stadium-btn oneui-subsurface text-[14px] oneui-text-primary px-6 cursor-pointer"
                >
                  Later
                </button>
              </>
            )}
          </div>
        </M3ExpressivePage>
      )}
    </AnimatePresence>
  );
}
