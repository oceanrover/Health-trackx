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
  getSensorCapabilities,
  HardwareSensorManager,
  haversineDistanceKm,
  type SensorCapabilities,
} from '../services/sensorBridge';
import type {
  AccentTone,
  DailyLog,
  DailyTargets,
  LiveWorkoutSession,
  PersistedHealthData,
  SensorPermissionState,
  StepSource,
  UndoToastItem,
  UserProfile,
  WorkoutEntry,
} from '../types/health';

const STORAGE_KEY = 'aether_health_sensors_v3';

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

function buildDayMeta(date: Date): Pick<
  DailyLog,
  'dateKey' | 'dayLetter' | 'dayShort' | 'dayNumber' | 'fullDateLabel'
> {
  const dateKey = formatLocalDateKey(date);
  const dayShort = date.toLocaleDateString('en-US', { weekday: 'short' });
  const dayLetter = dayShort.charAt(0).toUpperCase();
  const dayNumber = date.getDate();
  const fullDateLabel = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  return {
    dateKey,
    dayLetter,
    dayShort,
    dayNumber,
    fullDateLabel,
  };
}

function createEmptyDay(date: Date): DailyLog {
  return {
    ...buildDayMeta(date),
    waterMl: 0,
    stepsCount: 0,
    sleepMins: 0,
    calories: 0,
    proteinG: 0,
    hrvMs: null,
    restingHr: null,
    lastHrMeasuredAt: null,
    sensorActiveSeconds: 0,
    sensorDistanceKm: 0,
    stepSource: 'none',
    workouts: [],
  };
}

function getRecentDateKeys(daysBack = 7): { dateKey: string; date: Date }[] {
  const result: { dateKey: string; date: Date }[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  for (let offset = daysBack - 1; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    result.push({ dateKey: formatLocalDateKey(d), date: d });
  }
  return result;
}

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  firstName: 'User',
  initials: 'AH',
  device: 'Phone Sensors',
};

const DEFAULT_TARGETS: DailyTargets = {
  steps: 10000,
  waterMl: 2500,
  sleepHrs: 8.0,
  calories: 2200,
  proteinG: 160,
};

function deriveProfile(name: string, device: string): UserProfile {
  const cleaned = name.trim();
  if (!cleaned) {
    return {
      name: '',
      firstName: 'User',
      initials: 'AH',
      device: device.trim() || 'Phone Sensors',
    };
  }
  const parts = cleaned.split(/\s+/);
  const firstName = parts[0] || 'User';
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : cleaned.slice(0, 2).toUpperCase();
  return {
    name: cleaned,
    firstName,
    initials,
    device: device.trim() || 'Phone Sensors',
  };
}

function createInitialDays(): Record<string, DailyLog> {
  const days: Record<string, DailyLog> = {};
  for (const { dateKey, date } of getRecentDateKeys(7)) {
    days[dateKey] = createEmptyDay(date);
  }
  return days;
}

function loadPersistedData(): PersistedHealthData {
  const baseDays = createInitialDays();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        hasCompletedSetup: false,
        profile: DEFAULT_PROFILE,
        targets: DEFAULT_TARGETS,
        days: baseDays,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedHealthData>;
    const mergedDays: Record<string, DailyLog> = { ...baseDays };
    if (parsed.days && typeof parsed.days === 'object') {
      for (const key of Object.keys(baseDays)) {
        const storedDay = parsed.days[key];
        if (storedDay) {
          mergedDays[key] = {
            ...baseDays[key],
            ...storedDay,
            hrvMs: typeof storedDay.hrvMs === 'number' ? storedDay.hrvMs : null,
            restingHr: typeof storedDay.restingHr === 'number' ? storedDay.restingHr : null,
            lastHrMeasuredAt:
              typeof storedDay.lastHrMeasuredAt === 'string'
                ? storedDay.lastHrMeasuredAt
                : null,
            sensorActiveSeconds: Number(storedDay.sensorActiveSeconds) || 0,
            sensorDistanceKm: Number(storedDay.sensorDistanceKm) || 0,
            stepSource: storedDay.stepSource ?? 'none',
            workouts: Array.isArray(storedDay.workouts) ? storedDay.workouts : [],
          };
        }
      }
    }
    return {
      hasCompletedSetup: Boolean(parsed.hasCompletedSetup),
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
      targets: { ...DEFAULT_TARGETS, ...(parsed.targets ?? {}) },
      days: mergedDays,
    };
  } catch {
    return {
      hasCompletedSetup: false,
      profile: DEFAULT_PROFILE,
      targets: DEFAULT_TARGETS,
      days: baseDays,
    };
  }
}

