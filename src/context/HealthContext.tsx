import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccentTone,
  DailyLog,
  DailyTargets,
  PersistedHealthData,
  UndoToastItem,
  UserProfile,
  WorkoutEntry,
} from '../types/health';

const STORAGE_KEY = 'aether_health_daily_v2';
export const TODAY_DATE_KEY = '2026-12-09';

export const DATE_KEYS_ORDER = [
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
] as const;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Maya Lin',
  firstName: 'Maya',
  initials: 'ML',
  device: 'Pixel Watch 3',
};

const DEFAULT_TARGETS: DailyTargets = {
  steps: 10000,
  waterMl: 2500,
  sleepHrs: 8.0,
  calories: 2200,
  proteinG: 160,
};

function deriveProfile(name: string, device: string): UserProfile {
  const cleaned = name.trim() || 'Maya Lin';
  const parts = cleaned.split(/\s+/);
  const firstName = parts[0] || 'Maya';
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : cleaned.slice(0, 2).toUpperCase();
  return {
    name: cleaned,
    firstName,
    initials,
    device: device.trim() || 'Pixel Watch 3',
  };
}

function createInitialDays(): Record<string, DailyLog> {
  return {
    '2026-12-03': {
      dateKey: '2026-12-03',
      dayLetter: 'T',
      dayShort: 'Thu',
      dayNumber: 3,
      fullDateLabel: 'Thursday, Dec 3',
      waterMl: 2250,
      stepsCount: 7850,
      sleepMins: 420,
      calories: 2050,
      proteinG: 138,
      hrvMs: 58,
      restingHr: 57,
      baseActiveMins: 0,
      baseReadiness: 72,
      strainLabel: 'Moderate',
      workouts: [],
    },
    '2026-12-04': {
      dateKey: '2026-12-04',
      dayLetter: 'F',
      dayShort: 'Fri',
      dayNumber: 4,
      fullDateLabel: 'Friday, Dec 4',
      waterMl: 2500,
      stepsCount: 9240,
      sleepMins: 440,
      calories: 2120,
      proteinG: 148,
      hrvMs: 60,
      restingHr: 56,
      baseActiveMins: 0,
      baseReadiness: 76,
      strainLabel: 'Moderate',
      workouts: [],
    },
    '2026-12-05': {
      dateKey: '2026-12-05',
      dayLetter: 'S',
      dayShort: 'Sat',
      dayNumber: 5,
      fullDateLabel: 'Saturday, Dec 5',
      waterMl: 2750,
      stepsCount: 11420,
      sleepMins: 475,
      calories: 2340,
      proteinG: 162,
      hrvMs: 61,
      restingHr: 55,
      baseActiveMins: 32,
      baseReadiness: 81,
      strainLabel: 'High',
      workouts: [
        {
          id: 'w-sat-1',
          dateKey: '2026-12-05',
          title: 'Trail Recovery Walk',
          timeLabel: 'Sat · 3.1 km',
          durationMin: 32,
          distanceKm: 3.1,
          calories: 165,
          icon: 'directions_walk',
          tone: 'success',
        },
      ],
    },
    '2026-12-06': {
      dateKey: '2026-12-06',
      dayLetter: 'S',
      dayShort: 'Sun',
      dayNumber: 6,
      fullDateLabel: 'Sunday, Dec 6',
      waterMl: 2500,
      stepsCount: 8910,
      sleepMins: 455,
      calories: 2180,
      proteinG: 150,
      hrvMs: 59,
      restingHr: 56,
      baseActiveMins: 42,
      baseReadiness: 74,
      strainLabel: 'Recovery',
      workouts: [
        {
          id: 'w-4',
          dateKey: '2026-12-06',
          title: 'Indoor Spin Ride',
          timeLabel: 'Sun',
          durationMin: 42,
          calories: 360,
          icon: 'directions_bike',
          tone: 'primary',
        },
      ],
    },
    '2026-12-07': {
      dateKey: '2026-12-07',
      dayLetter: 'M',
      dayShort: 'Mon',
      dayNumber: 7,
      fullDateLabel: 'Monday, Dec 7',
      waterMl: 2500,
      stepsCount: 10380,
      sleepMins: 468,
      calories: 2150,
      proteinG: 156,
      hrvMs: 62,
      restingHr: 55,
      baseActiveMins: 38,
      baseReadiness: 83,
      strainLabel: 'Balanced',
      workouts: [
        {
          id: 'w-3',
          dateKey: '2026-12-07',
          title: 'Kettlebell Strength',
          timeLabel: 'Mon',
          durationMin: 38,
          calories: 285,
          icon: 'fitness_center',
          tone: 'tertiary',
        },
      ],
    },
    '2026-12-08': {
      dateKey: '2026-12-08',
      dayLetter: 'T',
      dayShort: 'Tue',
      dayNumber: 8,
      fullDateLabel: 'Tuesday, Dec 8',
      waterMl: 2500,
      stepsCount: 9840,
      sleepMins: 472,
      calories: 2090,
      proteinG: 154,
      hrvMs: 63,
      restingHr: 54,
      baseActiveMins: 17,
      baseReadiness: 85,
      strainLabel: 'Optimal',
      workouts: [
        {
          id: 'w-2',
          dateKey: '2026-12-08',
          title: 'Evening Mobility Flow',
          timeLabel: 'Yesterday',
          durationMin: 17,
          calories: 75,
          icon: 'self_improvement',
          tone: 'secondary',
        },
      ],
    },
    '2026-12-09': {
      dateKey: '2026-12-09',
      dayLetter: 'W',
      dayShort: 'Wed',
      dayNumber: 9,
      fullDateLabel: 'Wednesday, Dec 9',
      waterMl: 1750,
      stepsCount: 8420,
      sleepMins: 462, // 7h 42m
      calories: 1840,
      proteinG: 142,
      hrvMs: 64,
      restingHr: 54,
      baseActiveMins: 45,
      baseReadiness: 88,
      strainLabel: 'Optimal',
      workouts: [
        {
          id: 'w-1',
          dateKey: '2026-12-09',
          title: 'Morning Tempo Run',
          timeLabel: 'Today',
          durationMin: 28,
          distanceKm: 5.4,
          calories: 310,
          icon: 'directions_run',
          tone: 'primary',
        },
      ],
    },
  };
}

