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
  createInitialHealthConnectSnapshot,
  formatSourceAppName,
  mergeHealthConnectDay,
  sanitizeHealthConnectWeight,
  type HealthConnectSyncSnapshot,
} from '../utils/healthConnect';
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
  loadGuestModeAccepted,
  loadPersistedHealth,
  readGuestModeAcceptedSync,
  saveGuestModeAccepted,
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
  triggerBackHaptic,
  triggerLightHaptic,
  triggerSectionHaptic,
  triggerTabHaptic,
  watchLiveGps,
  writeHealthConnectWater,
  writeHealthConnectWeight,
} from '../services/sensors/sensorBridge';
import { setHapticsEnabled } from '../utils/haptics';
import { BACK_PRIORITY, appBackStack } from '../utils/backNavigation';
import { reorderHomeCards } from '../utils/homeLayout';
import { appendRoutePoint, isLiveMapGpsWorkout } from '../utils/activityMap';
import type {
  AccentTheme,
  AppSettings,
  AppTab,
  CardDensityMode,
  CardStyleMode,
  ColorPlateId,
  DailyLog,
  DailyTargets,
  DesignThemeMode,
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
  ResolvedThemeMode,
  SensorPermissionState,
  SpecularPreset,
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
import { sanitizeBoundedText, sanitizeImageSrc } from '../utils/inputSecurity';
import {
  DEFAULT_APPEARANCE_PREFERENCES,
  DEFAULT_COLOR_PLATE,
  DEFAULT_MOTION_EFFECTS,
  DEFAULT_SPECULAR_PRESET,
  DEFAULT_SURFACE_EFFECT,
  clampGlassBlurPx,
  clampGlassOpacity,
  computeGlassCssTokens,
  getCardDensityTokens,
  getCardRadiusTokens,
  getPresetEffects,
  getSpecularPresetConfig,
  loadAppearanceFromLocalStorage,
  normalizeCardDensity,
  normalizeCardStyle,
  normalizeFontScale,
  normalizeHexColor,
  normalizeMotionEffects,
  resolveAccentTokens,
  resolveColorPlate,
  resolveDesignTheme,
  resolveEffectiveTheme,
  resolvePlateIdFromAccent,
  resolveSpecularPreset,
  resolveSurfaceEffect,
  resolveThemeMode,
  saveAppearanceToLocalStorage,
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
  effectiveTheme: ResolvedThemeMode;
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
  healthConnectSnapshot: HealthConnectSyncSnapshot;
  connectHealthConnect: () => Promise<{ opened: boolean; error?: string }>;
  syncHealthConnect: () => Promise<{
    connected: boolean;
    message?: string;
    updatedMetrics?: string[];
  }>;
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
  updateDesignTheme: (designTheme: DesignThemeMode) => void;
  updateAccent: (accent: AccentTheme) => void;
  updateColorPlate: (plateId: ColorPlateId) => void;
  updateCustomAccentHex: (hex: string | null) => void;
  updateSurfaceEffect: (effect: SurfaceEffectMode) => void;
  updateGlassBlur: (blurPx: number) => void;
  updateGlassOpacity: (opacityPct: number) => void;
  updateSpecularPreset: (preset: SpecularPreset) => void;
  updateMotionEffects: (partial: Partial<MotionEffectsConfig>) => void;
  applyMotionPreset: (preset: MotionPresetMode) => void;
  updateCardStyle: (cardStyle: CardStyleMode) => void;
  updateCardDensity: (density: CardDensityMode) => void;
  updateFontScale: (fontScale: FontScaleMode) => void;
  toggleAmbientGlow: (enabled: boolean) => void;
  toggleReduceMotion: (enabled: boolean) => void;
  toggleHapticsEnabled: (enabled: boolean) => void;
  toggleNewYear2027Effects: (enabled: boolean) => void;
  toggleHighContrastBorders: (enabled: boolean) => void;
  resetAppearanceDefaults: () => void;
  updateQuickWaterMl: (ml: 150 | 250 | 330 | 500) => void;
  updateWeekStart: (weekStart: 'mon' | 'sun') => void;
  toggleHomeCard: (id: HomeCardId) => void;
  moveHomeCard: (id: HomeCardId, direction: 'up' | 'down') => void;
  reorderHomeCardsTo: (fromId: HomeCardId, toId: HomeCardId) => void;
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
  { id: 'steps_hero', label: 'Daily Steps Ring', visible: true },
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
  theme: DEFAULT_APPEARANCE_PREFERENCES.theme,
  designTheme: DEFAULT_APPEARANCE_PREFERENCES.designTheme,
  accent: 'blue',
  colorPlate: DEFAULT_COLOR_PLATE,
  customAccentHex: null,
  surfaceEffect: DEFAULT_SURFACE_EFFECT,
  glassBlurPx: DEFAULT_APPEARANCE_PREFERENCES.glassBlurPx,
  glassOpacity: DEFAULT_APPEARANCE_PREFERENCES.glassOpacity,
  specularPreset: DEFAULT_SPECULAR_PRESET,
  motionEffects: { ...DEFAULT_MOTION_EFFECTS },
  cardStyle: DEFAULT_APPEARANCE_PREFERENCES.cardStyle,
  cardDensity: DEFAULT_APPEARANCE_PREFERENCES.cardDensity,
  fontScale: DEFAULT_APPEARANCE_PREFERENCES.fontScale,
  ambientGlow: DEFAULT_APPEARANCE_PREFERENCES.ambientGlow,
  reduceMotion: DEFAULT_APPEARANCE_PREFERENCES.reduceMotion,
  hapticsEnabled: DEFAULT_APPEARANCE_PREFERENCES.hapticsEnabled,
  newYear2027Effects: DEFAULT_APPEARANCE_PREFERENCES.newYear2027Effects,
  highContrastBorders: DEFAULT_APPEARANCE_PREFERENCES.highContrastBorders,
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

interface TabNavContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
}

const TabNavContext = createContext<TabNavContextValue | null>(null);
const HealthContext = createContext<HealthContextValue | null>(null);

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const initialToday = getTodayDateKey();

  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedSetup, setHasCompletedSetup] = useState(false);
  const [activeTab, setActiveTabRaw] = useState<AppTab>('home');
  const [activeSheet, setActiveSheetRaw] = useState<DetailSheetType>(null);

  const setActiveTab = useCallback((nextTab: AppTab) => {
    setActiveTabRaw((prev) => {
      if (prev !== nextTab) {
        void triggerTabHaptic();
      }
      return nextTab;
    });
  }, []);

  const setActiveSheet = useCallback((nextSheet: DetailSheetType) => {
    setActiveSheetRaw((prev) => {
      if (prev !== nextSheet) {
        if (nextSheet !== null) {
          void triggerSectionHaptic();
        } else {
          void triggerBackHaptic();
        }
      }
      return nextSheet;
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'home') return undefined;
    return appBackStack.register(BACK_PRIORITY.NON_HOME_TAB, () => {
      setActiveTab('home');
      return true;
    });
  }, [activeTab, setActiveTab]);

  useEffect(() => {
    if (!activeSheet) return undefined;
    return appBackStack.register(BACK_PRIORITY.DETAIL_SHEET, () => {
      setActiveSheet(null);
      return true;
    });
  }, [activeSheet, setActiveSheet]);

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
  const [healthConnectSnapshot, setHealthConnectSnapshot] =
    useState<HealthConnectSyncSnapshot>(() => createInitialHealthConnectSnapshot());
  const healthConnectSyncInFlightRef = useRef(false);
  const pendingHcPermissionReturnRef = useRef(false);

  const [liveWorkout, setLiveWorkout] = useState<LiveWorkoutSession | null>(null);
  const [undoToast, setUndoToast] = useState<UndoToastItem | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestModeAccepted, setGuestModeAccepted] = useState<boolean>(() =>
    readGuestModeAcceptedSync()
  );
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
      const [saved, savedGuest] = await Promise.all([
        loadPersistedHealth(),
        loadGuestModeAccepted(),
      ]);
      if (!mounted) return;
      if (savedGuest) {
        setGuestModeAccepted(true);
      }
      if (saved) {
        const completed = Boolean(saved.hasCompletedSetup);
        setHasCompletedSetup(completed);
        if (completed) {
          setGuestModeAccepted(true);
        }
        if (saved.profile) {
          const hydratedName =
            saved.profile.name?.trim() === 'Zestia Member'
              ? 'Aether Member'
              : saved.profile.name || DEFAULT_PROFILE.name;
          const hydratedMeta = computeInitials(hydratedName);
          setProfile({
            ...DEFAULT_PROFILE,
            ...saved.profile,
            name: hydratedName,
            firstName: hydratedMeta.firstName,
            initials: hydratedMeta.initials,
            photoDataUrl: sanitizeImageSrc(saved.profile.photoDataUrl),
          });
        }
        if (saved.targets) {
          setTargets({ ...DEFAULT_TARGETS, ...saved.targets });
        }
        if (saved.settings) {
          const localMirror = loadAppearanceFromLocalStorage();
          const mergedRaw = {
            ...saved.settings,
            ...(localMirror ?? {}),
          };
          const resolvedPlate = resolveColorPlate(mergedRaw.colorPlate, mergedRaw.accent);
          setSettings({
            ...DEFAULT_SETTINGS,
            ...mergedRaw,
            theme: resolveThemeMode(mergedRaw.theme),
            designTheme: resolveDesignTheme(mergedRaw.designTheme),
            accent: resolvedPlate.accentAlias,
            colorPlate: resolvedPlate.id,
            customAccentHex: normalizeHexColor(mergedRaw.customAccentHex),
            surfaceEffect: resolveSurfaceEffect(mergedRaw.surfaceEffect),
            glassBlurPx: clampGlassBlurPx(mergedRaw.glassBlurPx),
            glassOpacity: clampGlassOpacity(mergedRaw.glassOpacity),
            specularPreset: resolveSpecularPreset(mergedRaw.specularPreset),
            cardStyle: normalizeCardStyle(mergedRaw.cardStyle),
            cardDensity: normalizeCardDensity(mergedRaw.cardDensity),
            fontScale: normalizeFontScale(mergedRaw.fontScale),
            reduceMotion: Boolean(mergedRaw.reduceMotion),
            hapticsEnabled:
              typeof mergedRaw.hapticsEnabled === 'boolean'
                ? mergedRaw.hapticsEnabled
                : DEFAULT_APPEARANCE_PREFERENCES.hapticsEnabled,
            newYear2027Effects:
              typeof mergedRaw.newYear2027Effects === 'boolean'
                ? mergedRaw.newYear2027Effects
                : DEFAULT_APPEARANCE_PREFERENCES.newYear2027Effects,
            highContrastBorders: Boolean(mergedRaw.highContrastBorders),
            motionEffects: normalizeMotionEffects(mergedRaw.motionEffects),
            units: { ...DEFAULT_SETTINGS.units, ...(saved.settings.units ?? {}) },
            notifications: {
              ...DEFAULT_SETTINGS.notifications,
              ...(saved.settings.notifications ?? {}),
            },
            homeCards: mergeHomeCards(saved.settings.homeCards),
          });
        } else {
          const localMirror = loadAppearanceFromLocalStorage();
          if (localMirror) {
            const resolvedPlate = resolveColorPlate(localMirror.colorPlate, undefined);
            setSettings((prev) => ({
              ...prev,
              theme: resolveThemeMode(localMirror.theme),
              designTheme: resolveDesignTheme(localMirror.designTheme),
              colorPlate: resolvedPlate.id,
              accent: resolvedPlate.accentAlias,
              customAccentHex: normalizeHexColor(localMirror.customAccentHex),
              surfaceEffect: resolveSurfaceEffect(localMirror.surfaceEffect),
              glassBlurPx: clampGlassBlurPx(localMirror.glassBlurPx),
              glassOpacity: clampGlassOpacity(localMirror.glassOpacity),
              specularPreset: resolveSpecularPreset(localMirror.specularPreset),
              cardStyle: normalizeCardStyle(localMirror.cardStyle),
              cardDensity: normalizeCardDensity(localMirror.cardDensity),
              fontScale: normalizeFontScale(localMirror.fontScale),
              ambientGlow:
                typeof localMirror.ambientGlow === 'boolean'
                  ? localMirror.ambientGlow
                  : prev.ambientGlow,
              reduceMotion: Boolean(localMirror.reduceMotion),
              hapticsEnabled:
                typeof localMirror.hapticsEnabled === 'boolean'
                  ? localMirror.hapticsEnabled
                  : prev.hapticsEnabled,
              newYear2027Effects:
                typeof localMirror.newYear2027Effects === 'boolean'
                  ? localMirror.newYear2027Effects
                  : prev.newYear2027Effects,
              highContrastBorders: Boolean(localMirror.highContrastBorders),
              motionEffects: normalizeMotionEffects(localMirror.motionEffects),
            }));
          }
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

  const [prefersLightSystem, setPrefersLightSystem] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: light)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => setPrefersLightSystem(e.matches);
    setPrefersLightSystem(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveTheme = useMemo(
    () => resolveEffectiveTheme(settings.theme, prefersLightSystem),
    [settings.theme, prefersLightSystem]
  );

  // Persist offline changes after hydration (+ instant mirror of UI Appearance preferences)
  useEffect(() => {
    if (!isHydrated) return;
    saveAppearanceToLocalStorage({
      theme: settings.theme,
      designTheme: settings.designTheme,
      colorPlate: settings.colorPlate,
      customAccentHex: settings.customAccentHex,
      surfaceEffect: settings.surfaceEffect,
      glassBlurPx: settings.glassBlurPx,
      glassOpacity: settings.glassOpacity,
      specularPreset: settings.specularPreset,
      cardStyle: settings.cardStyle,
      cardDensity: settings.cardDensity,
      fontScale: settings.fontScale,
      ambientGlow: settings.ambientGlow,
      reduceMotion: settings.reduceMotion,
      hapticsEnabled: settings.hapticsEnabled,
      newYear2027Effects: settings.newYear2027Effects,
      highContrastBorders: settings.highContrastBorders,
      motionEffects: settings.motionEffects,
    });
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

  // Apply iOS 26 Liquid Glass Theme, Accent Palette, Blur/Opacity, Specular Edge, Radius & Density
  useEffect(() => {
    const root = document.documentElement;
    const { plate, tokens, isCustom } = resolveAccentTokens(
      settings.colorPlate,
      settings.accent,
      settings.customAccentHex
    );
    const designTheme = resolveDesignTheme(settings.designTheme);
    const surfaceEffect = resolveSurfaceEffect(settings.surfaceEffect);
    const specularPreset = resolveSpecularPreset(settings.specularPreset);
    const cardStyle = normalizeCardStyle(settings.cardStyle);
    const cardDensity = normalizeCardDensity(settings.cardDensity);
    const fontScale = normalizeFontScale(settings.fontScale);

    const glass = computeGlassCssTokens({
      effectiveTheme,
      designTheme,
      glassBlurPx: settings.glassBlurPx,
      glassOpacity: settings.glassOpacity,
      specularPreset,
      surfaceEffect,
      highContrastBorders: settings.highContrastBorders,
    });
    const radii = getCardRadiusTokens(cardStyle);
    const density = getCardDensityTokens(cardDensity);

    root.dataset.theme = effectiveTheme;
    root.dataset.themeMode = settings.theme;
    root.dataset.designTheme = designTheme;
    root.dataset.accent = plate.accentAlias;
    root.dataset.colorPlate = isCustom ? 'custom' : plate.id;
    root.dataset.surfaceEffect = surfaceEffect;
    root.dataset.specularPreset = specularPreset;
    root.dataset.cardStyle = cardStyle;
    root.dataset.cardDensity = cardDensity;
    root.dataset.fontScale = fontScale;
    root.dataset.ambientGlow = settings.ambientGlow ? 'true' : 'false';
    root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
    root.dataset.highContrast = settings.highContrastBorders ? 'true' : 'false';
    setHapticsEnabled(settings.hapticsEnabled);

    root.style.setProperty('--accent-primary', tokens.primary);
    root.style.setProperty('--accent-secondary', tokens.secondary);
    root.style.setProperty(
      '--accent-soft',
      effectiveTheme === 'light' ? tokens.softLight : tokens.softDark
    );
    root.style.setProperty('--accent-rgb', tokens.rgbTuple);

    root.style.setProperty('--glass-blur', `${glass.blurPx}px`);
    root.style.setProperty('--glass-surface-alpha', String(glass.surfaceAlpha));
    root.style.setProperty('--glass-surface-strong-alpha', String(glass.surfaceStrongAlpha));
    root.style.setProperty('--glass-subsurface-alpha', String(glass.subsurfaceAlpha));
    root.style.setProperty('--glass-edge-tl', glass.edgeTopLeft);
    root.style.setProperty('--glass-edge-mid', glass.edgeMid);
    root.style.setProperty('--glass-edge-br', glass.edgeBottomRight);
    root.style.setProperty('--glass-top-refraction', glass.topRefraction);
    root.style.setProperty('--glass-ambient-shadow', glass.ambientShadow);
    root.style.setProperty('--glass-dock-bg', glass.dockBg);

    root.style.setProperty('--card-radius', `${radii.cardRadiusPx}px`);
    root.style.setProperty('--card-radius-hero', `${radii.heroRadiusPx}px`);
    root.style.setProperty('--card-radius-inner', `${radii.innerRadiusPx}px`);
    root.style.setProperty('--card-padding', `${density.cardPadPx}px`);
    root.style.setProperty('--bento-gap', `${density.gridGapPx}px`);

    if (effectiveTheme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        designTheme === 'snow_animated'
          ? effectiveTheme === 'light'
            ? '#DCEBFF'
            : '#061222'
          : effectiveTheme === 'light'
          ? '#EFF4FC'
          : '#000000'
      );
    }
  }, [
    effectiveTheme,
    settings.theme,
    settings.designTheme,
    settings.accent,
    settings.colorPlate,
    settings.customAccentHex,
    settings.surfaceEffect,
    settings.glassBlurPx,
    settings.glassOpacity,
    settings.specularPreset,
    settings.cardStyle,
    settings.cardDensity,
    settings.fontScale,
    settings.ambientGlow,
    settings.reduceMotion,
    settings.highContrastBorders,
  ]);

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
    if (healthConnectSyncInFlightRef.current) {
      return {
        connected: Boolean(healthConnectSnapshot.lastSuccessfulSyncAt),
        message: 'Sync already in progress...',
      };
    }

    healthConnectSyncInFlightRef.current = true;
    const attemptIso = new Date().toISOString();
    setHealthConnectSnapshot((prev) => ({
      ...prev,
      syncing: true,
      lastSyncAttemptAt: attemptIso,
      lastError: null,
    }));

    try {
      const summary = await readHealthConnectVitals();
      const key = getTodayDateKey();
      let updatedMetrics: string[] = [];

      if (summary.connected) {
        setDays((prev) => {
          const existing = prev[key] ?? createEmptyDay(new Date());
          const merged = mergeHealthConnectDay(existing, summary, new Date());
          updatedMetrics = merged.updatedMetrics;
          return {
            ...prev,
            [key]: merged.nextDay,
          };
        });

        const safeWeight = sanitizeHealthConnectWeight(summary.weightKg);
        if (safeWeight !== null) {
          setProfile((prev) =>
            Math.abs(prev.weightKg - safeWeight) >= 0.2
              ? { ...prev, weightKg: safeWeight }
              : prev
          );
          updatedMetrics.push('Weight');
        }
      }

      const sourceName = summary.connected
        ? formatSourceAppName(summary.sourcePackage, summary.sourceAppName)
        : null;
      const syncErr =
        summary.errors && summary.errors.length > 0 ? summary.errors[0] : null;
      const statusMessage =
        summary.message ||
        (summary.connected
          ? updatedMetrics.length > 0
            ? `Updated ${updatedMetrics.join(', ')} from ${sourceName}.`
            : `Synced with ${sourceName}. Everything is up to date.`
          : summary.available
          ? 'No recent Health Connect records found for today.'
          : 'Requires Android APK with Google Health Connect.');

      setHealthConnectSnapshot({
        syncing: false,
        lastSyncAttemptAt: attemptIso,
        lastSuccessfulSyncAt: summary.connected ? attemptIso : null,
        lastError: syncErr,
        lastSourceName: sourceName,
        lastRecordCounts: summary.recordCounts ?? {},
        grantedPermissions: summary.grantedPermissions ?? [],
        missingPermissions: summary.missingPermissions ?? [],
        lastUpdatedMetrics: updatedMetrics,
        message: statusMessage,
      });

      await refreshDeviceAndPermissions();
      return {
        connected: summary.connected,
        message: statusMessage,
        updatedMetrics,
      };
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to sync with Health Connect.';
      setHealthConnectSnapshot((prev) => ({
        ...prev,
        syncing: false,
        lastError: errMsg,
        message: errMsg,
      }));
      await refreshDeviceAndPermissions();
      return { connected: false, message: errMsg };
    } finally {
      healthConnectSyncInFlightRef.current = false;
    }
  }, [healthConnectSnapshot.lastSuccessfulSyncAt, refreshDeviceAndPermissions]);

  const connectHealthConnect = useCallback(async () => {
    const res = await openHealthConnectPermissions();
    if (res.opened) {
      pendingHcPermissionReturnRef.current = true;
      window.setTimeout(() => {
        void refreshDeviceAndPermissions();
        void syncHealthConnect();
      }, 1500);
    }
    return res;
  }, [refreshDeviceAndPermissions, syncHealthConnect]);

  // Auto-refresh permissions and sync Health Connect when returning from Android Settings.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      void refreshDeviceAndPermissions();
      if (pendingHcPermissionReturnRef.current) {
        pendingHcPermissionReturnRef.current = false;
        void syncHealthConnect();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [refreshDeviceAndPermissions, syncHealthConnect]);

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
        const pointTimestamp = Date.now();
        const nextCoord = { lat, lng: lon, timestampMs: pointTimestamp };
        lastGpsCoordRef.current = { lat, lon };
        setLiveWorkout((prev) => {
          if (!prev || !prev.active || prev.paused) return prev;
          const nextDist = Math.round((prev.distanceKm + deltaKm) * 1000) / 1000;
          const paceMinPerKm =
            nextDist >= 0.03 ? prev.elapsedSeconds / 60 / nextDist : null;
          const trackMapRoute = isLiveMapGpsWorkout(prev.activityType);
          return {
            ...prev,
            distanceKm: nextDist,
            paceMinPerKm,
            gpsActive: true,
            gpsError: null,
            currentGpsPosition: trackMapRoute ? nextCoord : null,
            routePoints: trackMapRoute
              ? appendRoutePoint(prev.routePoints, nextCoord)
              : undefined,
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
        currentGpsPosition: null,
        routePoints: [],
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
      routePoints:
        isLiveMapGpsWorkout(active.activityType) &&
        active.routePoints &&
        active.routePoints.length > 0
          ? active.routePoints
          : undefined,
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
      const safeTitle =
        sanitizeBoundedText(input.title, 40) ||
        (input.type === 'gym' ? 'Gym Workout' : 'Yoga Session');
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
      const nextPhoto =
        partial.photoDataUrl !== undefined
          ? sanitizeImageSrc(partial.photoDataUrl)
          : prev.photoDataUrl;
      const merged = { ...prev, ...partial, photoDataUrl: nextPhoto };
      if (typeof partial.name === 'string') {
        const boundedName = partial.name.slice(0, 36);
        merged.name = boundedName;
        const { firstName, initials } = computeInitials(boundedName);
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
    setSettings((prev) => ({ ...prev, theme: resolveThemeMode(theme) }));
  }, []);

  const updateDesignTheme = useCallback((designTheme: DesignThemeMode) => {
    setSettings((prev) => ({ ...prev, designTheme: resolveDesignTheme(designTheme) }));
  }, []);

  const updateAccent = useCallback((accent: AccentTheme) => {
    setSettings((prev) => ({
      ...prev,
      accent,
      colorPlate: resolvePlateIdFromAccent(accent),
      customAccentHex: null,
    }));
  }, []);

  const updateColorPlate = useCallback((colorPlate: ColorPlateId) => {
    const plate = resolveColorPlate(colorPlate);
    setSettings((prev) => ({
      ...prev,
      colorPlate: plate.id,
      accent: plate.accentAlias,
      customAccentHex: null,
    }));
  }, []);

  const updateCustomAccentHex = useCallback((hex: string | null) => {
    const normalized = normalizeHexColor(hex);
    setSettings((prev) => ({
      ...prev,
      customAccentHex: normalized,
    }));
  }, []);

  const updateSurfaceEffect = useCallback((surfaceEffect: SurfaceEffectMode) => {
    setSettings((prev) => ({
      ...prev,
      surfaceEffect: resolveSurfaceEffect(surfaceEffect),
    }));
  }, []);

  const updateGlassBlur = useCallback((blurPx: number) => {
    setSettings((prev) => ({
      ...prev,
      glassBlurPx: clampGlassBlurPx(blurPx),
    }));
  }, []);

  const updateGlassOpacity = useCallback((opacityPct: number) => {
    setSettings((prev) => ({
      ...prev,
      glassOpacity: clampGlassOpacity(opacityPct),
    }));
  }, []);

  const updateSpecularPreset = useCallback((specularPreset: SpecularPreset) => {
    const resolved = resolveSpecularPreset(specularPreset);
    const config = getSpecularPresetConfig(resolved);
    setSettings((prev) => ({
      ...prev,
      specularPreset: resolved,
      glassBlurPx: config.defaultBlurPx,
      glassOpacity: config.defaultOpacityPct,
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
    setSettings((prev) => ({ ...prev, cardStyle: normalizeCardStyle(cardStyle) }));
  }, []);

  const updateCardDensity = useCallback((cardDensity: CardDensityMode) => {
    setSettings((prev) => ({ ...prev, cardDensity: normalizeCardDensity(cardDensity) }));
  }, []);

  const updateFontScale = useCallback((fontScale: FontScaleMode) => {
    setSettings((prev) => ({ ...prev, fontScale: normalizeFontScale(fontScale) }));
  }, []);

  const toggleAmbientGlow = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, ambientGlow: enabled }));
  }, []);

  const toggleReduceMotion = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, reduceMotion: enabled }));
  }, []);

  const toggleHapticsEnabled = useCallback((enabled: boolean) => {
    setHapticsEnabled(enabled);
    setSettings((prev) => ({ ...prev, hapticsEnabled: enabled }));
    if (enabled) {
      void triggerLightHaptic();
    }
  }, []);

  const toggleNewYear2027Effects = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, newYear2027Effects: enabled }));
    void triggerLightHaptic();
  }, []);

  const toggleHighContrastBorders = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, highContrastBorders: enabled }));
  }, []);

  const resetAppearanceDefaults = useCallback(() => {
    setHapticsEnabled(DEFAULT_APPEARANCE_PREFERENCES.hapticsEnabled);
    setSettings((prev) => ({
      ...prev,
      theme: DEFAULT_APPEARANCE_PREFERENCES.theme,
      designTheme: DEFAULT_APPEARANCE_PREFERENCES.designTheme,
      accent: 'blue',
      colorPlate: DEFAULT_APPEARANCE_PREFERENCES.colorPlate,
      customAccentHex: null,
      surfaceEffect: DEFAULT_APPEARANCE_PREFERENCES.surfaceEffect,
      glassBlurPx: DEFAULT_APPEARANCE_PREFERENCES.glassBlurPx,
      glassOpacity: DEFAULT_APPEARANCE_PREFERENCES.glassOpacity,
      specularPreset: DEFAULT_APPEARANCE_PREFERENCES.specularPreset,
      cardStyle: DEFAULT_APPEARANCE_PREFERENCES.cardStyle,
      cardDensity: DEFAULT_APPEARANCE_PREFERENCES.cardDensity,
      fontScale: DEFAULT_APPEARANCE_PREFERENCES.fontScale,
      ambientGlow: DEFAULT_APPEARANCE_PREFERENCES.ambientGlow,
      reduceMotion: DEFAULT_APPEARANCE_PREFERENCES.reduceMotion,
      hapticsEnabled: DEFAULT_APPEARANCE_PREFERENCES.hapticsEnabled,
      newYear2027Effects: DEFAULT_APPEARANCE_PREFERENCES.newYear2027Effects,
      highContrastBorders: DEFAULT_APPEARANCE_PREFERENCES.highContrastBorders,
      motionEffects: { ...DEFAULT_APPEARANCE_PREFERENCES.motionEffects },
      homeCards: DEFAULT_HOME_CARDS,
    }));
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

  const reorderHomeCardsTo = useCallback((fromId: HomeCardId, toId: HomeCardId) => {
    setSettings((prev) => {
      const next = reorderHomeCards(prev.homeCards, fromId, toId);
      if (next === prev.homeCards) return prev;
      return { ...prev, homeCards: next };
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
        let activeTheme: ResolvedThemeMode = effectiveTheme;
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
      effectiveTheme,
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
    await saveGuestModeAccepted(false);
    setGuestModeAccepted(false);
    setCloudError(null);
    setLastCloudSyncAt(null);
  }, []);

  const continueWithoutGoogle = useCallback(() => {
    setCloudError(null);
    setGuestModeAccepted(true);
    void saveGuestModeAccepted(true);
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
        theme: effectiveTheme,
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
    effectiveTheme,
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
      setGuestModeAccepted(true);
      void saveGuestModeAccepted(true);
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
      if (parsed.profile) {
        const cleanName = sanitizeBoundedText(parsed.profile.name, 36) || DEFAULT_PROFILE.name;
        const { firstName, initials } = computeInitials(cleanName);
        setProfile({
          ...DEFAULT_PROFILE,
          ...parsed.profile,
          name: cleanName,
          firstName,
          initials,
          photoDataUrl: sanitizeImageSrc(parsed.profile.photoDataUrl),
        });
      }
      if (parsed.targets) setTargets({ ...DEFAULT_TARGETS, ...parsed.targets });
      if (parsed.settings) {
        const resolvedPlate = resolveColorPlate(
          parsed.settings.colorPlate,
          parsed.settings.accent
        );
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed.settings,
          theme: resolveThemeMode(parsed.settings.theme),
          designTheme: resolveDesignTheme(parsed.settings.designTheme),
          accent: resolvedPlate.accentAlias,
          colorPlate: resolvedPlate.id,
          customAccentHex: normalizeHexColor(parsed.settings.customAccentHex),
          surfaceEffect: resolveSurfaceEffect(parsed.settings.surfaceEffect),
          glassBlurPx: clampGlassBlurPx(parsed.settings.glassBlurPx),
          glassOpacity: clampGlassOpacity(parsed.settings.glassOpacity),
          specularPreset: resolveSpecularPreset(parsed.settings.specularPreset),
          cardStyle: normalizeCardStyle(parsed.settings.cardStyle),
          cardDensity: normalizeCardDensity(parsed.settings.cardDensity),
          fontScale: normalizeFontScale(parsed.settings.fontScale),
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
    setGuestModeAccepted(false);
    setActiveTabRaw('home');
    setActiveSheetRaw(null);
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

  const tabNavValue = useMemo<TabNavContextValue>(
    () => ({ activeTab, setActiveTab }),
    [activeTab, setActiveTab]
  );

  const value = useMemo<HealthContextValue>(
    () => ({
      isHydrated,
      hasCompletedSetup,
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
      effectiveTheme,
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
      healthConnectSnapshot,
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
      updateDesignTheme,
      updateAccent,
      updateColorPlate,
      updateCustomAccentHex,
      updateSurfaceEffect,
      updateGlassBlur,
      updateGlassOpacity,
      updateSpecularPreset,
      updateMotionEffects,
      applyMotionPreset,
      updateCardStyle,
      updateCardDensity,
      updateFontScale,
      toggleAmbientGlow,
      toggleReduceMotion,
      toggleHapticsEnabled,
      toggleNewYear2027Effects,
      toggleHighContrastBorders,
      resetAppearanceDefaults,
      updateQuickWaterMl,
      updateWeekStart,
      toggleHomeCard,
      moveHomeCard,
      reorderHomeCardsTo,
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
      effectiveTheme,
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
      healthConnectSnapshot,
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
      updateDesignTheme,
      updateAccent,
      updateColorPlate,
      updateCustomAccentHex,
      updateSurfaceEffect,
      updateGlassBlur,
      updateGlassOpacity,
      updateSpecularPreset,
      updateMotionEffects,
      applyMotionPreset,
      updateCardStyle,
      updateCardDensity,
      updateFontScale,
      toggleAmbientGlow,
      toggleReduceMotion,
      toggleHapticsEnabled,
      toggleNewYear2027Effects,
      toggleHighContrastBorders,
      resetAppearanceDefaults,
      updateQuickWaterMl,
      updateWeekStart,
      toggleHomeCard,
      moveHomeCard,
      reorderHomeCardsTo,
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

  return (
    <TabNavContext.Provider value={tabNavValue}>
      <HealthContext.Provider value={value}>{children}</HealthContext.Provider>
    </TabNavContext.Provider>
  );
}

export function useActiveTab() {
  const ctx = useContext(TabNavContext);
  if (!ctx) throw new Error('useActiveTab must be used inside HealthProvider');
  return ctx;
}

export function useHealth() {
  const ctx = useContext(HealthContext);
  if (!ctx) throw new Error('useHealth must be used inside HealthProvider');
  return ctx;
}