export function hasDayAnyData(day: DailyLog): boolean {
  return (
    day.stepsCount > 0 ||
    day.waterMl > 0 ||
    day.sleepMins > 0 ||
    day.calories > 0 ||
    day.restingHr !== null ||
    day.sensorActiveSeconds > 0 ||
    day.workouts.length > 0
  );
}

export function computeDayReadiness(day: DailyLog, targets: DailyTargets): number | null {
  if (!hasDayAnyData(day)) {
    return null;
  }

  const stepRatio = Math.min(1, day.stepsCount / Math.max(1, targets.steps));
  const waterRatio = Math.min(1, day.waterMl / Math.max(1, targets.waterMl));
  const sleepRatio = Math.min(1, day.sleepMins / Math.max(1, targets.sleepHrs * 60));
  const activeMins =
    Math.floor(day.sensorActiveSeconds / 60) +
    day.workouts.reduce((sum, w) => sum + w.durationMin, 0);
  const activityRatio = Math.min(1, activeMins / 45);
  const hrBonus = day.hrvMs !== null ? Math.min(10, Math.round(day.hrvMs / 8)) : 0;

  const score = Math.round(
    stepRatio * 30 + waterRatio * 25 + sleepRatio * 25 + activityRatio * 10 + hrBonus
  );
  return Math.max(5, Math.min(100, score));
}

export interface NewWorkoutInput {
  title: string;
  durationMin: number;
  distanceKm?: number;
  calories?: number;
  icon: string;
  tone: AccentTone;
}

interface HealthContextValue {
  hasCompletedSetup: boolean;
  profile: UserProfile;
  todayDateKey: string;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  currentDay: DailyLog;
  allDays: DailyLog[];
  weekWorkouts: WorkoutEntry[];
  targets: DailyTargets;
  readinessScore: number | null;
  readinessStatus: 'Optimal' | 'Balanced' | 'Recovery' | 'Awaiting data';
  weeklyDeltaPct: number | null;
  activeMinutes: number;
  hydrationPct: number;
  sleepConsistencyPct: number;
  caloriesPct: number;
  proteinPct: number;
  hydrationStreakDays: number;
  sleepStreakDays: number;
  activeStreakDays: number;
  sensorCapabilities: SensorCapabilities;
  sensorStatus: SensorPermissionState;
  stepSource: StepSource;
  isMotionDetected: boolean;
  liveSession: LiveWorkoutSession;
  enableMotionSensors: () => Promise<SensorPermissionState>;
  startSensorWorkout: (activityType: 'walk' | 'run' | 'cycle') => void;
  stopSensorWorkout: () => void;
  recordCameraHeartRate: (bpm: number, hrvMs: number | null) => void;
  undoToast: UndoToastItem | null;
  triggerUndo: () => void;
  dismissUndo: () => void;
  logWater: (amountMl?: number) => void;
  logSleep: (minutes?: number) => void;
  logFuel: (kcal: number, protein: number) => void;
  addWorkout: (input: NewWorkoutInput) => void;
  removeWorkout: (id: string, dateKey?: string) => void;
  saveTargets: (targets: DailyTargets) => void;
  completeSetup: (name: string, device: string, targets: DailyTargets) => void;
  reopenSetup: () => void;
  resetTodayLogs: () => void;
}

const HealthContext = createContext<HealthContextValue | null>(null);

