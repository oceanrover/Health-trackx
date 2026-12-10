import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearAllPersistedHealth,
  loadPersistedHealth,
  savePersistedHealth,
} from '../services/storage/healthStorage';
import {
  fetchDeviceSnapshot,
  fetchPermissionMatrix,
  getBaseCapabilities,
  HardwareSensorManager,
  haversineDistanceKm,
  openAndroidAppSettings,
  openHealthConnectPermissions,
  readHealthConnectVitals,
  type SensorCapabilities,
  startNativeBackgroundStepService,
  stopNativeBackgroundStepService,
  syncLocalReminders,
  watchLiveGps,
} from '../services/sensors/sensorBridge';
import type {
  AccentTheme,
  AppSettings,
  AppTab,
  DailyLog,
  DailyTargets,
  DetailSheetType,
  DeviceBatterySnapshot,
  GenderOption,
  LiveWorkoutSession,
  NotificationSettings,
  PermissionMatrix,
  PersistedHealthData,
  SensorPermissionState,
  StepSource,
  ThemeMode,
  UndoToastItem,
  UnitPreferences,
  UserProfile,
  WeightEntry,
  WorkoutEntry,
  WorkoutType,
} from '../types/health';
import {
  buildDayMeta,
  calculateStepCaloriesKcal,
  calculateStepDistanceKm,
  computeDayReadiness,
  getRecentDateEntries,
  getTodayDateKey,
} from '../utils/healthMath';

