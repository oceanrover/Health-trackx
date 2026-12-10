import type { DailyLog, DailyTargets, GenderOption, UnitPreferences } from '../types/health';

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

export function buildDayMeta(date: Date): Pick<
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

export function getRecentDateEntries(count: number): { dateKey: string; date: Date }[] {
  const out: { dateKey: string; date: Date }[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  for (let offset = count - 1; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    out.push({ dateKey: formatLocalDateKey(d), date: d });
  }
  return out;
}

export function estimateStrideMeters(heightCm: number, gender: GenderOption): number {
  const safeHeight = Math.min(230, Math.max(120, heightCm || 170));
  const multiplier = gender === 'male' ? 0.415 : gender === 'female' ? 0.413 : 0.414;
  return (safeHeight / 100) * multiplier;
}

export function calculateStepDistanceKm(
  steps: number,
  heightCm: number,
  gender: GenderOption
): number {
  if (steps <= 0) return 0;
  const strideM = estimateStrideMeters(heightCm, gender);
  return Math.round(((steps * strideM) / 1000) * 100) / 100;
}

export function calculateStepCaloriesKcal(
  steps: number,
  weightKg: number,
  heightCm: number,
  age: number,
  gender: GenderOption
): number {
  if (steps <= 0) return 0;
  const distKm = calculateStepDistanceKm(steps, heightCm, gender);
  const safeWeight = Math.min(250, Math.max(35, weightKg || 68));
  const safeAge = Math.min(100, Math.max(12, age || 28));
  // Walking net + gross biomechanical cost (~0.62 kcal per kg per km, gently modulated by age efficiency)
  const ageFactor = Math.max(0.88, Math.min(1.06, 1.03 - (safeAge - 25) * 0.002));
  return Math.round(distKm * safeWeight * 0.62 * ageFactor);
}

export function calculateBmi(weightKg: number, heightCm: number): {
  value: number;
  category: 'Underweight' | 'Healthy' | 'Overweight' | 'Obese';
} {
  const heightM = Math.max(1.0, (heightCm || 170) / 100);
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  if (bmi < 18.5) return { value: bmi, category: 'Underweight' };
  if (bmi < 25) return { value: bmi, category: 'Healthy' };
  if (bmi < 30) return { value: bmi, category: 'Overweight' };
  return { value: bmi, category: 'Obese' };
}

export function formatDistance(km: number, units: UnitPreferences['distance']): string {
  if (units === 'mi') {
    return `${(km * 0.621371).toFixed(2)} mi`;
  }
  return `${km.toFixed(2)} km`;
}

export function formatPace(
  paceMinPerKm: number | null,
  units: UnitPreferences['distance']
): string {
  if (paceMinPerKm === null || !Number.isFinite(paceMinPerKm) || paceMinPerKm <= 0) {
    return '--:--';
  }
  const pace = units === 'mi' ? paceMinPerKm / 0.621371 : paceMinPerKm;
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  const suffix = units === 'mi' ? '/mi' : '/km';
  return `${mins}:${String(secs % 60).padStart(2, '0')} ${suffix}`;
}

export function formatWater(ml: number, units: UnitPreferences['water']): string {
  if (units === 'oz') {
    return `${Math.round(ml * 0.033814)} oz`;
  }
  return `${ml.toLocaleString()} ml`;
}

export function formatWeight(kg: number, units: UnitPreferences['weight']): string {
  if (units === 'lb') {
    return `${(kg * 2.20462).toFixed(1)} lb`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function formatSleepMinutes(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function hasDayAnyData(day: DailyLog): boolean {
  return (
    day.stepsCount > 0 ||
    day.waterMl > 0 ||
    day.sleepMins > 0 ||
    day.calories > 0 ||
    day.heartRateBpm !== null ||
    day.sensorActiveSeconds > 0 ||
    day.workouts.length > 0
  );
}

export function computeDayReadiness(day: DailyLog, targets: DailyTargets): number | null {
  if (!hasDayAnyData(day)) return null;
  const stepRatio = Math.min(1, day.stepsCount / Math.max(1, targets.steps));
  const waterRatio = Math.min(1, day.waterMl / Math.max(1, targets.waterMl));
  const sleepRatio = Math.min(1, day.sleepMins / Math.max(1, targets.sleepHrs * 60));
  const activeMins =
    Math.floor(day.sensorActiveSeconds / 60) +
    Math.round(day.stepsCount / 115) +
    day.workouts.reduce((sum, w) => sum + w.durationMin, 0);
  const activityRatio = Math.min(1, activeMins / 45);
  const hrBonus = day.hrvMs !== null ? Math.min(10, Math.round(day.hrvMs / 8)) : 0;
  const score = Math.round(
    stepRatio * 30 + waterRatio * 25 + sleepRatio * 25 + activityRatio * 10 + hrBonus
  );
  return Math.max(5, Math.min(100, score));
}

export function generateHealthCsv(days: DailyLog[], heightCm: number, weightKg: number, age: number, gender: GenderOption): string {
  const headers = [
    'Date',
    'Steps',
    'Distance_km',
    'Step_Calories_kcal',
    'Water_ml',
    'Sleep_min',
    'Intake_kcal',
    'Protein_g',
    'Heart_Rate_bpm',
    'HRV_ms',
    'SpO2_pct',
    'Workouts_Count',
  ];
  const rows = days.map((d) => {
    const dist = calculateStepDistanceKm(d.stepsCount, heightCm, gender);
    const kcal = calculateStepCaloriesKcal(d.stepsCount, weightKg, heightCm, age, gender);
    return [
      d.dateKey,
      d.stepsCount,
      dist.toFixed(2),
      kcal,
      d.waterMl,
      d.sleepMins,
      d.calories,
      d.proteinG,
      d.heartRateBpm ?? '',
      d.hrvMs ?? '',
      d.spo2Pct ?? '',
      d.workouts.length,
    ].join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export interface HealthIntersectionSummary {
  sampleDays: number;
  allThreeGoalsDays: number;
  sleepAndStepsGoodDays: number;
  hydrationAndActivityDays: number;
  avgStepsAfterGoodSleep: number | null;
  avgStepsAfterShortSleep: number | null;
}

export function computeHealthIntersections(
  days: DailyLog[],
  targets: DailyTargets
): HealthIntersectionSummary {
  const activeDays = days.filter((d) => hasDayAnyData(d));
  let allThreeGoalsDays = 0;
  let sleepAndStepsGoodDays = 0;
  let hydrationAndActivityDays = 0;

  const afterGoodSleep: number[] = [];
  const afterShortSleep: number[] = [];

  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const metSteps = d.stepsCount >= targets.steps;
    const metWater = d.waterMl >= targets.waterMl;
    const metSleep = d.sleepMins >= targets.sleepHrs * 60;
    const activeDay = d.stepsCount >= 3000 || d.workouts.length > 0;

    if (metSteps && metWater && metSleep) allThreeGoalsDays += 1;
    if (metSleep && metSteps) sleepAndStepsGoodDays += 1;
    if (metWater && activeDay) hydrationAndActivityDays += 1;

    if (i > 0) {
      const prevSleep = days[i - 1].sleepMins;
      if (prevSleep > 0 && d.stepsCount > 0) {
        if (prevSleep >= targets.sleepHrs * 60) {
          afterGoodSleep.push(d.stepsCount);
        } else {
          afterShortSleep.push(d.stepsCount);
        }
      }
    }
  }

  return {
    sampleDays: activeDays.length,
    allThreeGoalsDays,
    sleepAndStepsGoodDays,
    hydrationAndActivityDays,
    avgStepsAfterGoodSleep:
      afterGoodSleep.length > 0
        ? Math.round(
            afterGoodSleep.reduce((a, b) => a + b, 0) / afterGoodSleep.length
          )
        : null,
    avgStepsAfterShortSleep:
      afterShortSleep.length > 0
        ? Math.round(
            afterShortSleep.reduce((a, b) => a + b, 0) / afterShortSleep.length
          )
        : null,
  };
}

