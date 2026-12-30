import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import type {
  DeviceBatterySnapshot,
  NotificationSettings,
  PermissionMatrix,
  RouteCoordinate,
  SensorPermissionState,
  StepSource,
} from '../../types/health';

import {
  withTimeout,
  type HealthConnectSummaryPayload,
} from '../../utils/healthConnect';
import {
  REORDER_HAPTIC_THROTTLE_MS,
  createHapticGate,
  getHapticSpec,
  isHapticsEnabled,
  shouldFireHaptic,
  type HapticKind,
} from '../../utils/haptics';

export type NativeHealthConnectSummary = HealthConnectSummaryPayload;
const hapticGate = createHapticGate();
const reorderHapticGate = createHapticGate(REORDER_HAPTIC_THROTTLE_MS);

interface HardwareSensorsNativePlugin {
  getCapabilities(): Promise<{
    isNative: boolean;
    hasStepCounter: boolean;
    hasAccelerometer: boolean;
    activityPermissionGranted: boolean;
    notificationsPermissionGranted: boolean;
    locationPermissionGranted: boolean;
    backgroundServiceRunning: boolean;
    storedStepsToday: number;
    hourlySteps: string;
    sleepEstimate: string;
    healthConnectAvailable: boolean;
    healthConnectPermissionsGranted: boolean;
  }>;
  requestSensorPermissions(): Promise<{ granted: boolean }>;
  startSensors(): Promise<{
    started: boolean;
    source: StepSource;
    stepsToday: number;
    hourlySteps: string;
  }>;
  stopSensors(): Promise<{ stopped: boolean }>;
  startBackgroundStepService(): Promise<{ running: boolean }>;
  stopBackgroundStepService(): Promise<{ running: boolean }>;
  openAppSettings(): Promise<void>;
  connectHealthConnect(): Promise<{ opened: boolean; error?: string }>;
  readHealthConnectSummary(): Promise<NativeHealthConnectSummary>;
  writeHealthConnectHydration(opts: { ml: number }): Promise<{ written: boolean; error?: string }>;
  writeHealthConnectWeight(opts: { weightKg: number }): Promise<{ written: boolean; error?: string }>;
  addListener(
    eventName: 'stepUpdate',
    listenerFunc: (data: { stepsToday: number; source: StepSource; hourlySteps?: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'motionUpdate',
    listenerFunc: (data: { isMoving: boolean }) => void
  ): Promise<PluginListenerHandle>;
}

const HardwareSensorsNative = registerPlugin<HardwareSensorsNativePlugin>('HardwareSensors');

export interface SensorCapabilities {
  isNative: boolean;
  hasStepCounter: boolean;
  hasAccelerometer: boolean;
  hasGeolocation: boolean;
  healthConnectAvailable: boolean;
}

export interface SleepEstimateData {
  dateKey: string;
  startMs: number;
  endMs: number;
  durationMins: number;
  source: 'screen_usage';
}

export interface SensorListenerCallbacks {
  onStepsUpdate: (
    stepsToday: number,
    source: StepSource,
    isAbsolute: boolean,
    hourlySteps?: Record<string, number>
  ) => void;
  onMotionPulse: (activeMoving: boolean) => void;
  onSleepEstimate?: (estimate: SleepEstimateData) => void;
  onStatusChange: (state: SensorPermissionState, source: StepSource) => void;
  onBackgroundStateChange?: (running: boolean) => void;
}

function parseHourlyMap(raw?: string): Record<string, number> | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function getBaseCapabilities(): SensorCapabilities {
  const isNative = Capacitor.isNativePlatform();
  return {
    isNative,
    hasStepCounter: isNative,
    hasAccelerometer: isNative || (typeof window !== 'undefined' && 'DeviceMotionEvent' in window),
    hasGeolocation: typeof navigator !== 'undefined' && Boolean(navigator.geolocation),
    healthConnectAvailable: isNative,
  };
}

export async function triggerHaptic(kind: HapticKind = 'light_tap'): Promise<void> {
  const gate = kind === 'reorder_tick' ? reorderHapticGate : hapticGate;
  if (!shouldFireHaptic(isHapticsEnabled(), gate.shouldTrigger(Date.now()))) return;
  const spec = getHapticSpec(kind);
  try {
    if (Capacitor.isNativePlatform()) {
      if (spec.impact === 'selection') {
        await Haptics.selectionChanged();
      } else if (spec.impact === 'medium') {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(spec.vibrateMs);
    }
  } catch {
    // Ignore on unsupported browsers or when system haptics are disabled
  }
}

export async function triggerLightHaptic(): Promise<void> {
  await triggerHaptic('light_tap');
}

export async function triggerSectionHaptic(): Promise<void> {
  await triggerHaptic('section_open');
}

export async function triggerTabHaptic(): Promise<void> {
  await triggerHaptic('tab_switch');
}

export async function triggerBackHaptic(): Promise<void> {
  await triggerHaptic('back');
}

export async function triggerLongPressHaptic(): Promise<void> {
  await triggerHaptic('long_press');
}

export async function triggerReorderTickHaptic(): Promise<void> {
  await triggerHaptic('reorder_tick');
}

export async function fetchDeviceSnapshot(): Promise<DeviceBatterySnapshot> {
  try {
    const [info, battery] = await Promise.all([
      Device.getInfo(),
      Device.getBatteryInfo().catch(() => ({ batteryLevel: undefined, isCharging: undefined })),
    ]);
    return {
      model: info.model || 'Unknown Device',
      manufacturer: info.manufacturer || '',
      operatingSystem: info.operatingSystem || 'web',
      osVersion: info.osVersion || '',
      batteryLevelPct:
        typeof battery.batteryLevel === 'number' ? Math.round(battery.batteryLevel * 100) : null,
      isCharging: typeof battery.isCharging === 'boolean' ? battery.isCharging : null,
    };
  } catch {
    return {
      model: 'Browser',
      manufacturer: '',
      operatingSystem: 'web',
      osVersion: '',
      batteryLevelPct: null,
      isCharging: null,
    };
  }
}

export async function fetchPermissionMatrix(): Promise<PermissionMatrix> {
  if (Capacitor.isNativePlatform()) {
    try {
      const [caps, loc] = await Promise.all([
        HardwareSensorsNative.getCapabilities(),
        Geolocation.checkPermissions().catch(() => ({ location: 'prompt' as const })),
      ]);
      const locState =
        loc.location === 'granted'
          ? 'granted'
          : loc.location === 'denied'
          ? 'denied'
          : 'prompt';
      return {
        activityRecognition: caps.activityPermissionGranted ? 'granted' : 'prompt',
        location: locState,
        notifications: caps.notificationsPermissionGranted ? 'granted' : 'prompt',
        healthConnect: !caps.healthConnectAvailable
          ? 'unavailable'
          : caps.healthConnectPermissionsGranted
          ? 'granted'
          : 'not_connected',
        backgroundServiceRunning: caps.backgroundServiceRunning,
      };
    } catch {
      return {
        activityRecognition: 'unavailable',
        location: 'unavailable',
        notifications: 'unavailable',
        healthConnect: 'unavailable',
        backgroundServiceRunning: false,
      };
    }
  }

  return {
    activityRecognition:
      typeof window !== 'undefined' && 'DeviceMotionEvent' in window ? 'prompt' : 'unavailable',
    location:
      typeof navigator !== 'undefined' && navigator.geolocation ? 'prompt' : 'unavailable',
    notifications:
      typeof Notification !== 'undefined'
        ? Notification.permission === 'granted'
          ? 'granted'
          : Notification.permission === 'denied'
          ? 'denied'
          : 'prompt'
        : 'unavailable',
    healthConnect: 'unavailable',
    backgroundServiceRunning: false,
  };
}

export async function openAndroidAppSettings(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await HardwareSensorsNative.openAppSettings();
  }
}

export async function openHealthConnectPermissions(): Promise<{ opened: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { opened: false, error: 'Health Connect is only available on Android devices.' };
  }
  try {
    return await withTimeout(
      HardwareSensorsNative.connectHealthConnect(),
      6000,
      'Could not open Health Connect permissions.'
    );
  } catch (err) {
    return {
      opened: false,
      error: err instanceof Error ? err.message : 'Unable to open Health Connect.',
    };
  }
}

export async function readHealthConnectVitals(): Promise<NativeHealthConnectSummary> {
  if (!Capacitor.isNativePlatform()) {
    return {
      available: false,
      connected: false,
      message: 'Requires Android APK with Google Health Connect & a connected wearable.',
    };
  }
  try {
    return await withTimeout(
      HardwareSensorsNative.readHealthConnectSummary(),
      8000,
      'Health Connect sync timed out. Please try again.'
    );
  } catch (err) {
    return {
      available: true,
      connected: false,
      errors: [err instanceof Error ? err.message : 'Sync failed'],
      message: err instanceof Error ? err.message : 'Unable to read Health Connect records.',
    };
  }
}

export async function writeHealthConnectWater(ml: number): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !Number.isFinite(ml) || ml <= 0) return false;
  try {
    const res = await withTimeout(
      HardwareSensorsNative.writeHealthConnectHydration({ ml: Math.round(ml) }),
      5000,
      'Hydration write timed out'
    );
    return Boolean(res.written);
  } catch {
    return false;
  }
}

