export type AppTab = 'home' | 'activity' | 'insights' | 'profile';

export type AccentTone = 'primary' | 'secondary' | 'tertiary' | 'success';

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
  calories: number;
  icon: string;
  tone: AccentTone;
  isCustom?: boolean;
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
  hrvMs: number;
  restingHr: number;
  baseActiveMins: number;
  baseReadiness: number;
  strainLabel: string;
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
