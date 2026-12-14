import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type User } from 'firebase/auth';
import {
  applyCustomFirebaseConfig,
  consumeGoogleRedirectResult,
  fetchCloudSnapshot,
  formatFirestoreErrorMessage,
  getActiveFirebaseSummary,
  getNativeSignatureInfo,
  resetToDefaultFirebaseConfig,
  saveWeightEntryToCloud,
  signInWithGoogle,
  signOutGoogle,
  subscribeToGoogleAuth,
  syncDailyLogToCloud,
  syncUserAccountToCloud,
  type ActiveFirebaseSummary,
  type FirebaseRuntimeConfig,
  type NativeSignatureInfo,
} from '../services/firebase/firebaseClient';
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
  writeHealthConnectWater,
  writeHealthConnectWeight,
} from '../services/sensors/sensorBridge';
import type {
  AccentTheme,
  AppSettings,
  AppTab,
  CardStyleMode,
  ColorPlateId,
  DailyLog,
  DailyTargets,
  DetailSheetType,
  DeviceBatterySnapshot,
  FontScaleMode,
  GenderOption,
  HomeCardConfig,
  HomeCardId,
  LiveWorkoutSession,
  MotionEffectsConfig,
  MotionPresetMode,
  NotificationSettings,
  PermissionMatrix,
  PersistedHealthData,
  SensorPermissionState,
  StepSource,
  SurfaceEffectMode,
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
import {
  DEFAULT_COLOR_PLATE,
  DEFAULT_MOTION_EFFECTS,
  DEFAULT_SURFACE_EFFECT,
  getPresetEffects,
  normalizeMotionEffects,
  resolveColorPlate,
  resolvePlateIdFromAccent,
  resolveSurfaceEffect,
} from '../utils/uiCustomization';

export interface AuthUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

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
  authUser: AuthUserSummary | null;
  authReady: boolean;
  guestModeAccepted: boolean;
  continueWithoutGoogle: () => void;
  cloudSyncing: boolean;
  cloudError: string | null;
  lastCloudSyncAt: string | null;
  activeFirebaseSummary: ActiveFirebaseSummary;
  nativeSignatureInfo: NativeSignatureInfo;
  saveCustomFirebase: (config: FirebaseRuntimeConfig) => Promise<void>;
  resetCustomFirebase: () => Promise<void>;
  signInGoogle: () => Promise<{ ok: boolean; cancelled?: boolean; error?: string }>;
  signOutAccount: () => Promise<void>;
  syncNowToCloud: () => Promise<{ ok: boolean; error?: string }>;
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
  updateColorPlate: (plateId: ColorPlateId) => void;
  updateSurfaceEffect: (effect: SurfaceEffectMode) => void;
  updateMotionEffects: (partial: Partial<MotionEffectsConfig>) => void;
  applyMotionPreset: (preset: MotionPresetMode) => void;
  updateCardStyle: (cardStyle: CardStyleMode) => void;
  updateFontScale: (fontScale: FontScaleMode) => void;
  toggleAmbientGlow: (enabled: boolean) => void;
  updateQuickWaterMl: (ml: 150 | 250 | 330 | 500) => void;
  updateWeekStart: (weekStart: 'mon' | 'sun') => void;
  toggleHomeCard: (id: HomeCardId) => void;
  moveHomeCard: (id: HomeCardId, direction: 'up' | 'down') => void;
  resetHomeLayout: () => void;
  toggleAutoCloudSync: (enabled: boolean) => void;
  updateNotifications: (next: Partial<NotificationSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => Promise<{ ok: boolean; error?: string }>;
  resetAllData: () => Promise<void>;
  triggerUndo: () => void;
  dismissUndo: () => void;
}

export const DEFAULT_HOME_CARDS: HomeCardConfig[] = [
  { id: 'activity', label: 'Today Activity', visible: true },
  { id: 'water', label: 'Water Hydration', visible: true },
  { id: 'sleep', label: 'Sleep & Bedtime', visible: true },
  { id: 'heart_rate', label: 'Heart Rate', visible: true },
  { id: 'google_health', label: 'Google Health Connect', visible: true },
  { id: 'intersection', label: 'Health Intersections', visible: true },
  { id: 'nutrition', label: 'Nutrition & Protein', visible: false },
  { id: 'weekly_chart', label: 'Weekly Steps Chart', visible: true },
];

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
  colorPlate: DEFAULT_COLOR_PLATE,
  surfaceEffect: DEFAULT_SURFACE_EFFECT,
  motionEffects: { ...DEFAULT_MOTION_EFFECTS },
  cardStyle: 'pillowy',
  fontScale: 'standard',
  ambientGlow: false,
  quickWaterMl: 250,
  weekStart: 'mon',
  homeCards: DEFAULT_HOME_CARDS,
  notifications: {
    waterEnabled: false,
    waterIntervalHours: 2,
    bedtimeEnabled: false,
    bedtimeTime: '22:30',
    inactivityEnabled: false,
  },
  backgroundStepService: false,
  autoCloudSync: true,
};