export async function writeHealthConnectWeight(weightKg: number): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !Number.isFinite(weightKg) || weightKg < 25 || weightKg > 280) {
    return false;
  }
  try {
    const res = await withTimeout(
      HardwareSensorsNative.writeHealthConnectWeight({ weightKg: Math.round(weightKg * 10) / 10 }),
      5000,
      'Weight write timed out'
    );
    return Boolean(res.written);
  } catch {
    return false;
  }
}

export async function startNativeBackgroundStepService(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const perm = await HardwareSensorsNative.requestSensorPermissions();
    if (!perm.granted) return false;
    const res = await HardwareSensorsNative.startBackgroundStepService();
    return Boolean(res.running);
  } catch {
    return false;
  }
}

export async function stopNativeBackgroundStepService(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await HardwareSensorsNative.stopBackgroundStepService();
  } catch {
    // Ignore
  }
}

export async function syncLocalReminders(settings: NotificationSettings): Promise<void> {
  try {
    if (!Capacitor.isNativePlatform()) return;
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    }

    await LocalNotifications.cancel({
      notifications: [{ id: 101 }, { id: 102 }, { id: 103 }],
    });

    const schedules: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];

    if (settings.waterEnabled) {
      const everyHours = Math.max(1, Math.min(6, settings.waterIntervalHours || 2));
      schedules.push({
        id: 101,
        title: 'Hydration reminder',
        body: 'Time to drink water and log your hydration.',
        schedule: {
          every: 'hour',
          count: everyHours,
          allowWhileIdle: true,
        },
      });
    }

    if (settings.bedtimeEnabled) {
      const [hStr, mStr] = (settings.bedtimeTime || '22:30').split(':');
      const hour = Number(hStr) || 22;
      const minute = Number(mStr) || 30;
      schedules.push({
        id: 102,
        title: 'Bedtime wind-down',
        body: 'Preparing for sleep helps recovery and readiness tomorrow.',
        schedule: {
          on: { hour, minute },
          allowWhileIdle: true,
        },
      });
    }

    if (settings.inactivityEnabled) {
      schedules.push({
        id: 103,
        title: 'Move reminder',
        body: 'Take a short 2-minute walk to keep your step streak moving.',
        schedule: {
          every: 'hour',
          count: 3,
          allowWhileIdle: true,
        },
      });
    }

    if (schedules.length > 0) {
      await LocalNotifications.schedule({ notifications: schedules });
    }
  } catch {
    // Ignore notification scheduling failures on unsupported hosts
  }
}

