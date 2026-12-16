export interface AccelerometerSample {
  x: number;
  y: number;
  z: number;
  /** True when the sample comes from `event.acceleration` (gravity removed). */
  linear?: boolean;
}

export interface ShakeDetectorState {
  hasPrev: boolean;
  prevX: number;
  prevY: number;
  prevZ: number;
  lastShakeAtMs: number;
  consecutivePeaks: number;
}

export interface ShakeDetectionConfig {
  linearThreshold?: number;
  gravityDeltaThreshold?: number;
  cooldownMs?: number;
}

export interface ShakeEvaluationResult {
  triggered: boolean;
  impulseMagnitude: number;
  nextState: ShakeDetectorState;
}

export const SNOW_COLLECTION_INITIAL_DUSTING = 0.22;
export const SNOW_COLLECTION_RATE_PER_SEC = 0.11;
export const SNOW_SHAKE_RECOVER_DELAY_MS = 1200;

export function createInitialShakeState(): ShakeDetectorState {
  return {
    hasPrev: false,
    prevX: 0,
    prevY: 0,
    prevZ: 0,
    lastShakeAtMs: -Infinity,
    consecutivePeaks: 0,
  };
}

/**
 * Advances snow accumulation (0..1) smoothly over elapsed time.
 * Respects reduced motion by keeping a gentle static frost level instead of rapid drift.
 */
export function advanceSnowCollection(
  currentLevel: number,
  dtSeconds: number,
  reduceMotion = false
): number {
  const safeCurrent = Number.isFinite(currentLevel) ? Math.max(0, Math.min(1, currentLevel)) : 0;
  if (reduceMotion) {
    return safeCurrent > 0 ? Math.min(0.45, safeCurrent) : 0.28;
  }
  const safeDt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(2, dtSeconds)) : 0;
  // Slightly faster initial dusting, tapering smoothly as the drift thickens
  const taper = 1 - safeCurrent * 0.35;
  const next = safeCurrent + safeDt * SNOW_COLLECTION_RATE_PER_SEC * taper;
  return Number(Math.max(0, Math.min(1, next)).toFixed(4));
}

/**
 * Evaluates a single 3-axis accelerometer reading to detect a mobile shake gesture
 * while rejecting resting jitter or gentle walking steps.
 */
export function evaluateMotionShake(
  sample: AccelerometerSample,
  state: ShakeDetectorState,
  nowMs: number,
  config: ShakeDetectionConfig = {}
): ShakeEvaluationResult {
  const x = Number.isFinite(sample.x) ? sample.x : 0;
  const y = Number.isFinite(sample.y) ? sample.y : 0;
  const z = Number.isFinite(sample.z) ? sample.z : 0;

  const linearThreshold = config.linearThreshold ?? 14.5;
  const gravityDeltaThreshold = config.gravityDeltaThreshold ?? 16.5;
  const cooldownMs = config.cooldownMs ?? 700;

  const rawMag = Math.hypot(x, y, z);

  let impulseMagnitude = 0;
  if (sample.linear) {
    impulseMagnitude = rawMag;
  } else if (state.hasPrev) {
    const dx = x - state.prevX;
    const dy = y - state.prevY;
    const dz = z - state.prevZ;
    const deltaMag = Math.hypot(dx, dy, dz);
    const gravityDeviation = Math.abs(rawMag - 9.81);
    impulseMagnitude = Math.max(deltaMag, gravityDeviation);
  } else {
    impulseMagnitude = Math.abs(rawMag - 9.81);
  }

  const threshold = sample.linear ? linearThreshold : gravityDeltaThreshold;
  const isStrongImpulse = impulseMagnitude >= threshold;
  const inCooldown = nowMs - state.lastShakeAtMs < cooldownMs;

  if (isStrongImpulse && !inCooldown) {
    return {
      triggered: true,
      impulseMagnitude: Number(impulseMagnitude.toFixed(2)),
      nextState: {
        hasPrev: true,
        prevX: x,
        prevY: y,
        prevZ: z,
        lastShakeAtMs: nowMs,
        consecutivePeaks: 0,
      },
    };
  }

  return {
    triggered: false,
    impulseMagnitude: Number(impulseMagnitude.toFixed(2)),
    nextState: {
      hasPrev: true,
      prevX: x,
      prevY: y,
      prevZ: z,
      lastShakeAtMs: state.lastShakeAtMs,
      consecutivePeaks: isStrongImpulse ? state.consecutivePeaks + 1 : 0,
    },
  };
}

export interface SnowScatterParticle {
  id: number;
  leftPct: number;
  dx: number;
  dy: number;
  size: number;
  delayMs: number;
}

export function createSnowScatterParticles(count = 14): SnowScatterParticle[] {
  const safeCount = Math.max(6, Math.min(24, count));
  return Array.from({ length: safeCount }, (_, idx) => {
    const ratio = (idx + 0.5) / safeCount;
    const spreadFromCenter = ratio - 0.5;
    const dx = Math.round(spreadFromCenter * 110 + ((idx % 3) - 1) * 14);
    const dy = -18 - (idx % 4) * 9;
    return {
      id: idx,
      leftPct: Math.round(ratio * 92 + 4),
      dx,
      dy,
      size: 3 + (idx % 3) * 1.4,
      delayMs: (idx % 4) * 28,
    };
  });
}
