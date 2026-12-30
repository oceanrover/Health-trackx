export type HapticKind =
  | 'section_open'
  | 'tab_switch'
  | 'back'
  | 'light_tap'
  | 'long_press'
  | 'reorder_tick';

export interface HapticSpec {
  impact: 'selection' | 'light' | 'medium';
  vibrateMs: number;
}

export const HAPTIC_THROTTLE_MS = 120;
export const REORDER_HAPTIC_THROTTLE_MS = 65;

let hapticsEnabledState = true;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabledState = Boolean(enabled);
}

export function isHapticsEnabled(): boolean {
  return hapticsEnabledState;
}

export function shouldFireHaptic(enabled: boolean, gateAllowed: boolean): boolean {
  return Boolean(enabled) && Boolean(gateAllowed);
}

export function getHapticSpec(kind: HapticKind): HapticSpec {
  switch (kind) {
    case 'section_open':
      return { impact: 'light', vibrateMs: 12 };
    case 'tab_switch':
      return { impact: 'selection', vibrateMs: 8 };
    case 'back':
      return { impact: 'light', vibrateMs: 7 };
    case 'long_press':
      return { impact: 'medium', vibrateMs: 22 };
    case 'reorder_tick':
      return { impact: 'selection', vibrateMs: 9 };
    case 'light_tap':
    default:
      return { impact: 'light', vibrateMs: 10 };
  }
}

/**
 * Prevents double-buzzing when both a button handler and the mounted page
 * trigger a haptic inside the same navigation frame.
 */
export function createHapticGate(cooldownMs: number = HAPTIC_THROTTLE_MS) {
  let lastFiredMs = -Infinity;
  return {
    shouldTrigger(nowMs: number): boolean {
      if (!Number.isFinite(nowMs)) return false;
      if (nowMs - lastFiredMs < cooldownMs) return false;
      lastFiredMs = nowMs;
      return true;
    },
    reset(): void {
      lastFiredMs = -Infinity;
    },
  };
}
