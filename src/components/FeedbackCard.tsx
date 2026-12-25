import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  saveFeedbackToCloud,
  type FeedbackCategory,
} from '../services/firebase/firebaseClient';
import type { DesignThemeMode } from '../types/health';
import { APP_VERSION, formatDisplayVersion } from '../utils/appVersion';
import {
  ACTION_COOLDOWN_MS,
  DEFAULT_MAX_TEXT_LENGTH,
  isCooldownActive,
  isWhitespaceOnly,
  sanitizeBoundedText,
  toSafeErrorMessage,
} from '../utils/inputSecurity';

const FEEDBACK_STORAGE_KEY = 'aether_user_feedback_v1';

interface SavedFeedbackItem {
  id: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  appVersion: string;
  designTheme: DesignThemeMode;
  createdAtIso: string;
  syncedToCloud: boolean;
}

const CATEGORIES: { id: FeedbackCategory; label: string; icon: string }[] = [
  { id: 'bug', label: 'Bug', icon: 'bug_report' },
  { id: 'feature', label: 'Feature', icon: 'lightbulb' },
  { id: 'ui_design', label: 'UI / Design', icon: 'palette' },
  { id: 'performance', label: 'Speed', icon: 'bolt' },
  { id: 'other', label: 'Other', icon: 'chat_bubble' },
];

function loadSavedFeedback(): SavedFeedbackItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
  } catch {
    return [];
  }
}

function saveLocalFeedback(items: SavedFeedbackItem[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(items.slice(0, 15)));
  } catch {
    // Ignore storage quota issues
  }
}