interface HealthContextValue {
  isHydrated: boolean;
  hasCompletedSetup: boolean;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  activeSheet: DetailSheetType;
  setActiveSheet: (sheet: DetailSheetType) => void;
  selectedDateKey: string;
  todayDateKey: string;
  selectDate: (dateKey: string) => void;
  weekDays: DailyLog[];
  monthDays: DailyLog[];
  currentDay: DailyLog;
  profile: UserProfile;
  targets: DailyTargets;
  settings: AppSettings;
  weightHistory: WeightEntry[];
  unlockedBadges: string[];
  confettiBurstId: number;
  sensorCapabilities: SensorCapabilities;
  sensorStatus: SensorPermissionState;
  stepSource: StepSource;
  motionMoving: boolean;
  deviceSnapshot: DeviceBatterySnapshot;
  permissionMatrix: PermissionMatrix;
  liveWorkout: LiveWorkoutSession | null;
  undoToast: UndoToastItem | null;
  stepsDistanceKm: number;
  stepsCaloriesKcal: number;
  activeMinutesToday: number;
  readinessScore: number | null;
  bestStepsDay: DailyLog | null;
  streakDays: number;
  enableMotionSensors: () => Promise<SensorPermissionState>;
  connectHealthConnect: () => Promise<{ opened: boolean; error?: string }>;
  syncHealthConnect: () => Promise<{ connected: boolean; message?: string }>;
  refreshDeviceAndPermissions: () => Promise<void>;
  openAppSettings: () => Promise<void>;
  toggleBackgroundStepService: (enabled: boolean) => Promise<void>;
  logWater: (deltaMl: number) => void;
  logFuel: (kcal: number, proteinG: number) => void;
  logSleep: (sleepMins: number, bedtimeLabel?: string, wakeLabel?: string) => void;
  addWeightEntry: (weightKg: number) => void;
  startWorkout: (type: WorkoutType) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  stopWorkout: () => void;
  addManualWorkout: (input: {
    type: 'gym' | 'yoga';
    title: string;
    durationMin: number;
  }) => void;
  deleteWorkout: (workoutId: string) => void;
  completeSetup: (
    nextProfile: Partial<UserProfile>,
    nextTargets: DailyTargets
  ) => void;
  updateProfile: (partial: Partial<UserProfile>) => void;
  updateTargets: (next: Partial<DailyTargets>) => void;
  updateUnits: (next: Partial<UnitPreferences>) => void;
  updateTheme: (theme: ThemeMode) => void;
  updateAccent: (accent: AccentTheme) => void;
  updateNotifications: (next: Partial<NotificationSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => Promise<{ ok: boolean; error?: string }>;
  resetAllData: () => Promise<void>;
  triggerUndo: () => void;
  dismissUndo: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Alex Morgan',
  firstName: 'Alex',
  initials: 'AM',
  photoDataUrl: null,
  heightCm: 172,
  weightKg: 68,
  age: 27,
  gender: 'prefer_not_to_say',
};

const DEFAULT_TARGETS: DailyTargets = {
  steps: 10000,
  waterMl: 2500,
  sleepHrs: 8,
  calories: 2200,
  proteinG: 130,
};

const DEFAULT_SETTINGS: AppSettings = {
  units: {
    distance: 'km',
    weight: 'kg',
    water: 'ml',
  },
  theme: 'amoled',
  accent: 'blue',
  notifications: {
    waterEnabled: false,
    waterIntervalHours: 2,
    bedtimeEnabled: false,
    bedtimeTime: '22:30',
    inactivityEnabled: false,
  },
  backgroundStepService: false,
};

function computeInitials(name: string): { firstName: string; initials: string } {
  const cleaned = name.trim();
  if (!cleaned) return { firstName: 'Friend', initials: 'AH' };
  const parts = cleaned.split(/\s+/);
  const firstName = parts[0] || 'Friend';
  const initials =
    parts.length >= 2
      ? `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  return { firstName, initials };
}

function createEmptyDay(date: Date): DailyLog {
  const meta = buildDayMeta(date);
  return {
    ...meta,
    waterMl: 0,
    stepsCount: 0,
    hourlySteps: {},
    sleepMins: 0,
    sleepSource: 'none',
    calories: 0,
    proteinG: 0,
    heartRateBpm: null,
    hrvMs: null,
    spo2Pct: null,
    wearableDeviceName: null,
    lastWearableSyncAt: null,
    sensorActiveSeconds: 0,
    sensorDistanceKm: 0,
    stepSource: 'none',
    workouts: [],
  };
}

function createCalendarWindow(
  existingDays: Record<string, DailyLog> | undefined,
  count: number
): Record<string, DailyLog> {
  const entries = getRecentDateEntries(count);
  const days: Record<string, DailyLog> = {};
  for (const { dateKey, date } of entries) {
    const meta = buildDayMeta(date);
    const saved = existingDays?.[dateKey];
    if (saved) {
      days[dateKey] = {
        ...createEmptyDay(date),
        ...saved,
        ...meta,
        hourlySteps: saved.hourlySteps ?? {},
        workouts: Array.isArray(saved.workouts) ? saved.workouts : [],
      };
    } else {
      days[dateKey] = createEmptyDay(date);
    }
  }
  return days;
}

const HealthContext = createContext<HealthContextValue | null>(null);

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const initialToday = getTodayDateKey();

  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedSetup, setHasCompletedSetup] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeSheet, setActiveSheet] = useState<DetailSheetType>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialToday);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [days, setDays] = useState<Record<string, DailyLog>>(() =>
    createCalendarWindow(undefined, 30)
  );
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);
  const [confettiBurstId, setConfettiBurstId] = useState(0);

  const [sensorCapabilities, setSensorCapabilities] = useState<SensorCapabilities>(() =>
    getBaseCapabilities()
  );
  const [sensorStatus, setSensorStatus] = useState<SensorPermissionState>('idle');
  const [stepSource, setStepSource] = useState<StepSource>('none');
  const [motionMoving, setMotionMoving] = useState(false);

  const [deviceSnapshot, setDeviceSnapshot] = useState<DeviceBatterySnapshot>({
    model: 'Device',
    manufacturer: '',
    operatingSystem: 'web',
    osVersion: '',
    batteryLevelPct: null,
    isCharging: null,
  });

  const [permissionMatrix, setPermissionMatrix] = useState<PermissionMatrix>({
    activityRecognition: 'prompt',
    location: 'prompt',
    notifications: 'prompt',
    healthConnect: 'unavailable',
    backgroundServiceRunning: false,
  });

  const [liveWorkout, setLiveWorkout] = useState<LiveWorkoutSession | null>(null);
  const [undoToast, setUndoToast] = useState<UndoToastItem | null>(null);

  const undoSnapshotRef = useRef<{
    days: Record<string, DailyLog>;
    weightHistory: WeightEntry[];
    selectedDateKey: string;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const sensorManagerRef = useRef<HardwareSensorManager | null>(null);
  const gpsStopRef = useRef<(() => Promise<void>) | null>(null);
  const lastGpsCoordRef = useRef<{ lat: number; lon: number } | null>(null);
  const liveWorkoutRef = useRef<LiveWorkoutSession | null>(null);
  liveWorkoutRef.current = liveWorkout;

  // Hydrate offline storage (@capacitor/preferences + IndexedDB + localStorage)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await loadPersistedHealth();
      if (!mounted) return;
      if (saved) {
        setHasCompletedSetup(Boolean(saved.hasCompletedSetup));
        if (saved.profile) {
          setProfile({ ...DEFAULT_PROFILE, ...saved.profile });
        }
        if (saved.targets) {
          setTargets({ ...DEFAULT_TARGETS, ...saved.targets });
        }
        if (saved.settings) {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...saved.settings,
            units: { ...DEFAULT_SETTINGS.units, ...(saved.settings.units ?? {}) },
            notifications: {
              ...DEFAULT_SETTINGS.notifications,
              ...(saved.settings.notifications ?? {}),
            },
          });
        }
        setDays(createCalendarWindow(saved.days, 30));
        if (Array.isArray(saved.weightHistory)) {
          setWeightHistory(saved.weightHistory);
        }
        if (Array.isArray(saved.unlockedBadges)) {
          setUnlockedBadges(saved.unlockedBadges);
        }
      }
      setIsHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist offline changes after hydration
  useEffect(() => {
    if (!isHydrated) return;
    const payload: PersistedHealthData = {
      hasCompletedSetup,
      profile,
      targets,
      settings,
      days,
      weightHistory,
      unlockedBadges,
    };
    const timer = window.setTimeout(() => {
      void savePersistedHealth(payload);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    isHydrated,
    hasCompletedSetup,
    profile,
    targets,
    settings,
    days,
    weightHistory,
    unlockedBadges,
  ]);

  // Apply One UI Theme (amoled / dark / light) & Accent CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.accent = settings.accent;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'light'
          ? '#F2F4F8'
          : settings.theme === 'dark'
          ? '#0D0F14'
          : '#000000'
      );
    }
  }, [settings.theme, settings.accent]);

  const weekDays = useMemo(() => {
    return getRecentDateEntries(7)
      .map(({ dateKey }) => days[dateKey])
      .filter((d): d is DailyLog => Boolean(d));
  }, [days]);

  const monthDays = useMemo(() => {
    return getRecentDateEntries(30)
      .map(({ dateKey }) => days[dateKey])
      .filter((d): d is DailyLog => Boolean(d));
  }, [days]);

  const todayDateKey = getTodayDateKey();

  const currentDay = useMemo(() => {
    return days[selectedDateKey] ?? days[todayDateKey] ?? createEmptyDay(new Date());
  }, [days, selectedDateKey, todayDateKey]);

  // Evaluate badges and trigger celebratory confetti when new badge unlocks
  useEffect(() => {
    if (!isHydrated) return;
    const todayLog = days[todayDateKey];
    if (!todayLog) return;

    const earned: string[] = [];
    if (todayLog.stepsCount >= 5000) earned.push('steps_first_5k');
    if (todayLog.stepsCount >= targets.steps) earned.push('steps_goal');
    if (todayLog.waterMl >= targets.waterMl) earned.push('water_goal');
    if (todayLog.sleepMins >= targets.sleepHrs * 60) earned.push('sleep_goal');

    const totalWorkouts = Object.values(days).reduce((s, d) => s + d.workouts.length, 0);
    if (totalWorkouts >= 1) earned.push('workout_first');

    // Check 3-day active streak
    const recent = getRecentDateEntries(7).map(({ dateKey }) => days[dateKey]);
    let streak = 0;
    for (let i = recent.length - 1; i >= 0; i--) {
      const d = recent[i];
      if (d && (d.stepsCount >= 1000 || d.workouts.length > 0)) {
        streak += 1;
      } else if (i < recent.length - 1) {
        break;
      }
    }
    if (streak >= 3) earned.push('streak_3');

    const newlyUnlocked = earned.filter((b) => !unlockedBadges.includes(b));
    if (newlyUnlocked.length > 0) {
      setUnlockedBadges((prev) => Array.from(new Set([...prev, ...newlyUnlocked])));
      setConfettiBurstId((id) => id + 1);
    }
  }, [days, todayDateKey, targets, isHydrated, unlockedBadges]);

  const pushUndo = useCallback(
    (
      message: string,
      snapshotDays: Record<string, DailyLog>,
      snapshotWeight: WeightEntry[]
    ) => {
      undoSnapshotRef.current = {
        days: snapshotDays,
        weightHistory: snapshotWeight,
        selectedDateKey,
      };
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setUndoToast({ id: Date.now(), message });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToast(null);
        undoSnapshotRef.current = null;
      }, 4500);
    },
    [selectedDateKey]
  );

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast(null);
    undoSnapshotRef.current = null;
  }, []);

  const triggerUndo = useCallback(() => {
    const snap = undoSnapshotRef.current;
    if (!snap) return;
    setDays(snap.days);
    setWeightHistory(snap.weightHistory);
    setSelectedDateKey(snap.selectedDateKey);
    dismissUndo();
  }, [dismissUndo]);

  const refreshDeviceAndPermissions = useCallback(async () => {
    const [dev, perms] = await Promise.all([
      fetchDeviceSnapshot(),
      fetchPermissionMatrix(),
    ]);
    setDeviceSnapshot(dev);
    setPermissionMatrix(perms);
  }, []);

  // Initialize hardware sensors + Health Connect check + device info
  useEffect(() => {
    if (!isHydrated) return;

    const manager = new HardwareSensorManager({
      onStepsUpdate: (stepsValue, source, isAbsolute, hourlySteps) => {
        const key = getTodayDateKey();
        const hourKey = String(new Date().getHours());
        setStepSource(source);
        setDays((prev) => {
          const existing = prev[key] ?? createEmptyDay(new Date());
          const nextSteps = isAbsolute
            ? Math.max(existing.stepsCount, stepsValue)
            : existing.stepsCount + stepsValue;
          const nextHourly = hourlySteps
            ? { ...existing.hourlySteps, ...hourlySteps }
            : {
                ...existing.hourlySteps,
                [hourKey]: isAbsolute
                  ? Math.max(existing.hourlySteps[hourKey] ?? 0, stepsValue)
                  : (existing.hourlySteps[hourKey] ?? 0) + stepsValue,
              };

          return {
            ...prev,
            [key]: {
              ...existing,
              stepsCount: nextSteps,
              hourlySteps: nextHourly,
              stepSource: source,
            },
          };
        });
      },
      onMotionPulse: (moving) => {
        setMotionMoving(moving);
        if (moving) {
          const key = getTodayDateKey();
          setDays((prev) => {
            const existing = prev[key] ?? createEmptyDay(new Date());
            return {
              ...prev,
              [key]: {
                ...existing,
                sensorActiveSeconds: existing.sensorActiveSeconds + 1,
              },
            };
          });
        }
      },
      onSleepEstimate: (estimate) => {
        const key = getTodayDateKey();
        setDays((prev) => {
          const existing = prev[key];
          if (!existing || existing.sleepMins > 0) return prev;
          const bed = new Date(estimate.startMs).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          });
          const wake = new Date(estimate.endMs).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          });
          return {
            ...prev,
            [key]: {
              ...existing,
              sleepMins: estimate.durationMins,
              sleepSource: 'screen_usage',
              bedtimeLabel: bed,
              wakeLabel: wake,
            },
          };
        });
      },
      onStatusChange: (status, source) => {
        setSensorStatus(status);
        if (source !== 'none') setStepSource(source);
      },
      onBackgroundStateChange: (running) => {
        setSettings((prev) =>
          prev.backgroundStepService === running
            ? prev
            : { ...prev, backgroundStepService: running }
        );
      },
    });

    sensorManagerRef.current = manager;
    void manager.checkCapabilities().then(setSensorCapabilities);
    void manager.tryAutoStart();
    void refreshDeviceAndPermissions();

    return () => {
      void manager.stop();
      sensorManagerRef.current = null;
    };
  }, [isHydrated, refreshDeviceAndPermissions]);

  // Clear motion indicator after idle
  useEffect(() => {
    if (!motionMoving) return;
    const t = window.setTimeout(() => setMotionMoving(false), 2600);
    return () => window.clearTimeout(t);
  }, [motionMoving]);

  // Live workout 1-second timer (respects pause/resume)
  useEffect(() => {
    if (!liveWorkout?.active || liveWorkout.paused) return;
    const interval = window.setInterval(() => {
      setLiveWorkout((prev) => {
        if (!prev || !prev.active || prev.paused) return prev;
        const activeMs = prev.accumulatedMs + (Date.now() - prev.startedAtMs);
        const elapsedSeconds = Math.max(1, Math.floor(activeMs / 1000));
        const paceMinPerKm =
          prev.distanceKm >= 0.03 ? elapsedSeconds / 60 / prev.distanceKm : null;
        return {
          ...prev,
          elapsedSeconds,
          paceMinPerKm,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [liveWorkout?.active, liveWorkout?.paused]);

  const enableMotionSensors = useCallback(async () => {
    if (!sensorManagerRef.current) return 'unavailable' as SensorPermissionState;
    const result = await sensorManagerRef.current.requestAndStart();
    if (result === 'listening') {
      const running = await startNativeBackgroundStepService();
      if (running) {
        setSettings((prev) => ({ ...prev, backgroundStepService: true }));
      }
    }
    await refreshDeviceAndPermissions();
    return result;
  }, [refreshDeviceAndPermissions]);

  const toggleBackgroundStepService = useCallback(
    async (enabled: boolean) => {
      if (enabled) {
        const running = await startNativeBackgroundStepService();
        setSettings((prev) => ({ ...prev, backgroundStepService: running }));
      } else {
        await stopNativeBackgroundStepService();
        setSettings((prev) => ({ ...prev, backgroundStepService: false }));
      }
      await refreshDeviceAndPermissions();
    },
    [refreshDeviceAndPermissions]
  );

  const syncHealthConnect = useCallback(async () => {
    const summary = await readHealthConnectVitals();
    const key = getTodayDateKey();
    if (summary.connected) {
      setDays((prev) => {
        const existing = prev[key] ?? createEmptyDay(new Date());
        const nextSteps =
          typeof summary.stepsCount === 'number'
            ? Math.max(existing.stepsCount, summary.stepsCount)
            : existing.stepsCount;
        const nextSleep =
          typeof summary.sleepMins === 'number' && summary.sleepMins > existing.sleepMins
            ? summary.sleepMins
            : existing.sleepMins;
        return {
          ...prev,
          [key]: {
            ...existing,
            stepsCount: nextSteps,
            sleepMins: nextSleep,
            sleepSource:
              typeof summary.sleepMins === 'number' ? 'health_connect' : existing.sleepSource,
            heartRateBpm:
              typeof summary.heartRateBpm === 'number'
                ? summary.heartRateBpm
                : existing.heartRateBpm,
            hrvMs: typeof summary.hrvMs === 'number' ? summary.hrvMs : existing.hrvMs,
            spo2Pct: typeof summary.spo2Pct === 'number' ? summary.spo2Pct : existing.spo2Pct,
            wearableDeviceName: summary.sourcePackage || 'Health Connect Wearable',
            lastWearableSyncAt: new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            }),
          },
        };
      });
    }
    await refreshDeviceAndPermissions();
    return { connected: summary.connected, message: summary.message };
  }, [refreshDeviceAndPermissions]);

  const connectHealthConnect = useCallback(async () => {
    const res = await openHealthConnectPermissions();
    if (res.opened) {
      window.setTimeout(() => {
        void syncHealthConnect();
      }, 1200);
    }
    return res;
  }, [syncHealthConnect]);

  const openAppSettings = useCallback(async () => {
    await openAndroidAppSettings();
  }, []);

  const selectDate = useCallback(
    (dateKey: string) => {
      if (days[dateKey]) setSelectedDateKey(dateKey);
    },
    [days]
  );

  const logWater = useCallback(
    (deltaMl: number) => {
      const clampedDelta = Math.max(25, Math.min(2000, Math.round(deltaMl)));
      setDays((prev) => {
        const target = prev[selectedDateKey];
        if (!target) return prev;
        pushUndo(`+${clampedDelta} ml water logged`, prev, weightHistory);
        return {
          ...prev,
          [selectedDateKey]: {
            ...target,
            waterMl: Math.min(8000, target.waterMl + clampedDelta),
          },
        };
      });
    },
    [selectedDateKey, pushUndo, weightHistory]
  );

  const logFuel = useCallback(
    (kcal: number, proteinG: number) => {
      const safeKcal = Math.max(10, Math.min(3000, Math.round(kcal)));
      const safeProtein = Math.max(0, Math.min(200, Math.round(proteinG)));
      setDays((prev) => {
        const target = prev[selectedDateKey];
        if (!target) return prev;
        pushUndo(`+${safeKcal} kcal logged`, prev, weightHistory);
        return {
          ...prev,
          [selectedDateKey]: {
            ...target,
            calories: target.calories + safeKcal,
            proteinG: target.proteinG + safeProtein,
          },
        };
      });
    },
    [selectedDateKey, pushUndo, weightHistory]
  );

  const logSleep = useCallback(
    (sleepMins: number, bedtimeLabel?: string, wakeLabel?: string) => {
      const safeMins = Math.max(30, Math.min(960, Math.round(sleepMins)));
      setDays((prev) => {
        const target = prev[selectedDateKey];
        if (!target) return prev;
        pushUndo('Sleep duration updated', prev, weightHistory);
        return {
          ...prev,
          [selectedDateKey]: {
            ...target,
            sleepMins: safeMins,
            sleepSource: 'manual',
            bedtimeLabel: bedtimeLabel ?? target.bedtimeLabel,
            wakeLabel: wakeLabel ?? target.wakeLabel,
          },
        };
      });
    },
    [selectedDateKey, pushUndo, weightHistory]
  );

  const addWeightEntry = useCallback(
    (weightKg: number) => {
      const safeKg = Math.round(Math.max(25, Math.min(280, weightKg)) * 10) / 10;
      const entry: WeightEntry = {
        id: `w_${Date.now()}`,
        dateKey: getTodayDateKey(),
        weightKg: safeKg,
        timestampMs: Date.now(),
      };
      setProfile((prev) => ({ ...prev, weightKg: safeKg }));
      setWeightHistory((prev) => [...prev, entry].slice(-60));
    },
    []
  );

  const attachGpsWatcher = useCallback(async () => {
    if (gpsStopRef.current) {
      await gpsStopRef.current();
      gpsStopRef.current = null;
    }
    const stopGps = await watchLiveGps(
      (lat, lon) => {
        const currentLive = liveWorkoutRef.current;
        if (currentLive?.paused) {
          lastGpsCoordRef.current = { lat, lon };
          return;
        }
        let deltaKm = 0;
        if (lastGpsCoordRef.current) {
          const d = haversineDistanceKm(
            lastGpsCoordRef.current.lat,
            lastGpsCoordRef.current.lon,
            lat,
            lon
          );
          if (d > 0.004 && d < 0.25) {
            deltaKm = d;
          }
        }
        lastGpsCoordRef.current = { lat, lon };
        setLiveWorkout((prev) => {
          if (!prev || !prev.active || prev.paused) return prev;
          const nextDist = Math.round((prev.distanceKm + deltaKm) * 1000) / 1000;
          const paceMinPerKm =
            nextDist >= 0.03 ? prev.elapsedSeconds / 60 / nextDist : null;
          return {
            ...prev,
            distanceKm: nextDist,
            paceMinPerKm,
            gpsActive: true,
            gpsError: null,
          };
        });
      },
      (errMessage) => {
        setLiveWorkout((prev) =>
          prev ? { ...prev, gpsActive: false, gpsError: errMessage } : prev
        );
      }
    );
    gpsStopRef.current = stopGps;
  }, []);

  const startWorkout = useCallback(
    (type: WorkoutType) => {
      if (liveWorkoutRef.current?.active) return;
      lastGpsCoordRef.current = null;
      const now = Date.now();
      setLiveWorkout({
        active: true,
        paused: false,
        activityType: type,
        startedAtMs: now,
        accumulatedMs: 0,
        elapsedSeconds: 0,
        distanceKm: 0,
        stepsDelta: 0,
        paceMinPerKm: null,
        gpsActive: false,
        gpsError: null,
      });

      if (type === 'walk' || type === 'run' || type === 'cycle') {
        void attachGpsWatcher();
      }
    },
    [attachGpsWatcher]
  );

  const pauseWorkout = useCallback(() => {
    setLiveWorkout((prev) => {
      if (!prev || !prev.active || prev.paused) return prev;
      const accumulatedMs = prev.accumulatedMs + (Date.now() - prev.startedAtMs);
      return {
        ...prev,
        paused: true,
        accumulatedMs,
        elapsedSeconds: Math.floor(accumulatedMs / 1000),
      };
    });
  }, []);

  const resumeWorkout = useCallback(() => {
    lastGpsCoordRef.current = null;
    setLiveWorkout((prev) => {
      if (!prev || !prev.active || !prev.paused) return prev;
      return {
        ...prev,
        paused: false,
        startedAtMs: Date.now(),
      };
    });
  }, []);

  const stopWorkout = useCallback(() => {
    const active = liveWorkoutRef.current;
    if (!active) return;

    if (gpsStopRef.current) {
      void gpsStopRef.current();
      gpsStopRef.current = null;
    }
    lastGpsCoordRef.current = null;

    const totalMs = active.paused
      ? active.accumulatedMs
      : active.accumulatedMs + (Date.now() - active.startedAtMs);
    const totalSecs = Math.max(1, Math.floor(totalMs / 1000));
    const durationMin = Math.max(1, Math.round(totalSecs / 60));

    const metaMap: Record<
      WorkoutType,
      { title: string; icon: string; tone: WorkoutEntry['tone']; met: number }
    > = {
      walk: { title: 'GPS Walk', icon: 'directions_walk', tone: 'success', met: 3.5 },
      run: { title: 'GPS Run', icon: 'directions_run', tone: 'primary', met: 8.2 },
      cycle: { title: 'GPS Cycling', icon: 'directions_bike', tone: 'secondary', met: 6.8 },
      gym: { title: 'Gym Training', icon: 'fitness_center', tone: 'tertiary', met: 5.5 },
      yoga: { title: 'Yoga & Mobility', icon: 'self_improvement', tone: 'secondary', met: 2.8 },
    };

    const meta = metaMap[active.activityType];
    const distKm = Math.round(active.distanceKm * 100) / 100;
    const isGpsType =
      active.activityType === 'walk' ||
      active.activityType === 'run' ||
      active.activityType === 'cycle';
    const paceMinPerKm =
      isGpsType && distKm >= 0.05
        ? Math.round((totalSecs / 60 / distKm) * 100) / 100
        : undefined;
    const calories = Math.round(
      (meta.met * 3.5 * profile.weightKg) / 200 * durationMin
    );

    const key = getTodayDateKey();
    const newEntry: WorkoutEntry = {
      id: `wk_${Date.now()}`,
      dateKey: key,
      type: active.activityType,
      title: meta.title,
      timeLabel: new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }),
      durationMin,
      distanceKm: isGpsType ? distKm : undefined,
      paceMinPerKm,
      calories,
      icon: meta.icon,
      tone: meta.tone,
      source: isGpsType ? 'gps_sensor' : 'manual',
    };

    setDays((prev) => {
      const target = prev[key] ?? createEmptyDay(new Date());
      pushUndo(`${meta.title} saved`, prev, weightHistory);
      return {
        ...prev,
        [key]: {
          ...target,
          sensorDistanceKm: Math.round((target.sensorDistanceKm + distKm) * 100) / 100,
          workouts: [newEntry, ...target.workouts],
        },
      };
    });

    setLiveWorkout(null);
  }, [profile.weightKg, pushUndo, weightHistory]);

  const addManualWorkout = useCallback(
    (input: { type: 'gym' | 'yoga'; title: string; durationMin: number }) => {
      const safeTitle = input.title.trim() || (input.type === 'gym' ? 'Gym Workout' : 'Yoga Session');
      const safeMins = Math.max(5, Math.min(240, Math.round(input.durationMin)));
      const met = input.type === 'gym' ? 5.5 : 2.8;
      const calories = Math.round((met * 3.5 * profile.weightKg) / 200 * safeMins);

      const newEntry: WorkoutEntry = {
        id: `wk_${Date.now()}`,
        dateKey: selectedDateKey,
        type: input.type,
        title: safeTitle,
        timeLabel: new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        }),
        durationMin: safeMins,
        calories,
        icon: input.type === 'gym' ? 'fitness_center' : 'self_improvement',
        tone: input.type === 'gym' ? 'tertiary' : 'secondary',
        source: 'manual',
      };

      setDays((prev) => {
        const target = prev[selectedDateKey];
        if (!target) return prev;
        pushUndo(`${safeTitle} logged`, prev, weightHistory);
        return {
          ...prev,
          [selectedDateKey]: {
            ...target,
            workouts: [newEntry, ...target.workouts],
          },
        };
      });
    },
    [selectedDateKey, profile.weightKg, pushUndo, weightHistory]
  );

  const deleteWorkout = useCallback(
    (workoutId: string) => {
      setDays((prev) => {
        const target = prev[selectedDateKey];
        if (!target) return prev;
        const removed = target.workouts.find((w) => w.id === workoutId);
        if (!removed) return prev;
        pushUndo(`Removed ${removed.title}`, prev, weightHistory);
        return {
          ...prev,
          [selectedDateKey]: {
            ...target,
            workouts: target.workouts.filter((w) => w.id !== workoutId),
          },
        };
      });
    },
    [selectedDateKey, pushUndo, weightHistory]
  );

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    setProfile((prev) => {
      const merged = { ...prev, ...partial };
      if (typeof partial.name === 'string') {
        const { firstName, initials } = computeInitials(partial.name);
        merged.firstName = firstName;
        merged.initials = initials;
      }
      return merged;
    });
  }, []);

  const updateTargets = useCallback((next: Partial<DailyTargets>) => {
    setTargets((prev) => ({
      steps: Math.max(1000, Math.min(50000, Math.round(next.steps ?? prev.steps))),
      waterMl: Math.max(500, Math.min(6000, Math.round(next.waterMl ?? prev.waterMl))),
      sleepHrs: Math.max(4, Math.min(12, Math.round((next.sleepHrs ?? prev.sleepHrs) * 10) / 10)),
      calories: Math.max(1000, Math.min(6000, Math.round(next.calories ?? prev.calories))),
      proteinG: Math.max(30, Math.min(350, Math.round(next.proteinG ?? prev.proteinG))),
    }));
  }, []);

  const updateUnits = useCallback((next: Partial<UnitPreferences>) => {
    setSettings((prev) => ({
      ...prev,
      units: { ...prev.units, ...next },
    }));
  }, []);

  const updateTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateAccent = useCallback((accent: AccentTheme) => {
    setSettings((prev) => ({ ...prev, accent }));
  }, []);

  const updateNotifications = useCallback((next: Partial<NotificationSettings>) => {
    setSettings((prev) => {
      const merged: NotificationSettings = { ...prev.notifications, ...next };
      void syncLocalReminders(merged);
      return { ...prev, notifications: merged };
    });
  }, []);

  const completeSetup = useCallback(
    (nextProfile: Partial<UserProfile>, nextTargets: DailyTargets) => {
      const mergedName = (nextProfile.name ?? profile.name).trim() || DEFAULT_PROFILE.name;
      const { firstName, initials } = computeInitials(mergedName);
      const nextWeight = nextProfile.weightKg ?? profile.weightKg;
      setProfile((prev) => ({
        ...prev,
        ...nextProfile,
        name: mergedName,
        firstName,
        initials,
      }));
      setWeightHistory((prev) =>
        prev.length > 0
          ? prev
          : [
              {
                id: `w_${Date.now()}`,
                dateKey: getTodayDateKey(),
                weightKg: nextWeight,
                timestampMs: Date.now(),
              },
            ]
      );
      setTargets(nextTargets);
      setHasCompletedSetup(true);
    },
    [profile.name, profile.weightKg]
  );

  const exportBackupJson = useCallback(() => {
    const payload: PersistedHealthData = {
      hasCompletedSetup,
      profile,
      targets,
      settings,
      days,
      weightHistory,
      unlockedBadges,
    };
    return JSON.stringify(payload, null, 2);
  }, [
    hasCompletedSetup,
    profile,
    targets,
    settings,
    days,
    weightHistory,
    unlockedBadges,
  ]);

  const importBackupJson = useCallback(async (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedHealthData>;
      if (!parsed || typeof parsed !== 'object' || !parsed.days) {
        return { ok: false, error: 'Invalid Aether Health backup file.' };
      }
      if (parsed.profile) setProfile({ ...DEFAULT_PROFILE, ...parsed.profile });
      if (parsed.targets) setTargets({ ...DEFAULT_TARGETS, ...parsed.targets });
      if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      setDays(createCalendarWindow(parsed.days, 30));
      if (Array.isArray(parsed.weightHistory)) setWeightHistory(parsed.weightHistory);
      if (Array.isArray(parsed.unlockedBadges)) setUnlockedBadges(parsed.unlockedBadges);
      setHasCompletedSetup(true);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to parse JSON backup file.' };
    }
  }, []);

  const resetAllData = useCallback(async () => {
    await clearAllPersistedHealth();
    const today = getTodayDateKey();
    setDays(createCalendarWindow(undefined, 30));
    setWeightHistory([]);
    setUnlockedBadges([]);
    setProfile(DEFAULT_PROFILE);
    setTargets(DEFAULT_TARGETS);
    setSettings(DEFAULT_SETTINGS);
    setSelectedDateKey(today);
    setHasCompletedSetup(false);
    setActiveTab('home');
    setActiveSheet(null);
  }, []);

  // Derived metrics computed strictly from real hardware steps + user profile + real workouts
  const stepsDistanceKm = useMemo(
    () =>
      Math.max(
        currentDay.sensorDistanceKm,
        calculateStepDistanceKm(currentDay.stepsCount, profile.heightCm, profile.gender)
      ),
    [currentDay.sensorDistanceKm, currentDay.stepsCount, profile.heightCm, profile.gender]
  );

  const stepsCaloriesKcal = useMemo(
    () =>
      calculateStepCaloriesKcal(
        currentDay.stepsCount,
        profile.weightKg,
        profile.heightCm,
        profile.age,
        profile.gender
      ) +
      currentDay.workouts.reduce((sum, w) => sum + (w.calories ?? 0), 0),
    [
      currentDay.stepsCount,
      currentDay.workouts,
      profile.weightKg,
      profile.heightCm,
      profile.age,
      profile.gender,
    ]
  );

  const activeMinutesToday = useMemo(
    () =>
      Math.floor(currentDay.sensorActiveSeconds / 60) +
      Math.round(currentDay.stepsCount / 115) +
      currentDay.workouts.reduce((sum, w) => sum + w.durationMin, 0),
    [currentDay.sensorActiveSeconds, currentDay.stepsCount, currentDay.workouts]
  );

  const readinessScore = useMemo(
    () => computeDayReadiness(currentDay, targets),
    [currentDay, targets]
  );

  const bestStepsDay = useMemo(() => {
    let best: DailyLog | null = null;
    for (const day of monthDays) {
      if (day.stepsCount > 0 && (!best || day.stepsCount > best.stepsCount)) {
        best = day;
      }
    }
    return best;
  }, [monthDays]);

  const streakDays = useMemo(() => {
    let streak = 0;
    for (let i = weekDays.length - 1; i >= 0; i--) {
      const d = weekDays[i];
      if (d.stepsCount >= 1000 || d.workouts.length > 0 || d.waterMl >= 500) {
        streak += 1;
      } else if (i < weekDays.length - 1) {
        break;
      }
    }
    return streak;
  }, [weekDays]);

  const value = useMemo<HealthContextValue>(
    () => ({
      isHydrated,
      hasCompletedSetup,
      activeTab,
      setActiveTab,
      activeSheet,
      setActiveSheet,
      selectedDateKey,
      todayDateKey,
      selectDate,
      weekDays,
      monthDays,
      currentDay,
      profile,
      targets,
      settings,
      weightHistory,
      unlockedBadges,
      confettiBurstId,
      sensorCapabilities,
      sensorStatus,
      stepSource,
      motionMoving,
      deviceSnapshot,
      permissionMatrix,
      liveWorkout,
      undoToast,
      stepsDistanceKm,
      stepsCaloriesKcal,
      activeMinutesToday,
      readinessScore,
      bestStepsDay,
      streakDays,
      enableMotionSensors,
      connectHealthConnect,
      syncHealthConnect,
      refreshDeviceAndPermissions,
      openAppSettings,
      toggleBackgroundStepService,
      logWater,
      logFuel,
      logSleep,
      addWeightEntry,
      startWorkout,
      pauseWorkout,
      resumeWorkout,
      stopWorkout,
      addManualWorkout,
      deleteWorkout,
      completeSetup,
      updateProfile,
      updateTargets,
      updateUnits,
      updateTheme,
      updateAccent,
      updateNotifications,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      triggerUndo,
      dismissUndo,
    }),
    [
      isHydrated,
      hasCompletedSetup,
      activeTab,
      activeSheet,
      selectedDateKey,
      todayDateKey,
      selectDate,
      weekDays,
      monthDays,
      currentDay,
      profile,
      targets,
      settings,
      weightHistory,
      unlockedBadges,
      confettiBurstId,
      sensorCapabilities,
      sensorStatus,
      stepSource,
      motionMoving,
      deviceSnapshot,
      permissionMatrix,
      liveWorkout,
      undoToast,
      stepsDistanceKm,
      stepsCaloriesKcal,
      activeMinutesToday,
      readinessScore,
      bestStepsDay,
      streakDays,
      enableMotionSensors,
      connectHealthConnect,
      syncHealthConnect,
      refreshDeviceAndPermissions,
      openAppSettings,
      toggleBackgroundStepService,
      logWater,
      logFuel,
      logSleep,
      addWeightEntry,
      startWorkout,
      pauseWorkout,
      resumeWorkout,
      stopWorkout,
      addManualWorkout,
      deleteWorkout,
      completeSetup,
      updateProfile,
      updateTargets,
      updateUnits,
      updateTheme,
      updateAccent,
      updateNotifications,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      triggerUndo,
      dismissUndo,
    ]
  );

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth() {
  const ctx = useContext(HealthContext);
  if (!ctx) throw new Error('useHealth must be used inside HealthProvider');
  return ctx;
}