export interface NewWorkoutInput {
  title: string;
  durationMin: number;
  distanceKm?: number;
  calories: number;
  icon: string;
  tone: AccentTone;
}

interface HealthContextValue {
  hasCompletedSetup: boolean;
  profile: UserProfile;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  currentDay: DailyLog;
  allDays: DailyLog[];
  weekWorkouts: WorkoutEntry[];
  targets: DailyTargets;
  readinessScore: number;
  readinessStatus: 'Optimal' | 'Balanced' | 'Recovery';
  activeMinutes: number;
  hydrationPct: number;
  sleepConsistencyPct: number;
  caloriesPct: number;
  proteinPct: number;
  hydrationStreakDays: number;
  undoToast: UndoToastItem | null;
  triggerUndo: () => void;
  dismissUndo: () => void;
  logWater: (amountMl?: number) => void;
  logSteps: (amount?: number) => void;
  logSleep: (minutes?: number) => void;
  quickLogWorkout: () => void;
  logFuel: (kcal: number, protein: number) => void;
  addWorkout: (input: NewWorkoutInput) => void;
  removeWorkout: (id: string, dateKey?: string) => void;
  saveTargets: (targets: DailyTargets) => void;
  completeSetup: (name: string, device: string, targets: DailyTargets) => void;
  reopenSetup: () => void;
  resetDemoData: () => void;
}

const HealthContext = createContext<HealthContextValue | null>(null);

