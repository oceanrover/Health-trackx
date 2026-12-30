import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { DailyLog } from '../types/health';
import {
  buildHealthConnectStatus,
  formatPermissionLabel,
  formatRelativeSyncTime,
  formatSourceAppName,
  isHealthConnectWritePermGranted,
  mergeHealthConnectDay,
  sanitizeHealthConnectWeight,
  totalSyncedRecordCount,
  withTimeout,
} from './healthConnect';

function makeDay(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    dateKey: '2026-12-30',
    dayLetter: 'W',
    dayShort: 'Wed',
    dayNumber: 30,
    fullDateLabel: 'Dec 30',
    waterMl: 500,
    stepsCount: 4200,
    hourlySteps: {},
    sleepMins: 0,
    sleepSource: 'none',
    calories: 0,
    proteinG: 0,
    heartRateBpm: null,
    restingHeartRateBpm: null,
    hrvMs: null,
    spo2Pct: null,
    wearableDeviceName: null,
    lastWearableSyncAt: null,
    sensorActiveSeconds: 0,
    sensorDistanceKm: 2.8,
    hcActiveCaloriesKcal: null,
    stepSource: 'hardware_step_counter',
    workouts: [],
    ...overrides,
  };
}

describe('healthConnect helpers', () => {
  it('maps known package names and cleans unknown ones', () => {
    assert.equal(formatSourceAppName('com.sec.android.app.shealth'), 'Samsung Health');
    assert.equal(formatSourceAppName('com.fitbit.FitbitMobile'), 'Fitbit');
    assert.equal(formatSourceAppName('com.example.wellness', 'Custom Band'), 'Custom Band');
    assert.equal(formatSourceAppName('com.example.tracker'), 'Tracker');
    assert.equal(formatSourceAppName(null, null), 'Google Health Connect');
  });

  it('merges higher wearable metrics without overwriting higher hardware steps or manual sleep', () => {
    const existing = makeDay({
      stepsCount: 6500,
      sleepMins: 420,
      sleepSource: 'manual',
      waterMl: 1000,
    });
    const { nextDay, updatedMetrics } = mergeHealthConnectDay(
      existing,
      {
        available: true,
        connected: true,
        stepsCount: 4100, // lower than existing hardware count
        sleepMins: 480, // should NOT overwrite manual sleep
        heartRateBpm: 68,
        restingHeartRateBpm: 54,
        hrvMs: 62,
        spo2Pct: 98,
        distanceKm: 5.1,
        activeCaloriesKcal: 340,
        hydrationMl: 750, // lower than existing logged water
        sourcePackage: 'com.sec.android.app.shealth',
      },
      new Date('2026-12-30T10:15:00')
    );

    assert.equal(nextDay.stepsCount, 6500);
    assert.equal(nextDay.sleepMins, 420);
    assert.equal(nextDay.sleepSource, 'manual');
    assert.equal(nextDay.waterMl, 1000);
    assert.equal(nextDay.sensorDistanceKm, 5.1);
    assert.equal(nextDay.hcActiveCaloriesKcal, 340);
    assert.equal(nextDay.heartRateBpm, 68);
    assert.equal(nextDay.restingHeartRateBpm, 54);
    assert.equal(nextDay.hrvMs, 62);
    assert.equal(nextDay.spo2Pct, 98);
    assert.equal(nextDay.wearableDeviceName, 'Samsung Health');
    assert.ok(nextDay.lastWearableSyncAt);
    assert.deepEqual(
      updatedMetrics.sort(),
      ['Active burn', 'Distance', 'HRV', 'Heart rate', 'Resting HR', 'SpO2'].sort()
    );
  });

  it('rejects physiologically invalid sensor values and replaces screen-usage sleep', () => {
    const existing = makeDay({ sleepMins: 320, sleepSource: 'screen_usage' });
    const { nextDay } = mergeHealthConnectDay(existing, {
      available: true,
      connected: true,
      heartRateBpm: 450, // invalid
      spo2Pct: 15, // invalid
      sleepMins: 430, // valid wearable sleep beats estimate
      hydrationMl: 1200,
    });

    assert.equal(nextDay.heartRateBpm, null);
    assert.equal(nextDay.spo2Pct, null);
    assert.equal(nextDay.sleepMins, 430);
    assert.equal(nextDay.sleepSource, 'health_connect');
    assert.equal(nextDay.waterMl, 1200);
  });

  it('validates weight bounds and rounds to 1 decimal', () => {
    assert.equal(sanitizeHealthConnectWeight(72.36), 72.4);
    assert.equal(sanitizeHealthConnectWeight(10), null);
    assert.equal(sanitizeHealthConnectWeight(400), null);
    assert.equal(sanitizeHealthConnectWeight(undefined), null);
  });

  it('builds honest status descriptors across web, permission, ready, error, and synced states', () => {
    const web = buildHealthConnectStatus({ isNative: false, permissionState: 'unavailable' });
    assert.equal(web.kind, 'unavailable_web');
    assert.equal(web.primaryAction, 'none');

    const needsPerm = buildHealthConnectStatus({ isNative: true, permissionState: 'not_connected' });
    assert.equal(needsPerm.kind, 'needs_permission');
    assert.equal(needsPerm.primaryAction, 'connect');

    const err = buildHealthConnectStatus({
      isNative: true,
      permissionState: 'granted',
      lastError: 'Timed out',
    });
    assert.equal(err.kind, 'error');
    assert.equal(err.primaryAction, 'retry');

    const ready = buildHealthConnectStatus({ isNative: true, permissionState: 'granted' });
    assert.equal(ready.kind, 'ready_no_data');
    assert.equal(ready.primaryAction, 'sync');

    const synced = buildHealthConnectStatus({
      isNative: true,
      permissionState: 'granted',
      wearableDeviceName: 'Fitbit',
      lastSyncAt: '2026-12-30T10:15:00.000Z',
    });
    assert.equal(synced.kind, 'synced');
    assert.equal(synced.tone, 'mint');
  });

  it('formats permission labels, relative sync times, record counts, and timeouts', async () => {
    assert.equal(
      formatPermissionLabel('android.permission.health.READ_RESTING_HEART_RATE'),
      'Resting HR (read)'
    );
    assert.equal(
      isHealthConnectWritePermGranted(['android.permission.health.WRITE_HYDRATION'], 'hydration'),
      true
    );
    assert.equal(
      isHealthConnectWritePermGranted(['android.permission.health.WRITE_HYDRATION'], 'weight'),
      false
    );

    const now = Date.parse('2026-12-30T12:00:00.000Z');
    assert.equal(formatRelativeSyncTime('2026-12-30T11:59:40.000Z', now), 'Just now');
    assert.equal(formatRelativeSyncTime('2026-12-30T11:45:00.000Z', now), '15m ago');
    assert.equal(formatRelativeSyncTime('2026-12-30T09:00:00.000Z', now), '3h ago');
    assert.equal(formatRelativeSyncTime('10:42 AM', now), '10:42 AM');
    assert.equal(totalSyncedRecordCount({ steps: 5, sleep: 1, heartRate: 12 }), 18);

    const ok = await withTimeout(Promise.resolve('done'), 200, 'Timeout');
    assert.equal(ok, 'done');

    await assert.rejects(
      () => withTimeout(new Promise(() => {}), 25, 'Health Connect timed out'),
      /Health Connect timed out/
    );
  });
});
