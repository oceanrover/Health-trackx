import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { formatBytes } from '../services/updater/appUpdater';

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

  const totalLabel = formatBytes(
    progress.totalBytes > 0 ? progress.totalBytes : availableRelease?.apkSizeBytes ?? null
  );
  const downloadedLabel = formatBytes(progress.bytesDownloaded);
  const clampedPct = Math.max(0, Math.min(100, progress.progress));

  return (
    <AnimatePresence>
      {sheetOpen && availableRelease && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm"
          onClick={dismissSheet}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 310 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] max-h-[86vh] overflow-y-auto rounded-t-[30px] oneui-card p-5 pb-8 flex flex-col gap-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {/* Drag handle + Header */}
            <div className="flex flex-col items-center gap-3">
              <div
                className="w-10 h-1 rounded-full opacity-40"
                style={{ backgroundColor: 'var(--text-secondary)' }}
              />
              <div className="w-full flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
                    }}
                  >
                    <span
                      className="material-symbols-rounded text-[24px]"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      system_update
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span
                      className="inline-block px-2 py-0.5 rounded-full font-label text-[10px] font-bold uppercase tracking-wider mb-0.5"
                      style={{
                        backgroundColor: 'color-mix(in srgb, #25C77A 18%, transparent)',
                        color: '#25C77A',
                      }}
                    >
                      Update Available
                    </span>
                    <h2 className="font-headline text-[19px] font-bold oneui-text-primary truncate">
                      Aether Health {availableRelease.versionTag}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={dismissSheet}
                  aria-label="Close update sheet"
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center shrink-0"
                >
                  <span className="material-symbols-rounded text-[20px]">close</span>
                </button>
              </div>
            </div>

            {/* Version comparison + APK file info */}
            <div className="rounded-[20px] oneui-subsurface px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[12px] oneui-text-secondary">
                  v{currentVersion}
                </span>
                <span className="material-symbols-rounded text-[16px] oneui-text-secondary">
                  arrow_forward
                </span>
                <span
                  className="font-mono text-[13px] font-bold"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  {availableRelease.versionTag}
                </span>
              </div>
              {availableRelease.apkName && (
                <span className="font-label text-[11px] oneui-text-secondary">
                  {availableRelease.apkName}
                  {totalLabel ? ` · ${totalLabel}` : ''}
                </span>
              )}
            </div>

            {/* Release notes */}
            <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-1.5">
              <span className="font-label text-[11px] font-semibold uppercase tracking-wider oneui-text-secondary">
                What&apos;s new
              </span>
              <div className="max-h-40 overflow-y-auto pr-1">
                <p className="font-body text-[13px] oneui-text-primary leading-relaxed whitespace-pre-wrap">
                  {availableRelease.notes}
                </p>
              </div>
            </div>

            {/* Download progress UI */}
            {downloadState === 'downloading' && (
              <div className="rounded-[20px] oneui-subsurface p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-[13px] font-semibold oneui-text-primary">
                    Downloading update...
                  </span>
                  <span
                    className="font-mono text-[13px] font-bold tabular-nums"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {clampedPct}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden oneui-card">
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${clampedPct}%` }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                </div>
                {(downloadedLabel || totalLabel) && (
                  <p className="font-mono text-[11px] oneui-text-secondary tabular-nums">
                    {downloadedLabel || '0.0 MB'}
                    {totalLabel ? ` / ${totalLabel}` : ''}
                  </p>
                )}
              </div>
            )}

            {/* Install unknown apps permission explanation */}
            {downloadState === 'permission_required' && (
              <div
                className="rounded-[20px] p-4 flex flex-col gap-3 border"
                style={{
                  backgroundColor: 'color-mix(in srgb, #F59E0B 10%, transparent)',
                  borderColor: 'color-mix(in srgb, #F59E0B 35%, transparent)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-rounded text-[20px] text-[#F59E0B] shrink-0 mt-0.5">
                    admin_panel_settings
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-[13px] font-bold oneui-text-primary">
                      Allow &ldquo;Install unknown apps&rdquo;
                    </p>
                    <p className="font-body text-[12px] oneui-text-secondary leading-relaxed">
                      The update is downloaded and ready in cache. Android blocks apps from
                      launching APK installers until you allow &ldquo;Install unknown apps&rdquo;
                      for Aether Health in Settings.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void openInstallPermissionSettings()}
                    className="pebble-spring min-h-[42px] rounded-full text-white font-label text-[12px] font-semibold px-3"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Open Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => void retryInstallCached()}
                    className="pebble-spring min-h-[42px] rounded-full oneui-card font-label text-[12px] font-semibold oneui-text-primary px-3"
                  >
                    Install Now
                  </button>
                </div>
              </div>
            )}

            {/* Signing mismatch explanation */}
            {downloadState === 'signature_mismatch' && (
              <div
                className="rounded-[20px] p-4 flex flex-col gap-3 border"
                style={{
                  backgroundColor: 'color-mix(in srgb, #F59E0B 10%, transparent)',
                  borderColor: 'color-mix(in srgb, #F59E0B 35%, transparent)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-rounded text-[20px] text-[#F59E0B] shrink-0 mt-0.5">
                    key_off
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-[13px] font-bold oneui-text-primary">
                      Different App Signing Key
                    </p>
                    <p className="font-body text-[12px] oneui-text-secondary leading-relaxed">
                      {downloadError ||
                        'Android blocks upgrading directly because the new APK uses a different signing key. Back up or sync your data, uninstall the older APK, then install the new APK.'}
                    </p>
                  </div>
                </div>
                <a
                  href={availableRelease.apkUrl || availableRelease.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pebble-spring min-h-[42px] rounded-full text-white font-label text-[12px] font-semibold px-4 flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[16px]">open_in_new</span>
                  <span>Open APK in Browser</span>
                </a>
              </div>
            )}

            {/* Installer launched notice */}
            {downloadState === 'installing' && (
              <div
                className="rounded-[20px] p-3.5 flex items-center gap-2.5"
                style={{
                  backgroundColor: 'color-mix(in srgb, #25C77A 14%, transparent)',
                }}
              >
                <span className="material-symbols-rounded text-[20px] text-[#25C77A]">
                  check_circle
                </span>
                <p className="font-body text-[12px] oneui-text-primary">
                  Android installer opened. Follow the system prompt to complete the update.
                </p>
              </div>
            )}

            {/* Error message */}
            {downloadState === 'error' && downloadError && (
              <div
                className="rounded-[20px] p-3.5 flex items-start gap-2.5"
                style={{
                  backgroundColor: 'color-mix(in srgb, #EF4444 12%, transparent)',
                }}
              >
                <span className="material-symbols-rounded text-[20px] text-[#EF4444] shrink-0">
                  error
                </span>
                <p className="font-body text-[12px] oneui-text-primary leading-relaxed">
                  {downloadError}
                </p>
              </div>
            )}

            {/* Footer action buttons */}
            {downloadState === 'downloading' ? (
              <button
                type="button"
                onClick={() => void cancelUpdate()}
                className="pebble-spring w-full min-h-[48px] rounded-full oneui-subsurface font-label text-[14px] font-semibold oneui-text-primary"
              >
                Cancel Download
              </button>
            ) : !isNativeAndroid && availableRelease.apkUrl ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface font-label text-[14px] font-semibold oneui-text-primary"
                >
                  Later
                </button>
                <a
                  href={availableRelease.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pebble-spring min-h-[48px] rounded-full text-white font-label text-[14px] font-semibold flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[18px]">download</span>
                  <span>Download APK</span>
                </a>
              </div>
            ) : downloadState === 'signature_mismatch' ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface font-label text-[14px] font-semibold oneui-text-primary"
                >
                  Close
                </button>
                <a
                  href={availableRelease.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pebble-spring min-h-[48px] rounded-full text-white font-label text-[14px] font-semibold flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[18px]">open_in_new</span>
                  <span>GitHub Release</span>
                </a>
              </div>
            ) : downloadState === 'installing' ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface font-label text-[14px] font-semibold oneui-text-primary"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => void retryInstallCached()}
                  className="pebble-spring min-h-[48px] rounded-full text-white font-label text-[14px] font-semibold flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[18px]">install_mobile</span>
                  <span>Open Installer</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={dismissSheet}
                  className="pebble-spring min-h-[48px] rounded-full oneui-subsurface font-label text-[14px] font-semibold oneui-text-primary"
                >
                  Later
                </button>
                <button
                  type="button"
                  disabled={!availableRelease.apkUrl}
                  onClick={() => void startUpdate()}
                  className="pebble-spring min-h-[48px] rounded-full text-white font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[18px]">download</span>
                  <span>{downloadState === 'error' ? 'Retry Update' : 'Update now'}</span>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
