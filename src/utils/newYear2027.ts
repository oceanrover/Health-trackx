import type { ResolvedThemeMode } from '../types/health';

export const NEW_YEAR_2027_EVENT = 'aether-new-year-burst';

export interface NewYearCountdownSnapshot {
  isNewYear: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
  title: string;
  subtitle: string;
}

export interface FireworkBurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  life: number;
  maxLife: number;
  decay: number;
  gravity: number;
  drag: number;
  twinklePhase: number;
  twinkleSpeed: number;
  isWillow: boolean;
}

export interface NewYearBurstEventDetail {
  x?: number;
  y?: number;
  salvoCount?: number;
}

export const NEW_YEAR_PALETTE_DARK: readonly string[] = [
  '#F5D08A', // champagne gold
  '#FFF7E6', // warm ivory
  '#E8B86D', // muted amber
  '#CBD5E1', // crisp silver
  '#66DA8E', // soft mint accent
  '#70C2FF', // soft sky accent
];

export const NEW_YEAR_PALETTE_LIGHT: readonly string[] = [
  '#D97706', // rich amber
  '#B45309', // deep gold
  '#0284C7', // crisp sky
  '#059669', // emerald accent
  '#64748B', // refined slate silver
  '#92400E', // warm bronze
];

export function getNewYearPalette(effectiveTheme: ResolvedThemeMode): readonly string[] {
  return effectiveTheme === 'light' ? NEW_YEAR_PALETTE_LIGHT : NEW_YEAR_PALETTE_DARK;
}

/**
 * Returns local midnight transitioning into 2027 (2027-01-01 00:00:00.000).
 */
export function getNewYear2027TargetDate(): Date {
  return new Date(2027, 0, 1, 0, 0, 0, 0);
}

/**
 * Returns true during the seasonal New Year 2027 window (Dec 28, 2026 – Jan 7, 2027).
 */
export function isNewYear2027Window(now: Date = new Date()): boolean {
  const start = new Date(2026, 11, 28, 0, 0, 0, 0).getTime();
  const end = new Date(2027, 0, 8, 0, 0, 0, 0).getTime();
  const ms = now.getTime();
  return Number.isFinite(ms) && ms >= start && ms < end;
}

export function formatCountdownUnit(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return String(safe).padStart(2, '0');
}

export function getNewYear2027Countdown(now: Date = new Date()): NewYearCountdownSnapshot {
  const targetMs = getNewYear2027TargetDate().getTime();
  const nowMs = now.getTime();
  const remainingMs = Math.max(0, targetMs - nowMs);

  if (remainingMs <= 0) {
    return {
      isNewYear: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalRemainingMs: 0,
      title: 'Happy New Year 2027',
      subtitle: 'Fresh goals, calm momentum.',
    };
  }

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isNewYear: false,
    days,
    hours,
    minutes,
    seconds,
    totalRemainingMs: remainingMs,
    title: 'New Year 2027',
    subtitle: days > 0 ? 'Counting down to midnight.' : 'Almost midnight — celebrate the start.',
  };
}

/**
 * Generates radial chrysanthemum + inner willow particles for a firework burst.
 */
export function computeFireworkBurstParticles(
  cx: number,
  cy: number,
  count: number,
  palette: readonly string[] = NEW_YEAR_PALETTE_DARK,
  rng: () => number = Math.random
): FireworkBurstParticle[] {
  const safeCount = Math.max(8, Math.min(96, Math.round(count)));
  const colors = palette.length > 0 ? palette : NEW_YEAR_PALETTE_DARK;
  const primaryColor = colors[Math.floor(rng() * colors.length) % colors.length];
  const secondaryColor = colors[Math.floor(rng() * colors.length) % colors.length];
  const ivoryColor = colors[1] ?? primaryColor;

  const particles: FireworkBurstParticle[] = [];
  const outerCount = Math.round(safeCount * 0.68);
  const innerCount = safeCount - outerCount;

  for (let i = 0; i < outerCount; i++) {
    const baseAngle = (i / Math.max(1, outerCount)) * Math.PI * 2;
    const angle = baseAngle + (rng() - 0.5) * 0.14;
    const speed = 115 + rng() * 95;
    const maxLife = 1.05 + rng() * 0.55;
    const color =
      i % 5 === 0 ? ivoryColor : rng() < 0.72 ? primaryColor : secondaryColor;

    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      radius: 1.5 + rng() * 1.4,
      life: maxLife,
      maxLife,
      decay: 1,
      gravity: 78 + rng() * 32,
      drag: 0.965,
      twinklePhase: rng() * Math.PI * 2,
      twinkleSpeed: 6 + rng() * 6,
      isWillow: false,
    });
  }

  for (let i = 0; i < innerCount; i++) {
    const angle = (i / Math.max(1, innerCount)) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const speed = 36 + rng() * 64;
    const maxLife = 1.25 + rng() * 0.6;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: rng() < 0.55 ? ivoryColor : primaryColor,
      radius: 1.1 + rng() * 1.1,
      life: maxLife,
      maxLife,
      decay: 1,
      gravity: 96 + rng() * 28,
      drag: 0.955,
      twinklePhase: rng() * Math.PI * 2,
      twinkleSpeed: 8 + rng() * 6,
      isWillow: true,
    });
  }

  return particles;
}

/**
 * Scales subtle floating champagne bokeh sparkles across mobile and desktop viewports.
 */
export function computeNewYearSparkleCount(width: number, height: number): number {
  const safeW = Number.isFinite(width) && width > 0 ? width : 390;
  const safeH = Number.isFinite(height) && height > 0 ? height : 844;
  return Math.max(16, Math.min(34, Math.round((safeW * safeH) / 19000)));
}

export function shouldAutoLaunchFirework(
  nowMs: number,
  nextLaunchAtMs: number,
  activeShellCount: number,
  maxShells: number = 3
): boolean {
  if (!Number.isFinite(nowMs) || !Number.isFinite(nextLaunchAtMs)) return false;
  return activeShellCount < maxShells && nowMs >= nextLaunchAtMs;
}

export function dispatchNewYearBurst(detail: NewYearBurstEventDetail = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<NewYearBurstEventDetail>(NEW_YEAR_2027_EVENT, { detail }));
}
