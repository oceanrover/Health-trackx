export type AppTab = 'home' | 'activity' | 'insights' | 'profile';

export type AccentTone = 'primary' | 'secondary' | 'tertiary' | 'success';

export type StepSource =
  | 'hardware_step_counter'
  | 'hardware_accelerometer'
  | 'web_motion'
  | 'none';

export type SensorPermissionState =
  | 'idle'
  | 'needs_permission'
  | 'listening'
  | 'unavailable'
  | 'denied';

export interface DailyTargets {
  steps: number;
  waterMl: number;
  sleepHrs: number;
  calories: number;
  proteinG: number;
}

export interface WorkoutEntry {
  id: string;
  dateKey: string;
  title: string;
  timeLabel: string;
  durationMin: number;
  distanceKm?: number;
  calories?: number;
  stepsCount?: number;
  icon: string;
  tone: AccentTone;
  source: 'sensor' | 'manual';
}

export interface DailyLog {
  dateKey: string;
  dayLetter: string;
  dayShort: string;
  dayNumber: number;
  fullDateLabel: string;
  waterMl: number;
  stepsCount: number;
  sleepMins: number;
  calories: number;
  proteinG: number;
  hrvMs: number | null;
  restingHr: number | null;
  lastHrMeasuredAt: string | null;
  sensorActiveSeconds: number;
  sensorDistanceKm: number;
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
  device: string;
}

export interface PersistedHealthData {
  hasCompletedSetup: boolean;
  profile: UserProfile;
  targets: DailyTargets;
  days: Record<string, DailyLog>;
}

export interface LiveWorkoutSession {
  active: boolean;
  activityType: 'walk' | 'run' | 'cycle';
  startedAtMs: number;
  elapsedSeconds: number;
  distanceKm: number;
  stepsDelta: number;
  gpsActive: boolean;
  gpsError: string | null;
}
