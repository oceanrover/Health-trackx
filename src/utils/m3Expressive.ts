export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Generates an SVG sine-wave path string for Material 3 Expressive wavy progress indicators.
 */
export function buildWavyPath(
  width: number,
  height: number,
  wavelength = 24,
  amplitude = 3.2,
  phase = 0
): string {
  const safeW = Math.max(1, width);
  const cy = height / 2;
  const safeAmp = Math.max(0, Math.min(cy - 1, amplitude));
  const safeWave = Math.max(8, wavelength);
  const step = 3;
  const points: string[] = [];

  for (let x = 0; x <= safeW; x += step) {
    const y = cy + Math.sin(((x + phase) / safeWave) * Math.PI * 2) * safeAmp;
    points.push(`${x === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(2)}`);
  }

  if (safeW % step !== 0) {
    const y = cy + Math.sin(((safeW + phase) / safeWave) * Math.PI * 2) * safeAmp;
    points.push(`L${safeW.toFixed(1)},${y.toFixed(2)}`);
  }

  return points.join(' ');
}

/**
 * Generates a soft multi-lobed scalloped polygon SVG path (Material 3 Expressive badge container).
 */
export function buildScallopPath(
  size = 64,
  lobes = 10,
  depth = 0.085
): string {
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.48;
  const steps = Math.max(40, lobes * 8);
  const coords: string[] = [];

  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const r = outerR * (1 - depth + depth * Math.cos(theta * lobes));
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    coords.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }

  coords.push('Z');
  return coords.join(' ');
}