export async function watchLiveGps(
  onPoint: (lat: number, lon: number, accuracy: number) => void,
  onError: (message: string) => void
): Promise<() => Promise<void>> {
  if (Capacitor.isNativePlatform()) {
    try {
      const check = await Geolocation.checkPermissions();
      if (check.location !== 'granted') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          onError('Location permission denied');
          return async () => {};
        }
      }
      const watchId = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 },
        (pos, err) => {
          if (err) {
            onError(err.message || 'GPS signal unavailable');
            return;
          }
          if (pos) {
            onPoint(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          }
        }
      );
      return async () => {
        await Geolocation.clearWatch({ id: watchId });
      };
    } catch (err) {
      onError(err instanceof Error ? err.message : 'GPS unavailable');
      return async () => {};
    }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError('GPS unsupported on this browser');
    return async () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (pos) => onPoint(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
    (err) => onError(err.message || 'GPS unavailable'),
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
  );

  return async () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

export async function getCurrentGpsPosition(): Promise<RouteCoordinate | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const check = await Geolocation.checkPermissions();
      if (check.location !== 'granted') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          return null;
        }
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 10000,
      });
      return {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        timestampMs: Date.now(),
      };
    } catch {
      return null;
    }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }

  return new Promise<RouteCoordinate | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestampMs: Date.now(),
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  });
}

