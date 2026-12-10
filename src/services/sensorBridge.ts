import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { SensorPermissionState, StepSource } from '../types/health';

interface HardwareSensorsNativePlugin {
  getCapabilities(): Promise<{
    isNative: boolean;
    hasStepCounter: boolean;
    hasAccelerometer: boolean;
    hasHeartRateSensor: boolean;
    activityPermissionGranted: boolean;
    storedStepsToday: number;
  }>;
  requestSensorPermissions(): Promise<{ granted: boolean }>;
  startSensors(): Promise<{
    started: boolean;
    source: StepSource;
    stepsToday: number;
  }>;
  stopSensors(): Promise<{ stopped: boolean }>;
  addListener(
    eventName: 'stepUpdate',
    listenerFunc: (data: { stepsToday: number; source: StepSource }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'motionUpdate',
    listenerFunc: (data: { linearMagnitude: number; isMoving: boolean }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'heartRateUpdate',
    listenerFunc: (data: { bpm: number; source: string }) => void
  ): Promise<PluginListenerHandle>;
}

const HardwareSensorsNative = registerPlugin<HardwareSensorsNativePlugin>('HardwareSensors');

export interface SensorCapabilities {
  isNative: boolean;
  hasStepCounter: boolean;
  hasAccelerometer: boolean;
  hasCamera: boolean;
  hasGeolocation: boolean;
  hasHeartRateSensor: boolean;
}

export interface SensorListenerCallbacks {
  onStepsUpdate: (stepsToday: number, source: StepSource, isAbsolute: boolean) => void;
  onMotionPulse: (activeMoving: boolean) => void;
  onHeartRate?: (bpm: number) => void;
  onStatusChange: (state: SensorPermissionState, source: StepSource) => void;
}

export function getSensorCapabilities(): SensorCapabilities {
  const isNative = Capacitor.isNativePlatform();
  const hasCamera =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const hasGeolocation =
    typeof navigator !== 'undefined' && Boolean(navigator.geolocation);
  const hasWebMotion =
    typeof window !== 'undefined' && 'DeviceMotionEvent' in window;

  return {
    isNative,
    hasStepCounter: isNative,
    hasAccelerometer: isNative || hasWebMotion,
    hasCamera,
    hasGeolocation,
    hasHeartRateSensor: false,
  };
}

export class HardwareSensorManager {
  private callbacks: SensorListenerCallbacks;
  private nativeHandles: PluginListenerHandle[] = [];
  private webMotionHandler: ((e: DeviceMotionEvent) => void) | null = null;
  private motionDetectionTimeout: number | null = null;
  private receivedWebMotionEvent = false;
  private running = false;

  // Web DeviceMotion high-pass gravity filter + rhythmic step detector
  private gravity = { x: 0, y: 0, z: 9.81 };
  private lastPeakMs = 0;
  private lastCadenceMs = 0;
  private consecutivePeaks = 0;

  constructor(callbacks: SensorListenerCallbacks) {
    this.callbacks = callbacks;
  }

  async checkNativeCapabilities(): Promise<SensorCapabilities> {
    const base = getSensorCapabilities();
    if (!base.isNative) {
      return base;
    }
    try {
      const nativeCaps = await HardwareSensorsNative.getCapabilities();
      return {
        ...base,
        hasStepCounter: nativeCaps.hasStepCounter,
        hasAccelerometer: nativeCaps.hasAccelerometer,
        hasHeartRateSensor: nativeCaps.hasHeartRateSensor,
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

    // Browser / Web fallback using real DeviceMotionEvent hardware accelerometer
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
              true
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

    // iOS Safari requires explicit user gesture for DeviceMotionEvent.requestPermission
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
      this.callbacks.onStepsUpdate(data.stepsToday, data.source, true);
    });
    const motionHandle = await HardwareSensorsNative.addListener('motionUpdate', (data) => {
      this.callbacks.onMotionPulse(data.isMoving);
    });
    const hrHandle = await HardwareSensorsNative.addListener('heartRateUpdate', (data) => {
      if (this.callbacks.onHeartRate) {
        this.callbacks.onHeartRate(data.bpm);
      }
    });

    this.nativeHandles = [stepHandle, motionHandle, hrHandle];
    const started = await HardwareSensorsNative.startSensors();
    if (started.started) {
      this.callbacks.onStatusChange('listening', started.source);
      if (started.stepsToday > 0) {
        this.callbacks.onStepsUpdate(started.stepsToday, started.source, true);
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

      // Remove gravity if raw accelerationIncludingGravity is used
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

    // Honestly report unavailable if the device has no accelerometer emitting events (e.g. desktop PC)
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
