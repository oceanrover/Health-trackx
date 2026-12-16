import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import {
  CI_DEFAULT_APK_SHA1,
  parseFirebaseConfigInput,
} from '../services/firebase/customFirebaseConfig';
import {
  ACTION_COOLDOWN_MS,
  CONFIG_MAX_TEXT_LENGTH,
  GENERIC_SERVICE_ERROR,
  isWhitespaceOnly,
} from '../utils/inputSecurity';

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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [configText, setConfigText] = useState('');
  const [webClientId, setWebClientId] = useState('');
  const [databaseId, setDatabaseId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [cooldownActive, setCooldownActive] = useState(false);
  const [copiedSha1, setCopiedSha1] = useState(false);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);

  const displayedSha1 = nativeSignatureInfo.sha1 || fallbackSha1 || CI_DEFAULT_APK_SHA1;

  const triggerCooldown = () => {
    setCooldownActive(true);
    window.setTimeout(() => setCooldownActive(false), ACTION_COOLDOWN_MS);
  };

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setWarningMsg(null);
    if (file.size > 128 * 1024) {
      setErrorMsg('Configuration file is too large. Please select a valid Firebase JSON file.');
      return;
    }
    try {
      const text = await file.text();
      const boundedText = text.slice(0, CONFIG_MAX_TEXT_LENGTH);
      setConfigText(boundedText);
      setImportedFileName(file.name.slice(0, 80));
      const preview = parseFirebaseConfigInput(boundedText, webClientId, databaseId, displayedSha1);
      if (preview.ok && preview.warning) {
        setWarningMsg(preview.warning);
      }
    } catch {
      setErrorMsg('Unable to read selected JSON file.');
    }
  };

  const handleSave = async () => {
    if (saving || cooldownActive) return;
    setErrorMsg(null);
    setWarningMsg(null);
    if (isWhitespaceOnly(configText)) {
      setErrorMsg('Paste or import your Firebase config JSON first.');
      return;
    }
    const parsed = parseFirebaseConfigInput(
      configText.slice(0, CONFIG_MAX_TEXT_LENGTH),
      webClientId.trim().slice(0, 256),
      databaseId.trim().slice(0, 120),
      displayedSha1
    );
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    setSaving(true);
    try {
      await saveCustomFirebase(parsed.config);
      setConfigText('');
      setWebClientId('');
      setDatabaseId('');
      setImportedFileName(null);
      if (parsed.warning) {
        setWarningMsg(parsed.warning);
        return;
      }
      onClose();
    } catch {
      setErrorMsg(GENERIC_SERVICE_ERROR);
    } finally {
      setSaving(false);
      triggerCooldown();
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMsg(null);
    setWarningMsg(null);
    try {
      await resetCustomFirebase();
      setImportedFileName(null);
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
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/72 p-0 md:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] max-h-[88vh] overflow-y-auto rounded-t-[36px] md:rounded-[36px] liquid-sheet p-5 pb-7 flex flex-col gap-4"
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

              <div className="pt-2 border-t oneui-divider flex items-center justify-between gap-2.5 min-w-0">
                <div className="min-w-0 flex-1">
                  <span className="font-label text-[10px] oneui-text-secondary block">
                    {nativeSignatureInfo.sha1 ? 'APK Signing SHA-1 Fingerprint' : 'Release / CI Debug SHA-1 Fingerprint'}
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
            </div>

            <div className="rounded-[18px] oneui-subsurface p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[11px] font-semibold oneui-text-primary">
                  How to enable Google Sign-In on your APK
                </span>
                <a
                  href="https://console.firebase.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  <span>Firebase Console</span>
                  <span className="material-symbols-rounded text-[13px]">open_in_new</span>
                </a>
              </div>
              <ol className="font-body text-[12px] oneui-text-secondary space-y-1 list-decimal list-inside leading-relaxed">
                <li>
                  In Firebase Console, add an Android app with package{' '}
                  <code className="font-mono text-[11px]">com.aetherhealth.app</code> and the SHA-1 above.
                </li>
                <li>
                  Open Authentication → Sign-in method, enable <strong>Google</strong>, and set a Support Email.
                </li>
                <li>
                  Download <code className="font-mono text-[11px]">google-services.json</code> and import it below (or paste your Web config + Web Client ID).
                </li>
              </ol>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  google-services.json or Firebase Web Config
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="pebble-spring px-3 py-1.5 rounded-full oneui-subsurface font-label text-[11px] font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                  style={{ color: 'var(--accent-soft)' }}
                >
                  <span className="material-symbols-rounded text-[15px]">upload_file</span>
                  <span>{importedFileName ? 'Replace JSON' : 'Import JSON File'}</span>
                </button>
              </div>

              {importedFileName && (
                <p className="font-mono text-[11px] text-[#25C77A] truncate">
                  Loaded: {importedFileName}
                </p>
              )}

              <textarea
                rows={4}
                maxLength={CONFIG_MAX_TEXT_LENGTH}
                value={configText}
                onChange={(e) => {
                  setConfigText(e.target.value);
                  setImportedFileName(null);
                }}
                aria-label="google-services.json or Firebase Web Config"
                placeholder='{"project_info": ...} or {"apiKey": "...", "projectId": "...", "appId": "..."}'
                className="w-full rounded-[16px] oneui-subsurface px-3.5 py-2.5 font-mono text-[11px] oneui-text-primary outline-none border border-transparent focus:border-[#0A84FF] resize-y"
              />

              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  Web OAuth Client ID (auto-detected from google-services.json if present)
                </span>
                <input
                  type="text"
                  maxLength={256}
                  value={webClientId}
                  onChange={(e) => setWebClientId(e.target.value)}
                  placeholder="123456789-xxxx.apps.googleusercontent.com"
                  className="w-full min-h-[42px] rounded-[14px] oneui-subsurface px-3.5 font-mono text-[11px] oneui-text-primary outline-none border border-transparent focus:border-[#0A84FF]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-semibold oneui-text-secondary">
                  Firestore Database ID (optional, defaults to (default))
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={databaseId}
                  onChange={(e) => setDatabaseId(e.target.value)}
                  placeholder="(default)"
                  className="w-full min-h-[40px] rounded-[14px] oneui-subsurface px-3.5 font-mono text-[11px] oneui-text-primary outline-none border border-transparent focus:border-[#0A84FF]"
                />
              </label>
            </div>

            {warningMsg && (
              <div
                role="status"
                className="rounded-[14px] px-3.5 py-2.5 font-body text-[12px] oneui-text-primary break-words"
                style={{
                  backgroundColor: 'color-mix(in srgb, #F59E0B 14%, transparent)',
                }}
              >
                {warningMsg}
              </div>
            )}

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
                disabled={saving || cooldownActive}
                onClick={() => void handleSave()}
                className="pebble-spring liquid-cta w-full min-h-[46px] rounded-full text-white font-label text-[13px] font-semibold disabled:opacity-60"
              >
                {saving
                  ? 'Applying Firebase Config...'
                  : cooldownActive
                  ? 'Please wait...'
                  : 'Save & Switch Firebase Project'}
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