export class HardwareSensorManager {
  private callbacks: SensorListenerCallbacks;
  private nativeHandles: PluginListenerHandle[] = [];
  private webMotionHandler: ((e: DeviceMotionEvent) => void) | null = null;
  private motionDetectionTimeout: number | null = null;
  private receivedWebMotionEvent = false;
  private running = false;

  private gravity = { x: 0, y: 0, z: 9.81 };
  private lastPeakMs = 0;
  private lastCadenceMs = 0;
  private consecutivePeaks = 0;

  constructor(callbacks: SensorListenerCallbacks) {
    this.callbacks = callbacks;
  }

  async checkCapabilities(): Promise<SensorCapabilities> {
    const base = getBaseCapabilities();
    if (!base.isNative) return base;
    try {
      const caps = await HardwareSensorsNative.getCapabilities();
      if (caps.sleepEstimate && this.callbacks.onSleepEstimate) {
        try {
          const parsed = JSON.parse(caps.sleepEstimate) as SleepEstimateData;
          if (parsed && parsed.durationMins > 0) {
            this.callbacks.onSleepEstimate(parsed);
          }
        } catch {
          // Ignore malformed estimate
        }
      }
      if (this.callbacks.onBackgroundStateChange) {
        this.callbacks.onBackgroundStateChange(caps.backgroundServiceRunning);
      }
      return {
        ...base,
        hasStepCounter: caps.hasStepCounter,
        hasAccelerometer: caps.hasAccelerometer,
        healthConnectAvailable: caps.healthConnectAvailable,
      };
    } catch {
      return base;
    }
  }

  async requestAndStart(): Promise<SensorPermissionState> {
    if (Capacitor.isNativePlatform()) {
      try {
        const perm = await HardwareSensorsNative.requestSensorPermissions();
        if (!perm.granted) {
          this.callbacks.onStatusChange('denied', 'none');
          return 'denied';
        }
        await this.startNativeListeners();
        return 'listening';
      } catch {
        this.callbacks.onStatusChange('unavailable', 'none');
        return 'unavailable';
      }
    }

    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      this.callbacks.onStatusChange('unavailable', 'none');
      return 'unavailable';
    }

