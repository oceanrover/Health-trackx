export type AppTab = 'home' | 'activity' | 'insights' | 'profile';

export type DetailSheetType =
  | 'steps'
  | 'sleep'
  | 'heart_body'
  | 'water'
  | 'nutrition'
  | 'achievements'
  | 'reports'
  | 'permissions'
  | 'google_health'
  | 'customize_home'
  | null;

export type AccentTone = 'primary' | 'secondary' | 'tertiary' | 'success';

export type StepSource =
  | 'hardware_step_counter'
  | 'hardware_accelerometer'
  | 'web_motion'
  | 'health_connect'
  | 'none';

export type SensorPermissionState =
  | 'idle'
  | 'needs_permission'
  | 'listening'
  | 'unavailable'
  | 'denied';

export type ThemeMode = 'dark' | 'amoled' | 'light' | 'auto';
export type ResolvedThemeMode = 'dark' | 'amoled' | 'light';
export type DesignThemeMode = 'liquid_glass' | 'snow_animated';
export type AccentTheme = 'blue' | 'green' | 'purple' | 'coral' | 'teal' | 'amber';
export type ColorPlateId =
  | 'ocean_sky'
  | 'emerald_mint'
  | 'violet_rose'
  | 'sunset_coral'
  | 'lagoon_teal'
  | 'cobalt_gold'
  | 'berry_plum'
  | 'crimson_ember'
  | 'monochrome_titanium';
export type SurfaceEffectMode =
  | 'liquid_glass'
  | 'pure_water'
  | 'heavy_frost'
  | 'crystal_clear'
  | 'satin_matte'
  | 'aqua_mirror';
export type SpecularPreset = 'subtle' | 'liquid_glass' | 'crystal';
export type MotionPresetMode = 'fluid' | 'bouncy' | 'crisp';

export interface MotionEffectsConfig {
  bounce: boolean;
  stretch: boolean;
  jiggle: boolean;
  ripple: boolean;
}

export type CardStyleMode = 'pillowy' | 'balanced' | 'compact';
export type CardDensityMode = 'compact' | 'standard' | 'spacious';
export type FontScaleMode = 'compact' | 'standard' | 'large';
export type HomeCardId =
  | 'steps_hero'
  | 'activity'
  | 'water'
  | 'sleep'
  | 'heart_rate'
  | 'google_health'
  | 'nutrition'
  | 'intersection'
  | 'weekly_chart';

export interface HomeCardConfig {
  id: HomeCardId;
  label: string;
  visible: boolean;
}

export type GenderOption = 'female' | 'male' | 'other' | 'prefer_not_to_say';

export interface UnitPreferences {
  distance: 'km' | 'mi';
  weight: 'kg' | 'lb';
  water: 'ml' | 'oz';
}

export interface NotificationSettings {
  waterEnabled: boolean;
  waterIntervalHours: number;
  bedtimeEnabled: boolean;
  bedtimeTime: string; // HH:mm
  inactivityEnabled: boolean;
}

export interface DailyTargets {
  steps: number;
  waterMl: number;
  sleepHrs: number;
  calories: number;
  proteinG: number;
}

export type WorkoutType = 'walk' | 'run' | 'cycle' | 'gym' | 'yoga';

export interface RouteCoordinate {
  lat: number;
  lng: number;
  timestampMs?: number;
}

export interface WorkoutEntry {
  id: string;
  dateKey: string;
  type: WorkoutType;
  title: string;
  timeLabel: string;
  durationMin: number;
  distanceKm?: number;
  paceMinPerKm?: number;
  calories?: number;
  stepsCount?: number;
  icon: string;
  tone: AccentTone;
  source: 'gps_sensor' | 'manual';
  routePoints?: RouteCoordinate[];
}

export interface WeightEntry {
  id: string;
  dateKey: string;
  weightKg: number;
  timestampMs: number;
}

export interface DailyLog {
  dateKey: string;
  dayLetter: string;
  dayShort: string;
  dayNumber: number;
  fullDateLabel: string;
  waterMl: number;
  stepsCount: number;
  hourlySteps: Record<string, number>;
  sleepMins: number;
  sleepSource: 'screen_usage' | 'health_connect' | 'manual' | 'none';
  bedtimeLabel?: string;
  wakeLabel?: string;
  calories: number;
  proteinG: number;
  heartRateBpm: number | null;
  restingHeartRateBpm?: number | null;
  hrvMs: number | null;
  spo2Pct: number | null;
  wearableDeviceName: string | null;
  lastWearableSyncAt: string | null;
  sensorActiveSeconds: number;
  sensorDistanceKm: number;
  hcActiveCaloriesKcal?: number | null;
  stepSource: StepSource;
  workouts: WorkoutEntry[];
}

export interface UndoToastItem {
  id: number;
  message: string;
}

export interface UserProfile {
  name: string;
  firstName: string;
  initials: string;
  photoDataUrl: string | null;
  heightCm: number;
  weightKg: number;
  age: number;
  gender: GenderOption;
}

export interface AppSettings {
  units: UnitPreferences;
  theme: ThemeMode;
  designTheme: DesignThemeMode;
  accent: AccentTheme;
  colorPlate: ColorPlateId;
  customAccentHex: string | null;
  surfaceEffect: SurfaceEffectMode;
  glassBlurPx: number;
  glassOpacity: number;
  specularPreset: SpecularPreset;
  motionEffects: MotionEffectsConfig;
  cardStyle: CardStyleMode;
  cardDensity: CardDensityMode;
  fontScale: FontScaleMode;
  ambientGlow: boolean;
  reduceMotion: boolean;
  hapticsEnabled: boolean;
  newYear2027Effects: boolean;
  highContrastBorders: boolean;
  quickWaterMl: 150 | 250 | 330 | 500;
  weekStart: 'mon' | 'sun';
  homeCards: HomeCardConfig[];
  notifications: NotificationSettings;
  backgroundStepService: boolean;
  autoCloudSync: boolean;
}

export interface PersistedHealthData {
  hasCompletedSetup: boolean;
  profile: UserProfile;
  targets: DailyTargets;
  settings: AppSettings;
  days: Record<string, DailyLog>;
  weightHistory: WeightEntry[];
  unlockedBadges: string[];
}

export interface LiveWorkoutSession {
  active: boolean;
  paused: boolean;
  activityType: WorkoutType;
  startedAtMs: number;
  accumulatedMs: number;
  elapsedSeconds: number;
  distanceKm: number;
  stepsDelta: number;
  paceMinPerKm: number | null;
  gpsActive: boolean;
  gpsError: string | null;
  currentGpsPosition?: RouteCoordinate | null;
  routePoints?: RouteCoordinate[];
}

export interface DeviceBatterySnapshot {
  model: string;
  manufacturer: string;
  operatingSystem: string;
  osVersion: string;
  batteryLevelPct: number | null;
  isCharging: boolean | null;
}

export interface PermissionMatrix {
  activityRecognition: 'granted' | 'denied' | 'prompt' | 'unavailable';
  location: 'granted' | 'denied' | 'prompt' | 'unavailable';
  notifications: 'granted' | 'denied' | 'prompt' | 'unavailable';
  healthConnect: 'granted' | 'not_connected' | 'unavailable';
  backgroundServiceRunning: boolean;
}