function mergeHomeCards(saved?: HomeCardConfig[]): HomeCardConfig[] {
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_HOME_CARDS;
  const seen = new Set<HomeCardId>();
  const merged: HomeCardConfig[] = [];
  for (const item of saved) {
    const def = DEFAULT_HOME_CARDS.find((d) => d.id === item.id);
    if (def && !seen.has(def.id)) {
      seen.add(def.id);
      merged.push({ ...def, visible: Boolean(item.visible) });
    }
  }
  for (const def of DEFAULT_HOME_CARDS) {
    if (!seen.has(def.id)) merged.push(def);
  }
  return merged;
}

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
    restingHeartRateBpm: null,
    hrvMs: null,
    spo2Pct: null,
    wearableDeviceName: null,
    lastWearableSyncAt: null,
    sensorActiveSeconds: 0,
    sensorDistanceKm: 0,
    hcActiveCaloriesKcal: null,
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

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestModeAccepted, setGuestModeAccepted] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [activeFirebaseSummary, setActiveFirebaseSummary] = useState<ActiveFirebaseSummary>(() =>
    getActiveFirebaseSummary()
  );
  const [nativeSignatureInfo, setNativeSignatureInfo] = useState<NativeSignatureInfo>({
    packageName: 'com.aetherhealth.app',
    sha1: null,
  });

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
  const hydratedCloudUidRef = useRef<string | null>(null);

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
          const resolvedPlate = resolveColorPlate(
            saved.settings.colorPlate,
            saved.settings.accent
          );
          setSettings({
            ...DEFAULT_SETTINGS,
            ...saved.settings,
            accent: resolvedPlate.accentAlias,
            colorPlate: resolvedPlate.id,
            surfaceEffect: resolveSurfaceEffect(saved.settings.surfaceEffect),
            motionEffects: normalizeMotionEffects(saved.settings.motionEffects),
            units: { ...DEFAULT_SETTINGS.units, ...(saved.settings.units ?? {}) },
            notifications: {
              ...DEFAULT_SETTINGS.notifications,
              ...(saved.settings.notifications ?? {}),
            },
            homeCards: mergeHomeCards(saved.settings.homeCards),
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

  // Subscribe to Google Auth state and consume any pending web redirect result
  useEffect(() => {
    let mounted = true;
    let redirectDone = false;
    let authEventSeen = false;

    const maybeMarkReady = () => {
      if (mounted && redirectDone && authEventSeen) {
        setAuthReady(true);
      }
    };

    const failSafeTimer = window.setTimeout(() => {
      if (mounted) {
        redirectDone = true;
        authEventSeen = true;
        setAuthReady(true);
      }
    }, 3500);

    void consumeGoogleRedirectResult().then((res) => {
      if (!mounted) return;
      if (res.error) setCloudError(res.error);
      if (res.user) setFirebaseUser(res.user);
      redirectDone = true;
      maybeMarkReady();
    });

    const unsub = subscribeToGoogleAuth((user) => {
      if (!mounted) return;
      setFirebaseUser(user);
      authEventSeen = true;
      maybeMarkReady();
    });

    void getNativeSignatureInfo().then((sig) => {
      if (mounted) setNativeSignatureInfo(sig);
    });

    return () => {
      mounted = false;
      window.clearTimeout(failSafeTimer);
      unsub();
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

  // Apply iOS Liquid Glass Theme, Colour Combination Plate, Surface Effect & Motion Physics
  useEffect(() => {
    const root = document.documentElement;
    const plate = resolveColorPlate(settings.colorPlate, settings.accent);
    const motion = normalizeMotionEffects(settings.motionEffects);

    root.dataset.theme = settings.theme;
    root.dataset.accent = plate.accentAlias;
    root.dataset.colorPlate = plate.id;
    root.dataset.surfaceEffect = resolveSurfaceEffect(settings.surfaceEffect);
    root.dataset.motionBounce = motion.bounce ? 'true' : 'false';
    root.dataset.motionStretch = motion.stretch ? 'true' : 'false';
    root.dataset.motionJiggle = motion.jiggle ? 'true' : 'false';
    root.dataset.motionRipple = motion.ripple ? 'true' : 'false';
    root.dataset.cardStyle = settings.cardStyle;
    root.dataset.fontScale = settings.fontScale;
    root.dataset.ambientGlow = settings.ambientGlow ? 'true' : 'false';

    root.style.setProperty('--accent-primary', plate.primary);
    root.style.setProperty('--accent-secondary', plate.secondary);
    root.style.setProperty(
      '--accent-soft',
      settings.theme === 'light' ? plate.softLight : plate.softDark
    );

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
          ? '#EAF1FC'
          : settings.theme === 'dark'
          ? '#081222'
          : '#02040a'
      );
    }
  }, [
    settings.theme,
    settings.accent,
    settings.colorPlate,
    settings.surfaceEffect,
    settings.motionEffects,
    settings.cardStyle,
    settings.fontScale,
    settings.ambientGlow,
  ]);

  // Global tactile elastic rebound & pure water droplet ripple trigger for taps across interactive UI elements
  useEffect(() => {
    const motion = normalizeMotionEffects(settings.motionEffects);
    const hasTactile = motion.bounce || motion.stretch || motion.jiggle;
    const hasRipple = motion.ripple || settings.surfaceEffect === 'pure_water';
    if (!hasTactile && !hasRipple) return;

    const triggerTactilePop = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest(
        '.pebble-spring, .oneui-card-interactive, .liquid-cta, button, [role="switch"]'
      );
      if (!interactive || !(interactive instanceof HTMLElement)) return;
      if ((interactive as HTMLButtonElement).disabled) return;

      if (hasTactile) {
        interactive.removeAttribute('data-ui-pop');
        void interactive.offsetWidth;
        interactive.setAttribute('data-ui-pop', 'true');
        window.setTimeout(() => {
          if (interactive.isConnected) {
            interactive.removeAttribute('data-ui-pop');
          }
        }, 460);
      }

      if (hasRipple && (e.clientX !== 0 || e.clientY !== 0)) {
        const droplet = document.createElement('span');
        droplet.className = 'ui-water-ripple';
        droplet.style.left = `${e.clientX}px`;
        droplet.style.top = `${e.clientY}px`;
        document.body.appendChild(droplet);
        window.setTimeout(() => {
          droplet.remove();
        }, 560);
      }
    };

    window.addEventListener('pointerup', triggerTactilePop, { passive: true });
    return () => {
      window.removeEventListener('pointerup', triggerTactilePop);
    };
  }, [settings.motionEffects, settings.surfaceEffect]);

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
        const nextDistanceKm =
          typeof summary.distanceKm === 'number'
            ? Math.max(existing.sensorDistanceKm, summary.distanceKm)
            : existing.sensorDistanceKm;
        return {
          ...prev,
          [key]: {
            ...existing,
            stepsCount: nextSteps,
            sensorDistanceKm: nextDistanceKm,
            sleepMins: nextSleep,
            sleepSource:
              typeof summary.sleepMins === 'number' ? 'health_connect' : existing.sleepSource,
            heartRateBpm:
              typeof summary.heartRateBpm === 'number'
                ? summary.heartRateBpm
                : existing.heartRateBpm,
            restingHeartRateBpm:
              typeof summary.restingHeartRateBpm === 'number'
                ? summary.restingHeartRateBpm
                : existing.restingHeartRateBpm ?? null,
            hrvMs: typeof summary.hrvMs === 'number' ? summary.hrvMs : existing.hrvMs,
            spo2Pct: typeof summary.spo2Pct === 'number' ? summary.spo2Pct : existing.spo2Pct,
            hcActiveCaloriesKcal:
              typeof summary.activeCaloriesKcal === 'number'
                ? summary.activeCaloriesKcal
                : existing.hcActiveCaloriesKcal ?? null,
            wearableDeviceName: summary.sourcePackage || 'Google Health Connect',
            lastWearableSyncAt: new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            }),
          },
        };
      });

      if (typeof summary.weightKg === 'number' && summary.weightKg >= 25 && summary.weightKg <= 280) {
        const rounded = Math.round(summary.weightKg * 10) / 10;
        setProfile((prev) =>
          Math.abs(prev.weightKg - rounded) >= 0.2 ? { ...prev, weightKg: rounded } : prev
        );
      }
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
      void writeHealthConnectWater(clampedDelta);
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
      void writeHealthConnectWeight(safeKg);
      if (firebaseUser?.emailVerified && settings.autoCloudSync) {
        void saveWeightEntryToCloud(firebaseUser, entry).catch(() => {});
      }
    },
    [firebaseUser, settings.autoCloudSync]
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
    setSettings((prev) => ({
      ...prev,
      accent,
      colorPlate: resolvePlateIdFromAccent(accent),
    }));
  }, []);

  const updateColorPlate = useCallback((colorPlate: ColorPlateId) => {
    const plate = resolveColorPlate(colorPlate);
    setSettings((prev) => ({
      ...prev,
      colorPlate: plate.id,
      accent: plate.accentAlias,
    }));
  }, []);

  const updateSurfaceEffect = useCallback((surfaceEffect: SurfaceEffectMode) => {
    setSettings((prev) => ({
      ...prev,
      surfaceEffect: resolveSurfaceEffect(surfaceEffect),
    }));
  }, []);

  const updateMotionEffects = useCallback((partial: Partial<MotionEffectsConfig>) => {
    setSettings((prev) => ({
      ...prev,
      motionEffects: normalizeMotionEffects({ ...prev.motionEffects, ...partial }),
    }));
  }, []);

  const applyMotionPreset = useCallback((preset: MotionPresetMode) => {
    setSettings((prev) => ({
      ...prev,
      motionEffects: getPresetEffects(preset),
    }));
  }, []);

  const updateCardStyle = useCallback((cardStyle: CardStyleMode) => {
    setSettings((prev) => ({ ...prev, cardStyle }));
  }, []);

  const updateFontScale = useCallback((fontScale: FontScaleMode) => {
    setSettings((prev) => ({ ...prev, fontScale }));
  }, []);

  const toggleAmbientGlow = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, ambientGlow: enabled }));
  }, []);

  const updateQuickWaterMl = useCallback((ml: 150 | 250 | 330 | 500) => {
    setSettings((prev) => ({ ...prev, quickWaterMl: ml }));
  }, []);

  const updateWeekStart = useCallback((weekStart: 'mon' | 'sun') => {
    setSettings((prev) => ({ ...prev, weekStart }));
  }, []);

  const toggleHomeCard = useCallback((id: HomeCardId) => {
    setSettings((prev) => ({
      ...prev,
      homeCards: prev.homeCards.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c
      ),
    }));
  }, []);

  const moveHomeCard = useCallback((id: HomeCardId, direction: 'up' | 'down') => {
    setSettings((prev) => {
      const idx = prev.homeCards.findIndex((c) => c.id === id);
      if (idx < 0) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.homeCards.length) return prev;
      const copy = [...prev.homeCards];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, homeCards: copy };
    });
  }, []);

  const resetHomeLayout = useCallback(() => {
    setSettings((prev) => ({ ...prev, homeCards: DEFAULT_HOME_CARDS }));
  }, []);

  const toggleAutoCloudSync = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, autoCloudSync: enabled }));
  }, []);

  const performCloudSync = useCallback(
    async (user: User, overrideProfile?: UserProfile): Promise<{ ok: boolean; error?: string }> => {
      if (!user.emailVerified) {
        const msg = 'Google email is unverified; cloud sync skipped.';
        setCloudError(msg);
        return { ok: false, error: msg };
      }
      setCloudSyncing(true);
      setCloudError(null);
      try {
        const snapshot = await fetchCloudSnapshot(user);
        let activeProfile = overrideProfile ?? profile;
        let activeTargets = targets;
        let activeTheme = settings.theme;
        let activeAccent = settings.accent;
        let activeCardStyle = settings.cardStyle;

        if (snapshot.account) {
          const acc = snapshot.account;
          const cloudName =
            typeof acc.displayName === 'string' && acc.displayName.trim()
              ? acc.displayName.trim()
              : activeProfile.name;
          const { firstName, initials } = computeInitials(cloudName);
          const restoredProfile: UserProfile = {
            ...activeProfile,
            name: activeProfile.name === DEFAULT_PROFILE.name ? cloudName : activeProfile.name,
            firstName:
              activeProfile.name === DEFAULT_PROFILE.name ? firstName : activeProfile.firstName,
            initials:
              activeProfile.name === DEFAULT_PROFILE.name ? initials : activeProfile.initials,
            photoDataUrl: activeProfile.photoDataUrl ?? user.photoURL ?? null,
            heightCm:
              !hasCompletedSetup && typeof acc.heightCm === 'number'
                ? acc.heightCm
                : activeProfile.heightCm,
            weightKg:
              !hasCompletedSetup && typeof acc.weightKg === 'number'
                ? acc.weightKg
                : activeProfile.weightKg,
            age:
              !hasCompletedSetup && typeof acc.age === 'number' ? acc.age : activeProfile.age,
            gender:
              !hasCompletedSetup &&
              (acc.gender === 'female' ||
                acc.gender === 'male' ||
                acc.gender === 'other' ||
                acc.gender === 'prefer_not_to_say')
                ? acc.gender
                : activeProfile.gender,
          };
          activeProfile = restoredProfile;
          setProfile(restoredProfile);

          if (!hasCompletedSetup) {
            const restoredTargets: DailyTargets = {
              steps: typeof acc.stepGoal === 'number' ? acc.stepGoal : activeTargets.steps,
              waterMl: typeof acc.waterGoalMl === 'number' ? acc.waterGoalMl : activeTargets.waterMl,
              sleepHrs:
                typeof acc.sleepGoalHrs === 'number' ? acc.sleepGoalHrs : activeTargets.sleepHrs,
              calories:
                typeof acc.calorieGoal === 'number' ? acc.calorieGoal : activeTargets.calories,
              proteinG:
                typeof acc.proteinGoalG === 'number' ? acc.proteinGoalG : activeTargets.proteinG,
            };
            activeTargets = restoredTargets;
            setTargets(restoredTargets);

            if (
              acc.theme === 'amoled' ||
              acc.theme === 'dark' ||
              acc.theme === 'light'
            ) {
              activeTheme = acc.theme;
            }
            if (
              acc.accent === 'blue' ||
              acc.accent === 'green' ||
              acc.accent === 'purple' ||
              acc.accent === 'coral' ||
              acc.accent === 'teal' ||
              acc.accent === 'amber'
            ) {
              activeAccent = acc.accent;
            }
            if (
              acc.cardStyle === 'pillowy' ||
              acc.cardStyle === 'balanced' ||
              acc.cardStyle === 'compact'
            ) {
              activeCardStyle = acc.cardStyle;
            }
            setSettings((prev) => ({
              ...prev,
              theme: activeTheme,
              accent: activeAccent,
              cardStyle: activeCardStyle,
            }));
            setHasCompletedSetup(true);
          }
        }

        if (snapshot.logs && Object.keys(snapshot.logs).length > 0) {
          setDays((prev) => {
            const next = { ...prev };
            for (const [dateKey, remote] of Object.entries(snapshot.logs)) {
              const existing = next[dateKey];
              if (!existing) continue;
              const rSteps = typeof remote.stepsCount === 'number' ? remote.stepsCount : 0;
              const rWater = typeof remote.waterMl === 'number' ? remote.waterMl : 0;
              const rSleep = typeof remote.sleepMins === 'number' ? remote.sleepMins : 0;
              const rCal = typeof remote.calories === 'number' ? remote.calories : 0;
              const rProt = typeof remote.proteinG === 'number' ? remote.proteinG : 0;
              const rDist =
                typeof remote.sensorDistanceKm === 'number' ? remote.sensorDistanceKm : 0;
              next[dateKey] = {
                ...existing,
                stepsCount: Math.max(existing.stepsCount, rSteps),
                waterMl: Math.max(existing.waterMl, rWater),
                sleepMins: Math.max(existing.sleepMins, rSleep),
                calories: Math.max(existing.calories, rCal),
                proteinG: Math.max(existing.proteinG, rProt),
                sensorDistanceKm: Math.max(existing.sensorDistanceKm, rDist),
                heartRateBpm:
                  existing.heartRateBpm ??
                  (typeof remote.heartRateBpm === 'number' ? remote.heartRateBpm : null),
                hrvMs:
                  existing.hrvMs ??
                  (typeof remote.hrvMs === 'number' ? remote.hrvMs : null),
                spo2Pct:
                  existing.spo2Pct ??
                  (typeof remote.spo2Pct === 'number' ? remote.spo2Pct : null),
              };
            }
            return next;
          });
        }

        const localToday = days[todayDateKey];
        const remoteToday = snapshot.logs?.[todayDateKey];
        const mergedTodayLog = localToday
          ? {
              ...localToday,
              stepsCount: Math.max(
                localToday.stepsCount,
                typeof remoteToday?.stepsCount === 'number' ? remoteToday.stepsCount : 0
              ),
              waterMl: Math.max(
                localToday.waterMl,
                typeof remoteToday?.waterMl === 'number' ? remoteToday.waterMl : 0
              ),
              sleepMins: Math.max(
                localToday.sleepMins,
                typeof remoteToday?.sleepMins === 'number' ? remoteToday.sleepMins : 0
              ),
              calories: Math.max(
                localToday.calories,
                typeof remoteToday?.calories === 'number' ? remoteToday.calories : 0
              ),
              proteinG: Math.max(
                localToday.proteinG,
                typeof remoteToday?.proteinG === 'number' ? remoteToday.proteinG : 0
              ),
              sensorDistanceKm: Math.max(
                localToday.sensorDistanceKm,
                typeof remoteToday?.sensorDistanceKm === 'number'
                  ? remoteToday.sensorDistanceKm
                  : 0
              ),
              heartRateBpm:
                localToday.heartRateBpm ??
                (typeof remoteToday?.heartRateBpm === 'number' ? remoteToday.heartRateBpm : null),
              hrvMs:
                localToday.hrvMs ??
                (typeof remoteToday?.hrvMs === 'number' ? remoteToday.hrvMs : null),
              spo2Pct:
                localToday.spo2Pct ??
                (typeof remoteToday?.spo2Pct === 'number' ? remoteToday.spo2Pct : null),
            }
          : null;

        await syncUserAccountToCloud(user, activeProfile, activeTargets, {
          theme: activeTheme,
          accent: activeAccent,
          cardStyle: activeCardStyle,
        });
        if (mergedTodayLog) {
          await syncDailyLogToCloud(user, mergedTodayLog);
        }

        setLastCloudSyncAt(
          new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        );
        return { ok: true };
      } catch (err) {
        const msg = formatFirestoreErrorMessage(err);
        setCloudError(msg);
        return { ok: false, error: msg };
      } finally {
        setCloudSyncing(false);
      }
    },
    [
      days,
      hasCompletedSetup,
      profile,
      targets,
      settings.theme,
      settings.accent,
      settings.cardStyle,
      todayDateKey,
    ]
  );

  const signInGoogle = useCallback(async () => {
    setCloudError(null);
    const res = await signInWithGoogle();
    if (res.redirected) {
      return { ok: true };
    }
    if (!res.user) {
      if (res.error) setCloudError(res.error);
      return { ok: false, cancelled: res.cancelled, error: res.error };
    }

    let nextProfile = profile;
    if (res.user.displayName && profile.name === DEFAULT_PROFILE.name) {
      const { firstName, initials } = computeInitials(res.user.displayName);
      nextProfile = {
        ...profile,
        name: res.user.displayName,
        firstName,
        initials,
        photoDataUrl: profile.photoDataUrl ?? res.user.photoURL ?? null,
      };
      setProfile(nextProfile);
    } else if (res.user.photoURL && !profile.photoDataUrl) {
      nextProfile = {
        ...profile,
        photoDataUrl: res.user.photoURL,
      };
      setProfile(nextProfile);
    }

    hydratedCloudUidRef.current = res.user.uid;
    void performCloudSync(res.user, nextProfile);
    return { ok: true };
  }, [performCloudSync, profile]);

  const signOutAccount = useCallback(async () => {
    hydratedCloudUidRef.current = null;
    await signOutGoogle();
    setGuestModeAccepted(false);
    setCloudError(null);
    setLastCloudSyncAt(null);
  }, []);

  const continueWithoutGoogle = useCallback(() => {
    setCloudError(null);
    setGuestModeAccepted(true);
  }, []);

  const syncNowToCloud = useCallback(async () => {
    if (!firebaseUser) {
      return { ok: false, error: 'Sign in with Google first.' };
    }
    return performCloudSync(firebaseUser);
  }, [firebaseUser, performCloudSync]);

  const saveCustomFirebase = useCallback(async (config: FirebaseRuntimeConfig) => {
    hydratedCloudUidRef.current = null;
    const summary = await applyCustomFirebaseConfig(config);
    setActiveFirebaseSummary(summary);
    setCloudError(null);
    setLastCloudSyncAt(null);
  }, []);

  const resetCustomFirebase = useCallback(async () => {
    hydratedCloudUidRef.current = null;
    const summary = await resetToDefaultFirebaseConfig();
    setActiveFirebaseSummary(summary);
    setCloudError(null);
    setLastCloudSyncAt(null);
  }, []);

  // Initial cloud snapshot pull after hydration when Google session already exists (or after redirect)
  useEffect(() => {
    if (!isHydrated || !authReady || !firebaseUser) return;
    if (hydratedCloudUidRef.current === firebaseUser.uid) return;
    hydratedCloudUidRef.current = firebaseUser.uid;
    let nextProfile = profile;
    if (firebaseUser.displayName && profile.name === DEFAULT_PROFILE.name) {
      const { firstName, initials } = computeInitials(firebaseUser.displayName);
      nextProfile = {
        ...profile,
        name: firebaseUser.displayName,
        firstName,
        initials,
        photoDataUrl: profile.photoDataUrl ?? firebaseUser.photoURL ?? null,
      };
      setProfile(nextProfile);
    }
    void performCloudSync(firebaseUser, nextProfile);
  }, [isHydrated, authReady, firebaseUser, profile, performCloudSync]);

  // Debounced automatic cloud sync when signed in
  useEffect(() => {
    if (!isHydrated || !firebaseUser?.emailVerified || !settings.autoCloudSync) return;
    if (hydratedCloudUidRef.current !== firebaseUser.uid) return;
    const timer = window.setTimeout(() => {
      const todayLog = days[todayDateKey];
      void syncUserAccountToCloud(firebaseUser, profile, targets, {
        theme: settings.theme,
        accent: settings.accent,
        cardStyle: settings.cardStyle,
      })
        .then(() => (todayLog ? syncDailyLogToCloud(firebaseUser, todayLog) : undefined))
        .then(() => {
          setLastCloudSyncAt(
            new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
          );
          setCloudError(null);
        })
        .catch((err) => {
          setCloudError(formatFirestoreErrorMessage(err));
        });
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [
    isHydrated,
    firebaseUser,
    settings.autoCloudSync,
    settings.theme,
    settings.accent,
    settings.cardStyle,
    profile,
    targets,
    days,
    todayDateKey,
  ]);

  const authUser = useMemo<AuthUserSummary | null>(() => {
    if (!firebaseUser) return null;
    return {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName,
      email: firebaseUser.email,
      photoURL: firebaseUser.photoURL,
      emailVerified: firebaseUser.emailVerified,
    };
  }, [firebaseUser]);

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
      if (parsed.settings) {
        const resolvedPlate = resolveColorPlate(
          parsed.settings.colorPlate,
          parsed.settings.accent
        );
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed.settings,
          accent: resolvedPlate.accentAlias,
          colorPlate: resolvedPlate.id,
          surfaceEffect: resolveSurfaceEffect(parsed.settings.surfaceEffect),
          motionEffects: normalizeMotionEffects(parsed.settings.motionEffects),
          units: { ...DEFAULT_SETTINGS.units, ...(parsed.settings.units ?? {}) },
          notifications: {
            ...DEFAULT_SETTINGS.notifications,
            ...(parsed.settings.notifications ?? {}),
          },
          homeCards: mergeHomeCards(parsed.settings.homeCards),
        });
      }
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
      authUser,
      authReady,
      guestModeAccepted,
      continueWithoutGoogle,
      cloudSyncing,
      cloudError,
      lastCloudSyncAt,
      activeFirebaseSummary,
      nativeSignatureInfo,
      saveCustomFirebase,
      resetCustomFirebase,
      signInGoogle,
      signOutAccount,
      syncNowToCloud,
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
      updateColorPlate,
      updateSurfaceEffect,
      updateMotionEffects,
      applyMotionPreset,
      updateCardStyle,
      updateFontScale,
      toggleAmbientGlow,
      updateQuickWaterMl,
      updateWeekStart,
      toggleHomeCard,
      moveHomeCard,
      resetHomeLayout,
      toggleAutoCloudSync,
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
      authUser,
      authReady,
      guestModeAccepted,
      continueWithoutGoogle,
      cloudSyncing,
      cloudError,
      lastCloudSyncAt,
      activeFirebaseSummary,
      nativeSignatureInfo,
      saveCustomFirebase,
      resetCustomFirebase,
      signInGoogle,
      signOutAccount,
      syncNowToCloud,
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
      updateColorPlate,
      updateSurfaceEffect,
      updateMotionEffects,
      applyMotionPreset,
      updateCardStyle,
      updateFontScale,
      toggleAmbientGlow,
      updateQuickWaterMl,
      updateWeekStart,
      toggleHomeCard,
      moveHomeCard,
      resetHomeLayout,
      toggleAutoCloudSync,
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