const IDLE_LIVE_SESSION: LiveWorkoutSession = {
  active: false,
  activityType: 'walk',
  startedAtMs: 0,
  elapsedSeconds: 0,
  distanceKm: 0,
  stepsDelta: 0,
  gpsActive: false,
  gpsError: null,
};

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const todayDateKey = useMemo(() => getTodayDateKey(), []);
  const [data, setData] = useState<PersistedHealthData>(() => loadPersistedData());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayDateKey());
  const [undoToast, setUndoToast] = useState<UndoToastItem | null>(null);

  const [sensorCapabilities, setSensorCapabilities] = useState<SensorCapabilities>(() =>
    getSensorCapabilities()
  );
  const [sensorStatus, setSensorStatus] = useState<SensorPermissionState>('idle');
  const [stepSource, setStepSource] = useState<StepSource>('none');
  const [isMotionDetected, setIsMotionDetected] = useState(false);
  const [liveSession, setLiveSession] = useState<LiveWorkoutSession>(IDLE_LIVE_SESSION);

  const lastSnapshotRef = useRef<PersistedHealthData | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const motionPulseTimerRef = useRef<number | null>(null);
  const sensorManagerRef = useRef<HardwareSensorManager | null>(null);
  const liveTimerRef = useRef<number | null>(null);
  const geoWatchIdRef = useRef<number | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const liveStartStepsRef = useRef<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }, [data]);

  // Connect real hardware step & motion sensors
  useEffect(() => {
    const manager = new HardwareSensorManager({
      onStepsUpdate: (stepsValue, source, isAbsolute) => {
        const key = getTodayDateKey();
        setStepSource(source);
        setData((prev) => {
          const day = prev.days[key];
          if (!day) return prev;
          const nextSteps = isAbsolute
            ? Math.max(day.stepsCount, stepsValue)
            : day.stepsCount + stepsValue;
          if (nextSteps === day.stepsCount && day.stepSource === source) {
            return prev;
          }
          return {
            ...prev,
            days: {
              ...prev.days,
              [key]: {
                ...day,
                stepsCount: nextSteps,
                stepSource: source,
              },
            },
          };
        });
      },
      onMotionPulse: (activeMoving) => {
        if (!activeMoving) return;
        setIsMotionDetected(true);
        const key = getTodayDateKey();
        setData((prev) => {
          const day = prev.days[key];
          if (!day) return prev;
          return {
            ...prev,
            days: {
              ...prev.days,
              [key]: {
                ...day,
                sensorActiveSeconds: day.sensorActiveSeconds + 1,
              },
            },
          };
        });
        if (motionPulseTimerRef.current) {
          window.clearTimeout(motionPulseTimerRef.current);
        }
        motionPulseTimerRef.current = window.setTimeout(() => {
          setIsMotionDetected(false);
        }, 2500);
      },
      onHeartRate: (bpm) => {
        const key = getTodayDateKey();
        const nowLabel = new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        });
        setData((prev) => {
          const day = prev.days[key];
          if (!day) return prev;
          return {
            ...prev,
            days: {
              ...prev.days,
              [key]: {
                ...day,
                restingHr: bpm,
                lastHrMeasuredAt: nowLabel,
              },
            },
          };
        });
      },
      onStatusChange: (status, source) => {
        setSensorStatus(status);
        setStepSource(source);
      },
    });

    sensorManagerRef.current = manager;
    manager.checkNativeCapabilities().then(setSensorCapabilities);
    manager.tryAutoStart();

    return () => {
      if (motionPulseTimerRef.current) {
        window.clearTimeout(motionPulseTimerRef.current);
      }
      manager.stop();
    };
  }, []);

  const enableMotionSensors = useCallback(async () => {
    if (!sensorManagerRef.current) return 'unavailable' as SensorPermissionState;
    return sensorManagerRef.current.requestAndStart();
  }, []);

  // Keep live session step delta synced when hardware steps update
  const todayStepsRef = useRef(0);
  todayStepsRef.current = data.days[todayDateKey]?.stepsCount ?? 0;

  useEffect(() => {
    if (!liveSession.active) return;
    const delta = Math.max(0, todayStepsRef.current - liveStartStepsRef.current);
    setLiveSession((prev) => (prev.active ? { ...prev, stepsDelta: delta } : prev));
  }, [data.days, liveSession.active, todayDateKey]);

  const stopLiveTrackers = useCallback(() => {
    if (liveTimerRef.current) {
      window.clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    if (geoWatchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
      geoWatchIdRef.current = null;
    }
    lastCoordsRef.current = null;
  }, []);

  useEffect(() => {
    return () => stopLiveTrackers();
  }, [stopLiveTrackers]);

  const startSensorWorkout = useCallback(
    (activityType: 'walk' | 'run' | 'cycle') => {
      stopLiveTrackers();
      enableMotionSensors();
      const startedAt = Date.now();
      liveStartStepsRef.current = todayStepsRef.current;
      lastCoordsRef.current = null;

      setLiveSession({
        active: true,
        activityType,
        startedAtMs: startedAt,
        elapsedSeconds: 0,
        distanceKm: 0,
        stepsDelta: 0,
        gpsActive: false,
        gpsError: null,
      });

      liveTimerRef.current = window.setInterval(() => {
        setLiveSession((prev) => {
          if (!prev.active) return prev;
          return {
            ...prev,
            elapsedSeconds: Math.max(0, Math.floor((Date.now() - prev.startedAtMs) / 1000)),
          };
        });
      }, 1000);

      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        geoWatchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            if (accuracy > 55) {
              setLiveSession((prev) =>
                prev.active ? { ...prev, gpsActive: true, gpsError: null } : prev
              );
              return;
            }
            const prevCoord = lastCoordsRef.current;
            if (prevCoord) {
              const deltaKm = haversineDistanceKm(
                prevCoord.lat,
                prevCoord.lon,
                latitude,
                longitude
              );
              // Ignore GPS jitter < 4m or teleport jumps > 0.25km/tick
              if (deltaKm >= 0.004 && deltaKm < 0.25) {
                setLiveSession((prev) =>
                  prev.active
                    ? {
                        ...prev,
                        gpsActive: true,
                        gpsError: null,
                        distanceKm: Math.round((prev.distanceKm + deltaKm) * 100) / 100,
                      }
                    : prev
                );
              }
            }
            lastCoordsRef.current = { lat: latitude, lon: longitude };
            setLiveSession((prev) =>
              prev.active ? { ...prev, gpsActive: true, gpsError: null } : prev
            );
          },
          (err) => {
            setLiveSession((prev) =>
              prev.active
                ? { ...prev, gpsActive: false, gpsError: err.message || 'GPS unavailable' }
                : prev
            );
          },
          { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
        );
      } else {
        setLiveSession((prev) =>
          prev.active ? { ...prev, gpsActive: false, gpsError: 'GPS unavailable' } : prev
        );
      }
    },
    [enableMotionSensors, stopLiveTrackers]
  );

  const showUndoToast = useCallback((message: string, snapshot: PersistedHealthData) => {
    lastSnapshotRef.current = snapshot;
    const id = Date.now();
    setUndoToast({ id, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setUndoToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  }, []);

  const stopSensorWorkout = useCallback(() => {
    stopLiveTrackers();
    setLiveSession((prev) => {
      if (!prev.active) return IDLE_LIVE_SESSION;
      const elapsedMin = Math.max(1, Math.round(prev.elapsedSeconds / 60));
      const key = getTodayDateKey();
      const meta =
        prev.activityType === 'run'
          ? { title: 'Sensor Run Session', icon: 'directions_run', tone: 'primary' as AccentTone }
          : prev.activityType === 'cycle'
          ? { title: 'Sensor Cycling Session', icon: 'directions_bike', tone: 'primary' as AccentTone }
          : { title: 'Sensor Walk Session', icon: 'directions_walk', tone: 'success' as AccentTone };

      const entry: WorkoutEntry = {
        id: `w-sensor-${Date.now()}`,
        dateKey: key,
        title: meta.title,
        timeLabel: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        durationMin: elapsedMin,
        distanceKm: prev.distanceKm > 0 ? prev.distanceKm : undefined,
        stepsCount: prev.stepsDelta > 0 ? prev.stepsDelta : undefined,
        icon: meta.icon,
        tone: meta.tone,
        source: 'sensor',
      };

      setData((current) => {
        const day = current.days[key];
        if (!day) return current;
        return {
          ...current,
          days: {
            ...current.days,
            [key]: {
              ...day,
              sensorDistanceKm: Math.round((day.sensorDistanceKm + prev.distanceKm) * 100) / 100,
              workouts: [entry, ...day.workouts],
            },
          },
        };
      });

      return IDLE_LIVE_SESSION;
    });
  }, [stopLiveTrackers]);

  const recordCameraHeartRate = useCallback(
    (bpm: number, hrvMs: number | null) => {
      const key = getTodayDateKey();
      const measuredAt = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      setData((prev) => {
        const day = prev.days[key];
        if (!day) return prev;
        return {
          ...prev,
          days: {
            ...prev.days,
            [key]: {
              ...day,
              restingHr: bpm,
              hrvMs: hrvMs ?? day.hrvMs,
              lastHrMeasuredAt: measuredAt,
            },
          },
        };
      });
    },
    []
  );

  const triggerUndo = useCallback(() => {
    if (lastSnapshotRef.current) {
      setData(lastSnapshotRef.current);
      lastSnapshotRef.current = null;
    }
    setUndoToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const dismissUndo = useCallback(() => {
    setUndoToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const recentDateOrder = useMemo(() => getRecentDateKeys(7).map((d) => d.dateKey), []);
  const currentDay = data.days[selectedDateKey] ?? data.days[todayDateKey];
  const allDays = useMemo(
    () => recentDateOrder.map((k) => data.days[k]).filter(Boolean),
    [data.days, recentDateOrder]
  );

  const weekWorkouts = useMemo(() => {
    return [...recentDateOrder]
      .reverse()
      .flatMap((key) => data.days[key]?.workouts ?? []);
  }, [data.days, recentDateOrder]);

  const readinessScore = useMemo(
    () => computeDayReadiness(currentDay, data.targets),
    [currentDay, data.targets]
  );

  const readinessStatus: 'Optimal' | 'Balanced' | 'Recovery' | 'Awaiting data' =
    readinessScore === null
      ? 'Awaiting data'
      : readinessScore >= 80
      ? 'Optimal'
      : readinessScore >= 55
      ? 'Balanced'
      : 'Recovery';

  const weeklyDeltaPct = useMemo(() => {
    const scored = allDays
      .map((d) => computeDayReadiness(d, data.targets))
      .filter((s): s is number => s !== null);
    if (scored.length < 2) return null;
    const prev = scored[scored.length - 2];
    const curr = scored[scored.length - 1];
    if (prev <= 0) return null;
    return Math.round(((curr - prev) / prev) * 100);
  }, [allDays, data.targets]);

  const activeMinutes = useMemo(() => {
    const sensorMins = Math.floor(currentDay.sensorActiveSeconds / 60);
    const workoutMins = currentDay.workouts.reduce((sum, w) => sum + w.durationMin, 0);
    return Math.max(sensorMins, workoutMins);
  }, [currentDay]);

  const hydrationPct = useMemo(
    () => Math.min(100, Math.round((currentDay.waterMl / Math.max(1, data.targets.waterMl)) * 100)),
    [currentDay.waterMl, data.targets.waterMl]
  );

  const sleepConsistencyPct = useMemo(() => {
    if (currentDay.sleepMins <= 0) return 0;
    const targetMins = data.targets.sleepHrs * 60;
    return Math.min(100, Math.round((currentDay.sleepMins / Math.max(1, targetMins)) * 100));
  }, [currentDay.sleepMins, data.targets.sleepHrs]);

  const caloriesPct = useMemo(
    () => Math.min(100, Math.round((currentDay.calories / Math.max(1, data.targets.calories)) * 100)),
    [currentDay.calories, data.targets.calories]
  );

  const proteinPct = useMemo(
    () => Math.min(100, Math.round((currentDay.proteinG / Math.max(1, data.targets.proteinG)) * 100)),
    [currentDay.proteinG, data.targets.proteinG]
  );

  const countStreak = useCallback(
    (predicate: (d: DailyLog) => boolean) => {
      let streak = 0;
      const reversed = [...allDays].reverse();
      for (let i = 0; i < reversed.length; i++) {
        const day = reversed[i];
        if (predicate(day)) {
          streak += 1;
        } else if (i === 0) {
          // Today not met yet; continue checking previous days for ongoing streak
          continue;
        } else {
          break;
        }
      }
      return streak;
    },
    [allDays]
  );

  const hydrationStreakDays = useMemo(
    () => countStreak((d) => d.waterMl >= data.targets.waterMl),
    [countStreak, data.targets.waterMl]
  );

  const sleepStreakDays = useMemo(
    () => countStreak((d) => d.sleepMins >= data.targets.sleepHrs * 60 * 0.85),
    [countStreak, data.targets.sleepHrs]
  );

  const activeStreakDays = useMemo(
    () =>
      countStreak(
        (d) =>
          d.stepsCount >= Math.round(data.targets.steps * 0.5) ||
          d.workouts.length > 0 ||
          d.sensorActiveSeconds >= 600
      ),
    [countStreak, data.targets.steps]
  );

  const updateCurrentDay = useCallback(
    (updater: (day: DailyLog) => DailyLog, toastMessage?: string) => {
      setData((prev) => {
        const day = prev.days[selectedDateKey] ?? prev.days[todayDateKey];
        const nextData: PersistedHealthData = {
          ...prev,
          days: {
            ...prev.days,
            [day.dateKey]: updater(day),
          },
        };
        if (toastMessage) {
          showUndoToast(toastMessage, prev);
        }
        return nextData;
      });
    },
    [selectedDateKey, showUndoToast, todayDateKey]
  );

  const logWater = useCallback(
    (amountMl = 250) => {
      updateCurrentDay(
        (day) => ({ ...day, waterMl: day.waterMl + amountMl }),
        `Added +${amountMl} ml water`
      );
    },
    [updateCurrentDay]
  );

  const logSleep = useCallback(
    (minutes = 30) => {
      updateCurrentDay(
        (day) => ({ ...day, sleepMins: day.sleepMins + minutes }),
        `Logged +${minutes}m sleep`
      );
    },
    [updateCurrentDay]
  );

  const logFuel = useCallback(
    (kcal: number, protein: number) => {
      updateCurrentDay(
        (day) => ({
          ...day,
          calories: Math.max(0, day.calories + kcal),
          proteinG: Math.max(0, day.proteinG + protein),
        }),
        `Logged +${kcal} kcal · ${protein}g protein`
      );
    },
    [updateCurrentDay]
  );

  const addWorkout = useCallback(
    (input: NewWorkoutInput) => {
      const title = input.title.trim() || 'Workout Session';
      updateCurrentDay(
        (day) => {
          const entry: WorkoutEntry = {
            id: `w-${Date.now()}`,
            dateKey: day.dateKey,
            title,
            timeLabel: day.dateKey === todayDateKey ? 'Just now' : day.dayShort,
            durationMin: input.durationMin,
            distanceKm: input.distanceKm,
            calories: input.calories,
            icon: input.icon,
            tone: input.tone,
            source: 'manual',
          };
          return {
            ...day,
            workouts: [entry, ...day.workouts],
          };
        },
        `Logged ${title} (${input.durationMin} min)`
      );
    },
    [todayDateKey, updateCurrentDay]
  );

  const removeWorkout = useCallback(
    (id: string, targetDateKey?: string) => {
      setData((prev) => {
        const key = targetDateKey ?? selectedDateKey;
        const day = prev.days[key];
        if (!day) return prev;
        const removed = day.workouts.find((w) => w.id === id);
        if (!removed) return prev;
        const nextData: PersistedHealthData = {
          ...prev,
          days: {
            ...prev.days,
            [key]: {
              ...day,
              workouts: day.workouts.filter((w) => w.id !== id),
            },
          },
        };
        showUndoToast(`Removed ${removed.title}`, prev);
        return nextData;
      });
    },
    [selectedDateKey, showUndoToast]
  );

  const saveTargets = useCallback((targets: DailyTargets) => {
    setData((prev) => ({
      ...prev,
      targets,
    }));
  }, []);

  const completeSetup = useCallback((name: string, device: string, targets: DailyTargets) => {
    setData((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      profile: deriveProfile(name, device),
      targets,
    }));
  }, []);

  const reopenSetup = useCallback(() => {
    setData((prev) => ({
      ...prev,
      hasCompletedSetup: false,
    }));
  }, []);

  const resetTodayLogs = useCallback(() => {
    setData((prev) => {
      const day = prev.days[todayDateKey];
      if (!day) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [todayDateKey]: {
            ...day,
            waterMl: 0,
            sleepMins: 0,
            calories: 0,
            proteinG: 0,
            workouts: [],
          },
        },
      };
    });
    setSelectedDateKey(todayDateKey);
    setUndoToast(null);
  }, [todayDateKey]);

  return (
    <HealthContext.Provider
      value={{
        hasCompletedSetup: data.hasCompletedSetup,
        profile: data.profile,
        todayDateKey,
        selectedDateKey,
        setSelectedDateKey,
        currentDay,
        allDays,
        weekWorkouts,
        targets: data.targets,
        readinessScore,
        readinessStatus,
        weeklyDeltaPct,
        activeMinutes,
        hydrationPct,
        sleepConsistencyPct,
        caloriesPct,
        proteinPct,
        hydrationStreakDays,
        sleepStreakDays,
        activeStreakDays,
        sensorCapabilities,
        sensorStatus,
        stepSource,
        isMotionDetected,
        liveSession,
        enableMotionSensors,
        startSensorWorkout,
        stopSensorWorkout,
        recordCameraHeartRate,
        undoToast,
        triggerUndo,
        dismissUndo,
        logWater,
        logSleep,
        logFuel,
        addWorkout,
        removeWorkout,
        saveTargets,
        completeSetup,
        reopenSetup,
        resetTodayLogs,
      }}
    >
      {children}
    </HealthContext.Provider>
  );
}

export function useHealth() {
  const ctx = useContext(HealthContext);
  if (!ctx) {
    throw new Error('useHealth must be used within a HealthProvider');
  }
  return ctx;
}

export function formatSleepMinutes(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}