function loadPersistedData(): PersistedHealthData {
  const initialDays = createInitialDays();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        hasCompletedSetup: false,
        profile: DEFAULT_PROFILE,
        targets: DEFAULT_TARGETS,
        days: initialDays,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedHealthData>;
    const mergedDays: Record<string, DailyLog> = { ...initialDays };
    if (parsed.days && typeof parsed.days === 'object') {
      for (const key of DATE_KEYS_ORDER) {
        if (parsed.days[key]) {
          mergedDays[key] = {
            ...initialDays[key],
            ...parsed.days[key],
            workouts: Array.isArray(parsed.days[key].workouts)
              ? parsed.days[key].workouts
              : initialDays[key].workouts,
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
      days: initialDays,
    };
  }
}

function computeReadiness(day: DailyLog): number {
  if (day.dateKey !== TODAY_DATE_KEY) {
    const customCount = day.workouts.filter((w) => w.isCustom).length;
    const extraWater = Math.max(0, Math.floor((day.waterMl - 2250) / 250));
    return Math.min(99, day.baseReadiness + customCount * 2 + Math.min(3, extraWater));
  }
  const customWorkoutsCount = day.workouts.filter((w) => w.isCustom).length;
  const waterBonus = Math.min(4, Math.max(0, Math.floor((day.waterMl - 1750) / 250)));
  const sleepBonus = Math.min(4, Math.max(0, Math.floor((day.sleepMins - 462) / 30)));
  const stepBonus = Math.min(3, Math.max(0, Math.floor((day.stepsCount - 8420) / 1000)));
  const workoutBonus = Math.min(3, customWorkoutsCount * 2);
  return Math.min(99, 88 + waterBonus + sleepBonus + stepBonus + workoutBonus);
}

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PersistedHealthData>(() => loadPersistedData());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(TODAY_DATE_KEY);
  const [undoToast, setUndoToast] = useState<UndoToastItem | null>(null);
  const lastSnapshotRef = useRef<PersistedHealthData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }, [data]);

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

  const currentDay = data.days[selectedDateKey] ?? data.days[TODAY_DATE_KEY];
  const allDays = useMemo(() => DATE_KEYS_ORDER.map((k) => data.days[k]), [data.days]);

  const weekWorkouts = useMemo(() => {
    return [...DATE_KEYS_ORDER]
      .reverse()
      .flatMap((key) => data.days[key]?.workouts ?? []);
  }, [data.days]);

  const readinessScore = useMemo(() => computeReadiness(currentDay), [currentDay]);

  const readinessStatus: 'Optimal' | 'Balanced' | 'Recovery' =
    readinessScore >= 82 ? 'Optimal' : readinessScore >= 68 ? 'Balanced' : 'Recovery';

  const activeMinutes = useMemo(() => {
    const addedMins = currentDay.workouts
      .filter((w) => w.isCustom)
      .reduce((sum, w) => sum + w.durationMin, 0);
    return currentDay.baseActiveMins + addedMins;
  }, [currentDay]);

  const hydrationPct = useMemo(
    () => Math.min(100, Math.round((currentDay.waterMl / Math.max(1, data.targets.waterMl)) * 100)),
    [currentDay.waterMl, data.targets.waterMl]
  );

  const sleepConsistencyPct = useMemo(() => {
    const targetMins = data.targets.sleepHrs * 60;
    const ratio = currentDay.sleepMins / Math.max(1, targetMins);
    const deltaFromDefault = Math.round((ratio - 462 / 480) * 40);
    return Math.min(100, Math.max(40, 86 + deltaFromDefault));
  }, [currentDay.sleepMins, data.targets.sleepHrs]);

  const caloriesPct = useMemo(
    () => Math.min(100, Math.round((currentDay.calories / Math.max(1, data.targets.calories)) * 100)),
    [currentDay.calories, data.targets.calories]
  );

  const proteinPct = useMemo(
    () => Math.min(100, Math.round((currentDay.proteinG / Math.max(1, data.targets.proteinG)) * 100)),
    [currentDay.proteinG, data.targets.proteinG]
  );

  const hydrationStreakDays = data.days[TODAY_DATE_KEY].waterMl >= data.targets.waterMl ? 13 : 12;

  const updateCurrentDay = useCallback(
    (updater: (day: DailyLog) => DailyLog, toastMessage?: string) => {
      setData((prev) => {
        const day = prev.days[selectedDateKey] ?? prev.days[TODAY_DATE_KEY];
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
    [selectedDateKey, showUndoToast]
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

  const logSteps = useCallback(
    (amount = 1000) => {
      updateCurrentDay(
        (day) => ({ ...day, stepsCount: day.stepsCount + amount }),
        `Added +${amount.toLocaleString()} steps`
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

  const quickLogWorkout = useCallback(() => {
    updateCurrentDay(
      (day) => {
        const entry: WorkoutEntry = {
          id: `w-${Date.now()}`,
          dateKey: day.dateKey,
          title: 'Afternoon Brisk Walk',
          timeLabel: day.dateKey === TODAY_DATE_KEY ? 'Just now' : day.dayShort,
          durationMin: 20,
          calories: 95,
          icon: 'directions_walk',
          tone: 'success',
          isCustom: true,
        };
        return {
          ...day,
          workouts: [entry, ...day.workouts],
        };
      },
      'Logged Afternoon Brisk Walk (20 min)'
    );
  }, [updateCurrentDay]);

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
      const title = input.title.trim() || 'Afternoon Brisk Walk';
      updateCurrentDay(
        (day) => {
          const entry: WorkoutEntry = {
            id: `w-${Date.now()}`,
            dateKey: day.dateKey,
            title,
            timeLabel: day.dateKey === TODAY_DATE_KEY ? 'Just now' : day.dayShort,
            durationMin: input.durationMin,
            distanceKm: input.distanceKm,
            calories: input.calories,
            icon: input.icon,
            tone: input.tone,
            isCustom: true,
          };
          return {
            ...day,
            workouts: [entry, ...day.workouts],
          };
        },
        `Logged ${title} (${input.durationMin} min)`
      );
    },
    [updateCurrentDay]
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

  const resetDemoData = useCallback(() => {
    setData((prev) => ({
      ...prev,
      targets: DEFAULT_TARGETS,
      days: createInitialDays(),
    }));
    setSelectedDateKey(TODAY_DATE_KEY);
    setUndoToast(null);
  }, []);

  return (
    <HealthContext.Provider
      value={{
        hasCompletedSetup: data.hasCompletedSetup,
        profile: data.profile,
        selectedDateKey,
        setSelectedDateKey,
        currentDay,
        allDays,
        weekWorkouts,
        targets: data.targets,
        readinessScore,
        readinessStatus,
        activeMinutes,
        hydrationPct,
        sleepConsistencyPct,
        caloriesPct,
        proteinPct,
        hydrationStreakDays,
        undoToast,
        triggerUndo,
        dismissUndo,
        logWater,
        logSteps,
        logSleep,
        quickLogWorkout,
        logFuel,
        addWorkout,
        removeWorkout,
        saveTargets,
        completeSetup,
        reopenSetup,
        resetDemoData,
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

export function computeDayReadiness(day: DailyLog): number {
  return computeReadiness(day);
}
