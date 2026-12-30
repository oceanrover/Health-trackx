export type HapticKind = 'section_open' | 'tab_switch' | 'back' | 'light_tap';

export interface HapticSpec {
  impact: 'selection' | 'light';
  vibrateMs: number;
}

export const HAPTIC_THROTTLE_MS = 120;

export function getHapticSpec(kind: HapticKind): HapticSpec {
  switch (kind) {
    case 'section_open':
      return { impact: 'light', vibrateMs: 12 };
    case 'tab_switch':
      return { impact: 'selection', vibrateMs: 8 };
    case 'back':
      return { impact: 'light', vibrateMs: 7 };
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
