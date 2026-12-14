export interface SemiCircleRingSpec {
  id: 'steps' | 'kcal' | 'active';
  label: string;
  value: number;
  target: number;
  unit: string;
  formattedValue: string;
  formattedTarget: string;
  ratio: number;
  pct: number;
  /** Minimum visible arc fraction when value is 0 so liquid palette remains readable */
  visualRatio: number;
  radius: number;
  arcLength: number;
  strokeDashoffset: number;
  pathD: string;
  tipX: number;
  tipY: number;
  colorStart: string;
  colorEnd: string;
  trackTint: string;
}

export interface ActivityRingInput {
  steps: number;
  stepsTarget: number;
  caloriesKcal: number;
  caloriesTarget?: number;
  activeMinutes: number;
  activeTarget?: number;
  isLightTheme?: boolean;
}

export const SEMI_RING_VIEWBOX_WIDTH = 264;
export const SEMI_RING_VIEWBOX_HEIGHT = 152;
export const SEMI_RING_CX = 132;
export const SEMI_RING_CY = 134;
export const SEMI_RING_STROKE_WIDTH = 14;

/**
 * Computes an SVG top-half semicircle path from left (cx - r, cy)
 * clockwise over the apex (cx, cy - r) to right (cx + r, cy).
 */
export function buildSemiCirclePath(cx: number, cy: number, radius: number): string {
  const startX = cx - radius;
  const endX = cx + radius;
  return `M ${startX} ${cy} A ${radius} ${radius} 0 0 1 ${endX} ${cy}`;
}

/**
 * Returns the (x, y) endpoint along a top-half semicircle for visualRatio in [0, 1].
 * 0 -> left base (cx - r, cy), 0.5 -> top apex (cx, cy - r), 1 -> right base (cx + r, cy).
 */
export function computeSemiCircleTip(
  cx: number,
  cy: number,
  radius: number,
  visualRatio: number
): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, visualRatio));
  const theta = Math.PI * (1 - clamped);
  return {
    x: Number((cx + radius * Math.cos(theta)).toFixed(2)),
    y: Number((cy - radius * Math.sin(theta)).toFixed(2)),
  };
}

export function deriveCaloriesTarget(stepsTarget: number): number {
  const safeSteps = Math.max(1000, stepsTarget || 10000);
  return Math.max(250, Math.round(safeSteps * 0.045));
}

export function buildActivitySemiRings(input: ActivityRingInput): SemiCircleRingSpec[] {
  const safeStepsTarget = Math.max(1, input.stepsTarget || 10000);
  const safeCaloriesTarget = Math.max(1, input.caloriesTarget ?? deriveCaloriesTarget(safeStepsTarget));
  const safeActiveTarget = Math.max(1, input.activeTarget ?? 45);

  const isLight = Boolean(input.isLightTheme);

  const metrics = [
    {
      id: 'steps' as const,
      label: 'Steps',
      value: Math.max(0, input.steps),
      target: safeStepsTarget,
      unit: 'steps',
      formattedValue: Math.max(0, input.steps).toLocaleString(),
      formattedTarget: safeStepsTarget.toLocaleString(),
      radius: 112,
      colorStart: isLight ? '#006CE6' : '#0A84FF',
      colorEnd: isLight ? '#0EA5E9' : '#38BDF8',
      trackTint: isLight ? 'rgba(10, 132, 255, 0.14)' : 'rgba(56, 189, 248, 0.14)',
    },
    {
      id: 'kcal' as const,
      label: 'Burned',
      value: Math.max(0, input.caloriesKcal),
      target: safeCaloriesTarget,
      unit: 'kcal',
      formattedValue: `${Math.max(0, input.caloriesKcal).toLocaleString()} kcal`,
      formattedTarget: `${safeCaloriesTarget.toLocaleString()} kcal`,
      radius: 90,
      colorStart: isLight ? '#E11D48' : '#FF3B5C',
      colorEnd: isLight ? '#F97316' : '#FF7E5F',
      trackTint: isLight ? 'rgba(225, 29, 72, 0.13)' : 'rgba(255, 59, 92, 0.14)',
    },
    {
      id: 'active' as const,
      label: 'Active',
      value: Math.max(0, input.activeMinutes),
      target: safeActiveTarget,
      unit: 'min',
      formattedValue: `${Math.max(0, input.activeMinutes)} min`,
      formattedTarget: `${safeActiveTarget} min`,
      radius: 68,
      colorStart: isLight ? '#059669' : '#1EC977',
      colorEnd: isLight ? '#10B981' : '#4ADE80',
      trackTint: isLight ? 'rgba(5, 150, 105, 0.13)' : 'rgba(30, 201, 119, 0.14)',
    },
  ];

  return metrics.map((m) => {
    const ratio = Math.max(0, Math.min(1, m.value / m.target));
    const pct = Math.round(ratio * 100);
    // Keep a subtle circular liquid droplet visible at 0 so the 3 liquid hues are always legible.
    const visualRatio = m.value > 0 ? Math.max(0.035, ratio) : 0.003;
    const arcLength = Number((Math.PI * m.radius).toFixed(2));
    const strokeDashoffset = Number((arcLength * (1 - visualRatio)).toFixed(2));
    const pathD = buildSemiCirclePath(SEMI_RING_CX, SEMI_RING_CY, m.radius);
    const tip = computeSemiCircleTip(SEMI_RING_CX, SEMI_RING_CY, m.radius, visualRatio);

    return {
      ...m,
      ratio,
      pct,
      visualRatio,
      arcLength,
      strokeDashoffset,
      pathD,
      tipX: tip.x,
      tipY: tip.y,
    };
  });
}
