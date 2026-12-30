export interface BadgeDefinition {
  id: string;
  title: string;
  shortTitle: string;
  desc: string;
  icon: string;
  color: string;
  points: number;
}

export const BADGE_CATALOG: readonly BadgeDefinition[] = [
  {
    id: 'steps_first_5k',
    title: 'First 5,000 Steps',
    shortTitle: '5K Steps',
    desc: 'Reach 5,000 real hardware steps in a day',
    icon: 'directions_walk',
    color: '#66DA8E',
    points: 120,
  },
  {
    id: 'steps_goal',
    title: 'Daily Step Goal',
    shortTitle: 'Step Goal',
    desc: 'Complete 100% of your daily step target',
    icon: 'military_tech',
    color: '#70C2FF',
    points: 200,
  },
  {
    id: 'water_goal',
    title: 'Hydration Master',
    shortTitle: 'Hydration',
    desc: 'Hit your full daily water goal',
    icon: 'water_drop',
    color: '#38BDF8',
    points: 150,
  },
  {
    id: 'sleep_goal',
    title: 'Restorative Night',
    shortTitle: 'Deep Sleep',
    desc: 'Log sleep meeting your nightly goal',
    icon: 'bedtime',
    color: '#A78BFA',
    points: 160,
  },
  {
    id: 'workout_first',
    title: 'First Session',
    shortTitle: 'Session',
    desc: 'Complete and save a workout session',
    icon: 'fitness_center',
    color: '#EC9A6A',
    points: 170,
  },
  {
    id: 'streak_3',
    title: '3-Day Active Streak',
    shortTitle: '3D Streak',
    desc: 'Stay active 3 days in a row',
    icon: 'local_fire_department',
    color: '#F5C451',
    points: 200,
  },
];

export interface ProfileScoreInput {
  unlockedBadges: string[];
  streakDays: number;
  bestStepsCount: number;
  todayReadiness: number | null;
  totalWorkouts: number;
}

export interface ProfileScoreSummary {
  score: number;
  level: number;
  tier: 'Starter' | 'Rising' | 'Steady' | 'Strong' | 'Peak';
  levelProgress: number; // 0..1 within current level (200 pts per level)
  pointsToNextLevel: number;
  unlockedCount: number;
  totalBadges: number;
  medalPoints: number;
  activityPoints: number;
}

const POINTS_PER_LEVEL = 200;

export function computeProfileScoreSummary(input: ProfileScoreInput): ProfileScoreSummary {
  const uniqueEarned = new Set(input.unlockedBadges);
  let unlockedCount = 0;
  let medalPoints = 0;

  for (const badge of BADGE_CATALOG) {
    if (uniqueEarned.has(badge.id)) {
      unlockedCount += 1;
      medalPoints += badge.points;
    }
  }

  const safeStreak = Math.max(0, Math.floor(input.streakDays || 0));
  const safeBestSteps = Math.max(0, Math.floor(input.bestStepsCount || 0));
  const safeWorkouts = Math.max(0, Math.floor(input.totalWorkouts || 0));
  const safeReadiness =
    input.todayReadiness !== null && Number.isFinite(input.todayReadiness)
      ? Math.max(0, Math.min(100, Math.round(input.todayReadiness)))
      : 0;

  const streakBonus = Math.min(350, safeStreak * 35);
  const stepsBonus = Math.min(250, Math.floor(safeBestSteps / 500) * 10);
  const workoutBonus = Math.min(200, safeWorkouts * 25);
  const readinessBonus = Math.round(safeReadiness * 1.0);

  const activityPoints = streakBonus + stepsBonus + workoutBonus + readinessBonus;
  const score = medalPoints + activityPoints;

  const level = Math.floor(score / POINTS_PER_LEVEL) + 1;
  const remainder = score % POINTS_PER_LEVEL;
  const levelProgress = Math.max(0, Math.min(1, remainder / POINTS_PER_LEVEL));
  const pointsToNextLevel = POINTS_PER_LEVEL - remainder;

  const tier: ProfileScoreSummary['tier'] =
    score >= 1200
      ? 'Peak'
      : score >= 800
      ? 'Strong'
      : score >= 450
      ? 'Steady'
      : score >= 150
      ? 'Rising'
      : 'Starter';

  return {
    score,
    level,
    tier,
    levelProgress,
    pointsToNextLevel,
    unlockedCount,
    totalBadges: BADGE_CATALOG.length,
    medalPoints,
    activityPoints,
  };
}
