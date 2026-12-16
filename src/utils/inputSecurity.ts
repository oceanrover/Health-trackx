export const DEFAULT_MAX_TEXT_LENGTH = 1000;
export const CONFIG_MAX_TEXT_LENGTH = 4000;
export const ACTION_COOLDOWN_MS = 3000;
export const GENERIC_SERVICE_ERROR = 'Service temporarily unavailable. Try again.';

export function isWhitespaceOnly(value: string | null | undefined): boolean {
  return typeof value !== 'string' || value.trim().length === 0;
}

export function sanitizeBoundedText(
  value: string | null | undefined,
  maxLength: number = DEFAULT_MAX_TEXT_LENGTH
): string {
  if (typeof value !== 'string') return '';
  const limit = Math.max(1, Math.min(CONFIG_MAX_TEXT_LENGTH, Math.floor(maxLength)));
  // Strip ASCII control chars except tab/newline for multi-line config snippets
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned.trim().slice(0, limit);
}

export function isSafeHttpUrl(rawUrl: string | null | undefined): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(
  rawUrl: string | null | undefined,
  fallbackUrl: string
): string {
  return isSafeHttpUrl(rawUrl) ? rawUrl!.trim() : fallbackUrl;
}

const SAFE_RASTER_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeImageSrc(src: string | null | undefined): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (SAFE_RASTER_DATA_URL_RE.test(trimmed)) {
    return trimmed.length <= 7_000_000;
  }
  return isSafeHttpUrl(trimmed);
}

export function sanitizeImageSrc(src: string | null | undefined): string | null {
  return isSafeImageSrc(src) ? src!.trim() : null;
}

export function isCooldownActive(
  lastCompletedAtMs: number | null | undefined,
  nowMs: number = Date.now(),
  cooldownMs: number = ACTION_COOLDOWN_MS
): boolean {
  if (typeof lastCompletedAtMs !== 'number' || !Number.isFinite(lastCompletedAtMs)) {
    return false;
  }
  return nowMs - lastCompletedAtMs < cooldownMs;
}

export function toSafeErrorMessage(
  fallback: string = GENERIC_SERVICE_ERROR
): string {
  return fallback;
}