export function FeedbackCard({
  authUser,
  designTheme,
  appVersion,
  appBuild,
  reduceMotion,
}: {
  authUser: { uid: string; emailVerified: boolean } | null;
  designTheme: DesignThemeMode;
  appVersion?: string;
  appBuild?: string;
  reduceMotion: boolean;
}) {
  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitAt, setLastSubmitAt] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [history, setHistory] = useState<SavedFeedbackItem[]>(() => loadSavedFeedback());
  const [showHistory, setShowHistory] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const effectiveVersion = (appVersion || APP_VERSION).trim();

  useEffect(() => {
    if (!lastSubmitAt) {
      setCooldownRemaining(0);
      return undefined;
    }
    let intervalId: number | null = null;
    const tick = () => {
      const elapsed = Date.now() - lastSubmitAt;
      const leftMs = Math.max(0, ACTION_COOLDOWN_MS - elapsed);
      const nextSec = Math.ceil(leftMs / 1000);
      setCooldownRemaining((prev) => (prev === nextSec ? prev : nextSec));
      if (leftMs <= 0) {
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
        setLastSubmitAt(null);
      }
    };
    tick();
    if (Date.now() - lastSubmitAt < ACTION_COOLDOWN_MS) {
      intervalId = window.setInterval(tick, 250);
    }
    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [lastSubmitAt]);

  const cooldownActive = isCooldownActive(lastSubmitAt, Date.now(), ACTION_COOLDOWN_MS);
  const trimmedLen = message.trim().length;
  const canSubmit = !submitting && !cooldownActive && !isWhitespaceOnly(message);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isCooldownActive(lastSubmitAt)) return;

    if (isWhitespaceOnly(message)) {
      setStatusMsg({
        type: 'error',
        text: 'Please enter a short message before sending feedback.',
      });
      return;
    }

    const cleanMessage = sanitizeBoundedText(message, DEFAULT_MAX_TEXT_LENGTH);
    if (!cleanMessage) {
      setStatusMsg({
        type: 'error',
        text: 'Please enter a valid message.',
      });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);

    const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let syncedToCloud = false;

    try {
      if (authUser && authUser.emailVerified) {
        syncedToCloud = await saveFeedbackToCloud({
          id,
          category,
          rating,
          message: cleanMessage,
          appVersion: effectiveVersion,
          designTheme,
        });
      }

      const item: SavedFeedbackItem = {
        id,
        category,
        rating,
        message: cleanMessage,
        appVersion: effectiveVersion,
        designTheme,
        createdAtIso: new Date().toISOString(),
        syncedToCloud,
      };
      setHistory((prev) => {
        const nextHistory = [item, ...prev].slice(0, 15);
        saveLocalFeedback(nextHistory);
        return nextHistory;
      });
      if (!mountedRef.current) return;
      setMessage('');
      setLastSubmitAt(Date.now());
      setStatusMsg({
        type: 'success',
        text: syncedToCloud
          ? 'Thank you! Your feedback was synced to Google Cloud.'
          : 'Thank you! Your feedback was saved privately on this device.',
      });
    } catch {
      // Save locally so user input is never lost if cloud write fails
      const item: SavedFeedbackItem = {
        id,
        category,
        rating,
        message: cleanMessage,
        appVersion: effectiveVersion,
        designTheme,
        createdAtIso: new Date().toISOString(),
        syncedToCloud: false,
      };
      setHistory((prev) => {
        const nextHistory = [item, ...prev].slice(0, 15);
        saveLocalFeedback(nextHistory);
        return nextHistory;
      });
      if (!mountedRef.current) return;
      setLastSubmitAt(Date.now());
      setStatusMsg({
        type: 'error',
        text: `${toSafeErrorMessage()} Saved on device instead.`,
      });
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  return (
    <section className="ios-glass-card overflow-hidden divide-y oneui-divider">
      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="icon-badge-surface w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 border"
              style={{
                background:
                  'linear-gradient(155deg, color-mix(in srgb, var(--accent-primary) 22%, rgba(255,255,255,0.08)) 0%, color-mix(in srgb, var(--accent-primary) 10%, transparent) 100%)',
                borderColor: 'color-mix(in srgb, var(--accent-primary) 28%, transparent)',
              }}
              aria-hidden="true"
            >
              <span
                className="material-symbols-rounded text-[21px]"
                style={{ color: 'var(--accent-primary)' }}
              >
                rate_review
              </span>
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-bold oneui-text-primary leading-tight">
                Send Feedback
              </p>
              <p className="text-[11px] oneui-text-secondary mt-0.5">
                Share bugs, feature ideas, or UI polish suggestions
              </p>
            </div>
          </div>

          <span className="font-mono text-[10px] oneui-text-secondary shrink-0 pt-1">
            {formatDisplayVersion(effectiveVersion, appBuild)}
          </span>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Feedback category">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={`pebble-spring min-h-[34px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'liquid-cta text-white border-transparent'
                    : 'oneui-subsurface oneui-text-secondary border-transparent hover:oneui-text-primary'
                }`}
              >
                <span
                  className="material-symbols-rounded text-[15px]"
                  style={{
                    fontVariationSettings: active
                      ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20"
                      : "'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20",
                  }}
                  aria-hidden="true"
                >
                  {cat.icon}
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Star Rating */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[12px] font-semibold oneui-text-secondary">
            Overall Experience
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Rating out of 5 stars">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= rating;
              return (
                <motion.button
                  key={star}
                  type="button"
                  whileTap={reduceMotion ? undefined : { scale: 0.86 }}
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} out of 5`}
                  aria-pressed={rating === star}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--md-state-hover,rgba(255,255,255,0.08))]"
                >
                  <span
                    className="material-symbols-rounded text-[21px]"
                    style={{
                      color: filled ? '#F59E0B' : 'var(--text-secondary)',
                      opacity: filled ? 1 : 0.45,
                      fontVariationSettings: filled
                        ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24"
                        : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24",
                    }}
                    aria-hidden="true"
                  >
                    star
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Bounded Plain-Text Input */}
        <div className="flex flex-col gap-1.5">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, DEFAULT_MAX_TEXT_LENGTH))}
            maxLength={DEFAULT_MAX_TEXT_LENGTH}
            rows={3}
            placeholder="Tell us what works well or what we should improve..."
            aria-label="Feedback message"
            className="w-full rounded-[16px] oneui-subsurface px-3.5 py-2.5 text-[13px] oneui-text-primary placeholder:opacity-55 resize-none focus:outline-2 focus:outline-[var(--accent-primary)]"
          />
          <div className="flex items-center justify-between text-[11px] oneui-text-secondary px-1">
            <span>
              {authUser && authUser.emailVerified
                ? 'Synced privately to your Google Cloud account'
                : 'Stored privately on this device'}
            </span>
            <span className="tabular-nums font-mono">
              {trimmedLen} / {DEFAULT_MAX_TEXT_LENGTH}
            </span>
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-[14px] text-[12px] font-medium flex items-center gap-2 oneui-subsurface"
            style={{
              color: statusMsg.type === 'success' ? '#30D158' : '#F59E0B',
            }}
          >
            <span className="material-symbols-rounded text-[17px]" aria-hidden="true">
              {statusMsg.type === 'success' ? 'check_circle' : 'info'}
            </span>
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="submit"
            disabled={!canSubmit}
            className="pebble-spring liquid-cta min-h-[40px] px-5 rounded-full text-white text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
              {submitting ? 'progress_activity' : 'send'}
            </span>
            <span>
              {submitting
                ? 'Sending...'
                : cooldownActive
                ? `Wait ${cooldownRemaining}s`
                : 'Submit Feedback'}
            </span>
          </button>
        </div>
      </form>

      {history.length > 0 && (
        <div className="px-4 py-3 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            className="w-full flex items-center justify-between text-[12px] font-semibold oneui-text-secondary hover:oneui-text-primary"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                history
              </span>
              <span>Recent Submissions ({history.length})</span>
            </span>
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
              {showHistory ? 'expand_less' : 'expand_more'}
            </span>
          </button>

          {showHistory && (
            <div className="flex flex-col gap-2 pt-1">
              {history.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-[14px] oneui-subsurface flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold oneui-text-primary">
                      {CATEGORIES.find((c) => c.id === item.category)?.label ?? item.category} · {item.rating}/5 ★
                    </span>
                    <span className="font-mono text-[10px] oneui-text-secondary">
                      {item.syncedToCloud ? 'Cloud' : 'Local'} · v{item.appVersion}
                    </span>
                  </div>
                  <p className="text-[12px] oneui-text-secondary leading-snug break-words">
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
