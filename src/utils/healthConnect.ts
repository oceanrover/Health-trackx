import type { DailyLog, PermissionMatrix } from '../types/health';

export interface HealthConnectRecordCounts {
  steps?: number;
  distance?: number;
  activeCalories?: number;
  sleep?: number;
  heartRate?: number;
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  hydration?: number;
  weight?: number;
}

export interface HealthConnectSummaryPayload {
  available: boolean;
  permissionGranted?: boolean;
  connected: boolean;
  heartRateBpm?: number;
  restingHeartRateBpm?: number;
  hrvMs?: number;
  spo2Pct?: number;
  sleepMins?: number;
  stepsCount?: number;
  distanceKm?: number;
  activeCaloriesKcal?: number;
  hydrationMl?: number;
  weightKg?: number;
  sourcePackage?: string;
  sourceAppName?: string;
  grantedPermissions?: string[];
  missingPermissions?: string[];
  recordCounts?: HealthConnectRecordCounts;
  errors?: string[];
  lastUpdatedAt?: string;
  message?: string;
}

export type HealthConnectStateKind =
  | 'synced'
  | 'ready_no_data'
  | 'needs_permission'
  | 'unavailable_web'
  | 'unavailable_device'
  | 'error';

export type HealthConnectTone = 'mint' | 'sky' | 'amber' | 'peach' | 'muted';

export interface HealthConnectStatusDescriptor {
  kind: HealthConnectStateKind;
  headline: string;
  badgeLabel: string;
  tone: HealthConnectTone;
  description: string;
  primaryAction: 'sync' | 'connect' | 'retry' | 'none';
}

export interface HealthConnectSyncSnapshot {
  syncing: boolean;
  lastSyncAttemptAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastError: string | null;
  lastSourceName: string | null;
  lastRecordCounts: HealthConnectRecordCounts;
  grantedPermissions: string[];
  missingPermissions: string[];
  lastUpdatedMetrics: string[];
  message: string | null;
}

const KNOWN_HEALTH_SOURCES: Record<string, string> = {
  'com.sec.android.app.shealth': 'Samsung Health',
  'com.fitbit.FitbitMobile': 'Fitbit',
  'com.google.android.apps.fitness': 'Google Fit',
  'com.garmin.android.apps.connectmobile': 'Garmin Connect',
  'com.xiaomi.wearable': 'Mi Fitness',
  'com.huami.watch.hmwatchmanager': 'Zepp',
  'com.withings.wiscale2': 'Withings',
  'com.ouraring.oura': 'Oura',
  'com.polar.polarflow': 'Polar Flow',
  'com.huawei.health': 'Huawei Health',
  'com.heytap.health.international': 'OHealth',
  'com.oneplus.health.international': 'OHealth',
  'com.noisefit': 'NoiseFit',
  'com.boat.crest': 'boAt Crest',
  'com.strava': 'Strava',
  'com.whoop.android': 'WHOOP',
  'com.cronometer.android.gold': 'Cronometer',
  'com.myfitnesspal.android': 'MyFitnessPal',
  'com.google.android.apps.healthdata': 'Health Connect',
};

const PERMISSION_LABELS: Record<string, string> = {
  'android.permission.health.READ_STEPS': 'Steps (read)',
  'android.permission.health.READ_DISTANCE': 'Distance (read)',
  'android.permission.health.READ_ACTIVE_CALORIES_BURNED': 'Active calories (read)',
  'android.permission.health.READ_SLEEP': 'Sleep (read)',
  'android.permission.health.READ_HEART_RATE': 'Heart rate (read)',
  'android.permission.health.READ_RESTING_HEART_RATE': 'Resting HR (read)',
  'android.permission.health.READ_HEART_RATE_VARIABILITY': 'HRV (read)',
  'android.permission.health.READ_OXYGEN_SATURATION': 'SpO2 (read)',
  'android.permission.health.READ_HYDRATION': 'Hydration (read)',
  'android.permission.health.READ_WEIGHT': 'Weight (read)',
  'android.permission.health.WRITE_HYDRATION': 'Hydration (write)',
  'android.permission.health.WRITE_WEIGHT': 'Weight (write)',
};

export function formatSourceAppName(
  sourcePackage?: string | null,
  sourceAppName?: string | null
): string {
  const cleanLabel = sourceAppName?.trim();
  if (cleanLabel && !cleanLabel.includes('.')) {
    return cleanLabel;
  }
  const pkg = sourcePackage?.trim();
  if (!pkg) return 'Google Health Connect';
  if (KNOWN_HEALTH_SOURCES[pkg]) {
    return KNOWN_HEALTH_SOURCES[pkg];
  }
  if (cleanLabel) return cleanLabel;
  const parts = pkg.split('.').filter(Boolean);
  const last = parts[parts.length - 1] || pkg;
  return last.charAt(0).toUpperCase() + last.slice(1);
}

