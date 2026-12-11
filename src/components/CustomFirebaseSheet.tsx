import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { parseFirebaseConfigInput } from '../services/firebase/customFirebaseConfig';

interface CustomFirebaseSheetProps {
  open: boolean;
  onClose: () => void;
  fallbackSha1?: string | null;
}

export function CustomFirebaseSheet({
  open,
  onClose,
  fallbackSha1,
}: CustomFirebaseSheetProps) {
  const {
    activeFirebaseSummary,
    nativeSignatureInfo,
    saveCustomFirebase,
    resetCustomFirebase,
  } = useHealth();

  const [configText, setConfigText] = useState('');
  const [webClientId, setWebClientId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedSha1, setCopiedSha1] = useState(false);

  const displayedSha1 = nativeSignatureInfo.sha1 || fallbackSha1 || null;

  const handleCopySha1 = async () => {
    if (!displayedSha1) return;
    try {
      await navigator.clipboard?.writeText(displayedSha1);
      setCopiedSha1(true);
      window.setTimeout(() => setCopiedSha1(false), 2000);
    } catch {
      // Clipboard blocked in restricted WebView
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);
    const parsed = parseFirebaseConfigInput(configText, webClientId);
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    setSaving(true);
    try {
      await saveCustomFirebase(parsed.config);
      setConfigText('');
      setWebClientId('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to apply Firebase configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await resetCustomFirebase();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/65 backdrop-blur-sm p-0 md:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] max-h-[88vh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] oneui-card p-5 pb-7 flex flex-col gap-4 border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-headline text-[18px] font-bold oneui-text-primary">
                  Firebase Android &amp; Cloud Setup
                </h2>
                <p className="font-label text-[11px] oneui-text-secondary mt-0.5">
                  Active project: <span className="font-mono">{activeFirebaseSummary.projectId}</span>{' '}
                  ({activeFirebaseSummary.isCustom ? 'Custom' : 'AI Studio default'})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Firebase setup"
                className="w-9 h-9 rounded-full oneui-subsurface flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-rounded text-[19px]">close</span>
              </button>
            </div>

            {/* APK Package & SHA-1 block */}
            <div className="rounded-[18px] oneui-subsurface p-3.5 flex flex-col gap-2 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  Android Package Name
                </span>
                <code className="font-mono text-[11px] oneui-text-primary select-all">
                  {nativeSignatureInfo.packageName}
                </code>
              </div>

              {displayedSha1 && (
                <div className="pt-2 border-t oneui-divider flex items-center justify-between gap-2.5 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-label text-[10px] oneui-text-secondary block">
                      Signing SHA-1 Fingerprint
                    </span>
                    <code className="font-mono text-[11px] oneui-text-primary break-all block mt-0.5 select-all">
                      {displayedSha1}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySha1()}
                    className="pebble-spring shrink-0 px-3 py-1.5 rounded-full oneui-card font-label text-[11px] font-semibold oneui-text-primary whitespace-nowrap"
                  >
                    {copiedSha1 ? 'Copied' : 'Copy SHA-1'}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-[18px] oneui-subsurface p-3.5 flex flex-col gap-1.5">
              <span className="font-label text-[11px] font-semibold oneui-text-primary">
                How to enable Google Sign-In on your APK
              </span>
              <ol className="font-body text-[12px] oneui-text-secondary space-y-1 list-decimal list-inside leading-relaxed">
                <li>
                  In Firebase Console, add an Android app with package{' '}
                  <code className="font-mono text-[11px]">com.aetherhealth.app</code> and your SHA-1 above.
                </li>
                <li>
                  Open Authentication → Sign-in method and enable <strong>Google</strong>.
                </li>
                <li>
                  Download <code className="font-mono text-[11px]">google-services.json</code> (or copy your Web config + Web client ID) and paste it below.
                </li>
              </ol>
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  Paste google-services.json or Firebase Web Config
                </span>
                <textarea
                  rows={5}
                  value={configText}
                  onChange={(e) => setConfigText(e.target.value)}
                  placeholder='{"project_info": ...} or {"apiKey": "...", "projectId": "...", "appId": "..."}'
                  className="w-full rounded-[16px] oneui-subsurface px-3.5 py-2.5 font-mono text-[11px] oneui-text-primary outline-none border border-transparent focus:border-[#0A84FF] resize-y"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  Web OAuth Client ID (auto-detected from google-services.json if present)
                </span>
                <input
                  type="text"
                  value={webClientId}
                  onChange={(e) => setWebClientId(e.target.value)}
                  placeholder="123456789-xxxx.apps.googleusercontent.com"
                  className="w-full min-h-[42px] rounded-[14px] oneui-subsurface px-3.5 font-mono text-[11px] oneui-text-primary outline-none border border-transparent focus:border-[#0A84FF]"
                />
              </label>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-[14px] px-3.5 py-2.5 font-body text-[12px] oneui-text-primary break-words"
                style={{
                  backgroundColor: 'color-mix(in srgb, #EF4444 12%, transparent)',
                }}
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="pebble-spring w-full min-h-[46px] rounded-full text-white font-label text-[13px] font-semibold disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {saving ? 'Applying Firebase Config...' : 'Save & Switch Firebase Project'}
              </button>

              {activeFirebaseSummary.isCustom && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleReset()}
                  className="pebble-spring w-full min-h-[42px] rounded-full oneui-subsurface font-label text-[12px] font-semibold oneui-text-secondary"
                >
                  Reset to Default AI Studio Firebase
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
