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

  return (
    <AnimatePresence>
      {sheetOpen && availableRelease && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md p-0 md:p-4"
          onClick={dismissSheet}
        >
          <motion.div
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{ type: 'spring', damping: 30, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[500px] max-h-[88vh] overflow-y-auto rounded-t-[36px] md:rounded-[36px] oneui-card p-5 md:p-6 pb-8 flex flex-col gap-4 border-t md:border border-white/10 relative shadow-2xl"
          >
            {/* Ambient Background Flare */}
            <div
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl opacity-35 pointer-events-none"
              style={{ backgroundColor: 'var(--accent-glow)' }}
              aria-hidden="true"
            />

            {/* Drag handle */}
            <div className="flex flex-col items-center gap-3 relative z-10">
              <div
                className="w-12 h-1.5 rounded-full opacity-35"
                style={{ backgroundColor: 'var(--text-secondary)' }}
              />

              {/* Header with animated beacon */}
              <div className="w-full flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1], opacity: [0.35, 0.7, 0.35] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-[18px]"
                      style={{
                        backgroundColor:
                          downloadState === 'downloading'
                            ? 'rgba(50, 181, 249, 0.28)'
                            : downloadState === 'installing'
                            ? 'rgba(37, 199, 122, 0.28)'
                            : 'color-mix(in srgb, var(--accent-primary) 30%, transparent)',
                      }}
                    />
                    <div
                      className="relative z-10 w-11 h-11 rounded-[16px] flex items-center justify-center border border-white/10 shadow-sm"
                      style={{
                        backgroundColor:
                          downloadState === 'downloading'
                            ? 'rgba(50, 181, 249, 0.18)'
                            : downloadState === 'installing'
                            ? 'rgba(37, 199, 122, 0.18)'
                            : 'color-mix(in srgb, var(--accent-primary) 18%, var(--bg-card))',
                      }}
                    >
                      <span
                        className={`material-symbols-rounded text-[24px] ${
                          downloadState === 'downloading'
                            ? 'text-[#32B5F9] animate-pulse'
                            : downloadState === 'installing'
                            ? 'text-[#25C77A]'
                            : ''
                        }`}
                        style={
                          downloadState !== 'downloading' && downloadState !== 'installing'
                            ? { color: 'var(--accent-primary)' }
                            : undefined
                        }
                      >
                        {downloadState === 'downloading'
                          ? 'downloading'
                          : downloadState === 'installing'
                          ? 'check_circle'
                          : 'system_update'}
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-label text-[11px] font-bold tracking-wide uppercase text-[#25C77A]">
                        {downloadState === 'downloading'
                          ? 'Downloading Package'
                          : downloadState === 'installing'
                          ? 'Installing Ready'
                          : 'Update Available'}
                      </span>
                      {formattedPublishedDate && (
                        <span className="font-label text-[10px] oneui-text-secondary">
                          · {formattedPublishedDate}
                        </span>
                      )}
                    </div>
                    <h2 className="font-headline text-[20px] font-extrabold oneui-text-primary truncate mt-0.5">
                      Aether Health {availableRelease.versionTag}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={dismissSheet}
                  aria-label="Close update sheet"
                  className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center shrink-0 hover:oneui-card transition-colors"
                >
                  <span className="material-symbols-rounded text-[20px]">close</span>
                </button>
              </div>
            </div>

            {/* Version comparison + APK file info strip */}
            <div className="rounded-[22px] oneui-subsurface px-4 py-3 flex items-center justify-between gap-3 flex-wrap relative z-10 border border-white/5">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[12px] oneui-text-secondary">
                  v{currentVersion}
                </span>
                <span className="material-symbols-rounded text-[16px] oneui-text-secondary">
                  arrow_forward
                </span>
                <span
                  className="font-mono text-[13px] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    color: 'var(--accent-soft)',
                    backgroundColor: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)',
                  }}
                >
                  {availableRelease.versionTag}
                </span>
              </div>
              <div className="flex items-center gap-2 font-label text-[11px] oneui-text-secondary">
                {availableRelease.apkName && (
                  <span className="truncate max-w-[140px]">{availableRelease.apkName}</span>
                )}
                {totalLabel && (
                  <span className="px-2 py-0.5 rounded-full oneui-card font-mono text-[10px] font-bold text-[#25C77A]">
                    {totalLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Release notes */}
            <div className="rounded-[22px] oneui-subsurface p-4 flex flex-col gap-2 relative z-10 border border-white/5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-rounded text-[16px] text-[#32B5F9]">
                    auto_awesome
                  </span>
                  <span className="font-label text-[12px] font-bold oneui-text-primary">
                    What&apos;s new in this version
                  </span>
                </div>
                <a
                  href={availableRelease.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-[11px] font-semibold flex items-center gap-1 hover:underline"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  <span>Full notes</span>
                  <span className="material-symbols-rounded text-[13px]">open_in_new</span>
                </a>
              </div>
              <div className="max-h-44 overflow-y-auto pr-1">
                <p className="font-body text-[13px] oneui-text-primary leading-relaxed whitespace-pre-wrap break-words">
                  {cleanNotes}
                </p>
              </div>
            </div>

            {/* Download progress UI with fluid animated progress bar */}
            {downloadState === 'downloading' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[22px] oneui-subsurface p-4 flex flex-col gap-3 relative z-10 border border-white/5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#32B5F9] animate-ping" />
                    <span className="font-title text-[13px] font-bold oneui-text-primary">
                      Downloading APK update...
                    </span>
                  </div>
                  <span className="font-mono text-[14px] font-extrabold text-[#32B5F9] tabular-nums">
                    {clampedPct}%
                  </span>
                </div>

                <div className="w-full h-3 rounded-full overflow-hidden oneui-card p-0.5 border border-white/5 relative">
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${clampedPct}%` }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    style={{
                      background: 'linear-gradient(90deg, var(--accent-primary) 0%, #32B5F9 50%, #25C77A 100%)',
                      boxShadow: '0 0 10px rgba(50, 181, 249, 0.4)',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 font-mono text-[11px] oneui-text-secondary tabular-nums">
                  <span>
                    {downloadedLabel || '0.0 MB'}
                    {totalLabel ? ` / ${totalLabel}` : ''}
                  </span>
                  <span className="font-label text-[10px]">Verifying integrity</span>
                </div>
              </motion.div>
            )}

            {/* Install unknown apps permission explanation */}
            {downloadState === 'permission_required' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[22px] p-4 flex flex-col gap-3 border relative z-10"
                style={{
                  backgroundColor: 'color-mix(in srgb, #F59E0B 12%, var(--bg-card))',
                  borderColor: 'color-mix(in srgb, #F59E0B 35%, transparent)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-rounded text-[22px] text-[#F59E0B] shrink-0 mt-0.5">
                    admin_panel_settings
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-[14px] font-bold oneui-text-primary">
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
                    className="pebble-spring min-h-[44px] rounded-full text-white font-label text-[12px] font-bold px-3 shadow-sm"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Open Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => void retryInstallCached()}
                    className="pebble-spring min-h-[44px] rounded-full oneui-card font-label text-[12px] font-bold oneui-text-primary px-3"
                  >
                    Install Now
                  </button>
                </div>
              </motion.div>
            )}

            {/* Signing mismatch explanation */}
            {downloadState === 'signature_mismatch' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[22px] p-4 flex flex-col gap-3 border relative z-10"
                style={{
                  backgroundColor: 'color-mix(in srgb, #F59E0B 12%, var(--bg-card))',
                  borderColor: 'color-mix(in srgb, #F59E0B 35%, transparent)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-rounded text-[22px] text-[#F59E0B] shrink-0 mt-0.5">
                    key_off
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-[14px] font-bold oneui-text-primary">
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
                  className="pebble-spring min-h-[44px] rounded-full text-white font-label text-[12px] font-bold px-4 flex items-center justify-center gap-1.5 shadow-sm"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span className="material-symbols-rounded text-[16px]">open_in_new</span>
                  <span>Open APK in Browser</span>
                </a>
              </motion.div>
            )}

            {/* Installer launched notice */}
            {downloadState === 'installing' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[22px] p-4 flex items-center gap-3 relative z-10 border border-[#25C77A]/30"
                style={{
                  backgroundColor: 'color-mix(in srgb, #25C77A 16%, var(--bg-card))',
                }}
              >
                <span className="material-symbols-rounded text-[24px] text-[#25C77A] shrink-0">
                  check_circle
                </span>
                <p className="font-body text-[12px] oneui-text-primary leading-relaxed">
                  Android installer opened. Follow the system prompt on your screen to complete the update.
                </p>
              </motion.div>
            )}

            {/* Error message */}
            {downloadState === 'error' && downloadError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[20px] p-3.5 flex items-start gap-2.5 min-w-0 overflow-hidden relative z-10 border border-[#EF4444]/30"
                style={{
                  backgroundColor: 'color-mix(in srgb, #EF4444 14%, var(--bg-card))',
                }}
              >
                <span className="material-symbols-rounded text-[20px] text-[#EF4444] shrink-0 mt-0.5">
                  error
                </span>
                <p className="font-body text-[12px] oneui-text-primary leading-relaxed min-w-0 flex-1 break-words">
                  {downloadError}
                </p>
              </motion.div>
            )}

            {/* Footer action buttons */}
            <div className="pt-1 relative z-10">
              {downloadState === 'downloading' ? (
                <button
                  type="button"
                  onClick={() => void cancelUpdate()}
                  className="pebble-spring w-full min-h-[50px] rounded-full oneui-subsurface font-label text-[14px] font-bold oneui-text-primary border border-white/5"
                >
                  Cancel Download
                </button>
              ) : !isNativeAndroid && availableRelease.apkUrl ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={dismissSheet}
                    className="pebble-spring min-h-[50px] rounded-full oneui-subsurface font-label text-[14px] font-bold oneui-text-primary border border-white/5"
                  >
                    Later
                  </button>
                  <a
                    href={availableRelease.apkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pebble-spring min-h-[50px] rounded-full text-white font-label text-[14px] font-bold flex items-center justify-center gap-2 shadow-lg"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span className="material-symbols-rounded text-[19px]">download</span>
                    <span>Download APK</span>
                  </a>
                </div>
              ) : downloadState === 'signature_mismatch' ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={dismissSheet}
                    className="pebble-spring min-h-[50px] rounded-full oneui-subsurface font-label text-[14px] font-bold oneui-text-primary border border-white/5"
                  >
                    Close
                  </button>
                  <a
                    href={availableRelease.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pebble-spring min-h-[50px] rounded-full text-white font-label text-[14px] font-bold flex items-center justify-center gap-2 shadow-lg"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span className="material-symbols-rounded text-[19px]">open_in_new</span>
                    <span>GitHub Release</span>
                  </a>
                </div>
              ) : downloadState === 'installing' ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={dismissSheet}
                    className="pebble-spring min-h-[50px] rounded-full oneui-subsurface font-label text-[14px] font-bold oneui-text-primary border border-white/5"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => void retryInstallCached()}
                    className="pebble-spring min-h-[50px] rounded-full text-white font-label text-[14px] font-bold flex items-center justify-center gap-2 shadow-lg"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span className="material-symbols-rounded text-[19px]">install_mobile</span>
                    <span>Open Installer</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={dismissSheet}
                    className="pebble-spring min-h-[50px] rounded-full oneui-subsurface font-label text-[14px] font-bold oneui-text-primary border border-white/5"
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    disabled={!availableRelease.apkUrl}
                    onClick={() => void startUpdate()}
                    className="pebble-spring min-h-[50px] rounded-full text-white font-label text-[14px] font-bold flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span className="material-symbols-rounded text-[19px]">download</span>
                    <span>{downloadState === 'error' ? 'Retry Update' : 'Update Now'}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