export function formatPermissionLabel(permission: string): string {
  return (
    PERMISSION_LABELS[permission] ||
    permission
      .replace('android.permission.health.', '')
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

function isInRange(val: unknown, min: number, max: number): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

export function sanitizeHealthConnectWeight(weightKg?: number | null): number | null {
  if (!isInRange(weightKg, 25, 280)) return null;
  return Math.round(weightKg * 10) / 10;
}

export function isHealthConnectWritePermGranted(
  grantedPermissions: string[] | undefined,
  kind: 'hydration' | 'weight'
): boolean {
  if (!Array.isArray(grantedPermissions)) return false;
  const target =
    kind === 'hydration'
      ? 'android.permission.health.WRITE_HYDRATION'
      : 'android.permission.health.WRITE_WEIGHT';
  return grantedPermissions.includes(target);
}

/**
 * Safely merges a Health Connect summary into a DailyLog without overwriting
 * higher hardware step totals, valid manual sleep entries, or live vitals with invalid values.
 */
export function mergeHealthConnectDay(
  existing: DailyLog,
  summary: HealthConnectSummaryPayload,
  nowDate: Date = new Date()
): { nextDay: DailyLog; updatedMetrics: string[] } {
  const updatedMetrics: string[] = [];

  let nextSteps = existing.stepsCount;
  if (isInRange(summary.stepsCount, 1, 150000) && summary.stepsCount > existing.stepsCount) {
    nextSteps = Math.round(summary.stepsCount);
    updatedMetrics.push('Steps');
  }

  let nextDistanceKm = existing.sensorDistanceKm;
  if (
    isInRange(summary.distanceKm, 0.01, 300) &&
    summary.distanceKm > existing.sensorDistanceKm
  ) {
    nextDistanceKm = Math.round(summary.distanceKm * 100) / 100;
    updatedMetrics.push('Distance');
  }

  let nextActiveCalories = existing.hcActiveCaloriesKcal ?? null;
  if (isInRange(summary.activeCaloriesKcal, 1, 15000)) {
    const rounded = Math.round(summary.activeCaloriesKcal);
    if (nextActiveCalories === null || rounded >= nextActiveCalories) {
      if (nextActiveCalories !== rounded) {
        updatedMetrics.push('Active burn');
      }
      nextActiveCalories = rounded;
    }
  }

  let nextSleepMins = existing.sleepMins;
  let nextSleepSource = existing.sleepSource;
  if (isInRange(summary.sleepMins, 15, 960)) {
    const roundedSleep = Math.round(summary.sleepMins);
    const canReplace =
      existing.sleepSource !== 'manual' || existing.sleepMins <= 0;
    if (canReplace && roundedSleep > existing.sleepMins) {
      nextSleepMins = roundedSleep;
      nextSleepSource = 'health_connect';
      updatedMetrics.push('Sleep');
    }
  }

  let nextWaterMl = existing.waterMl;
  if (isInRange(summary.hydrationMl, 25, 10000) && summary.hydrationMl > existing.waterMl) {
    nextWaterMl = Math.round(summary.hydrationMl);
    updatedMetrics.push('Hydration');
  }

  let nextHr = existing.heartRateBpm;
  if (isInRange(summary.heartRateBpm, 25, 240)) {
    const roundedHr = Math.round(summary.heartRateBpm);
    if (nextHr !== roundedHr) updatedMetrics.push('Heart rate');
    nextHr = roundedHr;
  }

  let nextRestingHr = existing.restingHeartRateBpm ?? null;
  if (isInRange(summary.restingHeartRateBpm, 25, 150)) {
    const roundedRhr = Math.round(summary.restingHeartRateBpm);
    if (nextRestingHr !== roundedRhr) updatedMetrics.push('Resting HR');
    nextRestingHr = roundedRhr;
  }

  let nextHrv = existing.hrvMs;
  if (isInRange(summary.hrvMs, 1, 300)) {
    const roundedHrv = Math.round(summary.hrvMs);
    if (nextHrv !== roundedHrv) updatedMetrics.push('HRV');
    nextHrv = roundedHrv;
  }

  let nextSpo2 = existing.spo2Pct;
  if (isInRange(summary.spo2Pct, 60, 100)) {
    const roundedSpo2 = Math.round(summary.spo2Pct);
    if (nextSpo2 !== roundedSpo2) updatedMetrics.push('SpO2');
    nextSpo2 = roundedSpo2;
  }

  const nextSource = summary.connected
    ? formatSourceAppName(summary.sourcePackage, summary.sourceAppName)
    : existing.wearableDeviceName;

  const formattedTime = nowDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const nextDay: DailyLog = {
    ...existing,
    stepsCount: nextSteps,
    sensorDistanceKm: nextDistanceKm,
    hcActiveCaloriesKcal: nextActiveCalories,
    sleepMins: nextSleepMins,
    sleepSource: nextSleepSource,
    waterMl: nextWaterMl,
    heartRateBpm: nextHr,
    restingHeartRateBpm: nextRestingHr,
    hrvMs: nextHrv,
    spo2Pct: nextSpo2,
    wearableDeviceName: nextSource,
    lastWearableSyncAt: summary.connected ? formattedTime : existing.lastWearableSyncAt,
  };

  return { nextDay, updatedMetrics };
}

export function buildHealthConnectStatus(input: {
  isNative: boolean;
  permissionState: PermissionMatrix['healthConnect'];
  syncing?: boolean;
  lastError?: string | null;
  lastSyncAt?: string | null;
  wearableDeviceName?: string | null;
}): HealthConnectStatusDescriptor {
  if (!input.isNative) {
    return {
      kind: 'unavailable_web',
      headline: 'Android APK required',
      badgeLabel: 'Web preview',
      tone: 'muted',
      description:
        'Google Health Connect runs on Android 14+ devices. Install the Zestia Health APK on your phone to sync steps, sleep, heart rate, hydration, and weight.',
      primaryAction: 'none',
    };
  }

  if (input.permissionState === 'unavailable') {
    return {
      kind: 'unavailable_device',
      headline: 'Health Connect unavailable',
      badgeLabel: 'Unavailable',
      tone: 'amber',
      description:
        'Install or enable Health Connect on this Android device (API 34+ built-in, or via Play Store on Android 13).',
      primaryAction: 'connect',
    };
  }

  if (input.lastError && !input.syncing) {
    return {
      kind: 'error',
      headline: 'Sync interrupted',
      badgeLabel: 'Retry',
      tone: 'peach',
      description: input.lastError,
      primaryAction: 'retry',
    };
  }

  if (input.permissionState === 'not_connected') {
    return {
      kind: 'needs_permission',
      headline: 'Permissions needed',
      badgeLabel: 'Setup',
      tone: 'peach',
      description:
        'Grant read & write access in Health Connect so Zestia Health can pull wearable vitals and save water and weight logs.',
      primaryAction: 'connect',
    };
  }

  if (input.wearableDeviceName || input.lastSyncAt) {
    return {
      kind: 'synced',
      headline: input.wearableDeviceName || 'Health Connect',
      badgeLabel: input.syncing ? 'Syncing' : 'Synced',
      tone: 'mint',
      description: input.lastSyncAt
        ? `Last synced ${formatRelativeSyncTime(input.lastSyncAt)}`
        : 'Connected and ready for two-way sync.',
      primaryAction: 'sync',
    };
  }

  return {
    kind: 'ready_no_data',
    headline: 'Connected, awaiting records',
    badgeLabel: input.syncing ? 'Syncing' : 'Ready',
    tone: 'sky',
    description:
      'Permissions are enabled. Make sure your watch or fitness app writes to Health Connect, then tap Sync.',
    primaryAction: 'sync',
  };
}

export function formatRelativeSyncTime(
  value: string | null | undefined,
  nowMs: number = Date.now()
): string {
  if (!value) return 'Never';
  const parsedMs = Date.parse(value);
  if (Number.isNaN(parsedMs)) {
    return value;
  }
  const diffSec = Math.max(0, Math.round((nowMs - parsedMs) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(parsedMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function totalSyncedRecordCount(counts?: HealthConnectRecordCounts | null): number {
  if (!counts) return 0;
  return (
    (counts.steps ?? 0) +
    (counts.distance ?? 0) +
    (counts.activeCalories ?? 0) +
    (counts.sleep ?? 0) +
    (counts.heartRate ?? 0) +
    (counts.restingHeartRate ?? 0) +
    (counts.hrv ?? 0) +
    (counts.spo2 ?? 0) +
    (counts.hydration ?? 0) +
    (counts.weight ?? 0)
  );
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

export function createInitialHealthConnectSnapshot(): HealthConnectSyncSnapshot {
  return {
    syncing: false,
    lastSyncAttemptAt: null,
    lastSuccessfulSyncAt: null,
    lastError: null,
    lastSourceName: null,
    lastRecordCounts: {},
    grantedPermissions: [],
    missingPermissions: [],
    lastUpdatedMetrics: [],
    message: null,
  };
}