    const DeviceMotionTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceMotionTyped.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionTyped.requestPermission();
        if (permission !== 'granted') {
          this.callbacks.onStatusChange('denied', 'none');
          return 'denied';
        }
      } catch {
        this.callbacks.onStatusChange('needs_permission', 'none');
        return 'needs_permission';
      }
    }

    this.startWebMotionListener();
    return 'listening';
  }

  async tryAutoStart(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      try {
        const caps = await HardwareSensorsNative.getCapabilities();
        if (caps.activityPermissionGranted) {
          await this.startNativeListeners();
          if (caps.storedStepsToday > 0) {
            this.callbacks.onStepsUpdate(
              caps.storedStepsToday,
              caps.hasStepCounter ? 'hardware_step_counter' : 'hardware_accelerometer',
              true,
              parseHourlyMap(caps.hourlySteps)
            );
          }
        } else {
          this.callbacks.onStatusChange('needs_permission', 'none');
        }
      } catch {
        this.callbacks.onStatusChange('unavailable', 'none');
      }
      return;
    }

    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      this.callbacks.onStatusChange('unavailable', 'none');
      return;
    }

    const DeviceMotionTyped = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceMotionTyped.requestPermission === 'function') {
      this.callbacks.onStatusChange('needs_permission', 'none');
      return;
    }

    this.startWebMotionListener();
  }

  private async startNativeListeners(): Promise<void> {
    if (this.running) return;
    this.running = true;

    const stepHandle = await HardwareSensorsNative.addListener('stepUpdate', (data) => {
      this.callbacks.onStepsUpdate(
        data.stepsToday,
        data.source,
        true,
        parseHourlyMap(data.hourlySteps)
      );
    });
    const motionHandle = await HardwareSensorsNative.addListener('motionUpdate', (data) => {
      this.callbacks.onMotionPulse(data.isMoving);
    });

    this.nativeHandles = [stepHandle, motionHandle];
    const started = await HardwareSensorsNative.startSensors();
    if (started.started) {
      this.callbacks.onStatusChange('listening', started.source);
      if (started.stepsToday > 0) {
        this.callbacks.onStepsUpdate(
          started.stepsToday,
          started.source,
          true,
          parseHourlyMap(started.hourlySteps)
        );
      }
    } else {
      this.callbacks.onStatusChange('unavailable', 'none');
    }
  }

  private startWebMotionListener(): void {
    if (this.webMotionHandler) return;
    this.running = true;
    this.receivedWebMotionEvent = false;

    const handleMotion = (event: DeviceMotionEvent) => {
      const accel = event.acceleration ?? event.accelerationIncludingGravity;
      if (!accel || (accel.x === null && accel.y === null && accel.z === null)) {
        return;
      }

      if (!this.receivedWebMotionEvent) {
        this.receivedWebMotionEvent = true;
        if (this.motionDetectionTimeout) {
          window.clearTimeout(this.motionDetectionTimeout);
          this.motionDetectionTimeout = null;
        }
        this.callbacks.onStatusChange('listening', 'web_motion');
      }

      const rx = accel.x ?? 0;
      const ry = accel.y ?? 0;
      const rz = accel.z ?? 0;

      let lx = rx;
      let ly = ry;
      let lz = rz;

      if (!event.acceleration || event.acceleration.x === null) {
        const alpha = 0.8;
        this.gravity.x = alpha * this.gravity.x + (1 - alpha) * rx;
        this.gravity.y = alpha * this.gravity.y + (1 - alpha) * ry;
        this.gravity.z = alpha * this.gravity.z + (1 - alpha) * rz;
        lx = rx - this.gravity.x;
        ly = ry - this.gravity.y;
        lz = rz - this.gravity.z;
      }

      const magnitude = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const now = performance.now();

      if (magnitude > 1.85 && magnitude < 18.0 && now - this.lastPeakMs > 290) {
        if (now - this.lastCadenceMs > 1800) {
          this.consecutivePeaks = 0;
        }
        this.consecutivePeaks += 1;
        this.lastCadenceMs = now;
        this.lastPeakMs = now;

        if (this.consecutivePeaks >= 2) {
          this.callbacks.onStepsUpdate(1, 'web_motion', false);
          this.callbacks.onMotionPulse(true);
        }
      }
    };

    this.webMotionHandler = handleMotion;
    window.addEventListener('devicemotion', handleMotion);

    this.motionDetectionTimeout = window.setTimeout(() => {
      if (!this.receivedWebMotionEvent) {
        this.callbacks.onStatusChange('unavailable', 'none');
      }
    }, 1800);
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.motionDetectionTimeout) {
      window.clearTimeout(this.motionDetectionTimeout);
      this.motionDetectionTimeout = null;
    }
    if (this.webMotionHandler) {
      window.removeEventListener('devicemotion', this.webMotionHandler);
      this.webMotionHandler = null;
    }
    if (this.nativeHandles.length > 0) {
      await Promise.all(this.nativeHandles.map((h) => h.remove()));
      this.nativeHandles = [];
    }
    if (Capacitor.isNativePlatform()) {
      try {
        await HardwareSensorsNative.stopSensors();
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
