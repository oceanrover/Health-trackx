import React, { useEffect, useRef } from 'react';
import type { ResolvedThemeMode } from '../types/health';
import {
  NEW_YEAR_2027_EVENT,
  computeFireworkBurstParticles,
  computeNewYearSparkleCount,
  getNewYearPalette,
  shouldAutoLaunchFirework,
  type FireworkBurstParticle,
  type NewYearBurstEventDetail,
} from '../utils/newYear2027';

interface NewYear2027CanvasProps {
  effectiveTheme: ResolvedThemeMode;
  reduceMotion: boolean;
}

interface ChampagneSparkle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  twinklePhase: number;
  twinkleSpeed: number;
  baseAlpha: number;
  color: string;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  burstCount: number;
  trail: Array<{ x: number; y: number }>;
}

interface BurstFlash {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

function createSparkle(
  width: number,
  height: number,
  palette: readonly string[],
  randomY: boolean
): ChampagneSparkle {
  return {
    x: Math.random() * Math.max(1, width),
    y: randomY ? Math.random() * Math.max(1, height) : height + 12 + Math.random() * 28,
    radius: 0.9 + Math.random() * 1.9,
    speedY: 10 + Math.random() * 18,
    swayAmp: 10 + Math.random() * 18,
    swayFreq: 0.45 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleSpeed: 1.5 + Math.random() * 2.2,
    baseAlpha: 0.16 + Math.random() * 0.24,
    color: palette[Math.floor(Math.random() * Math.min(4, palette.length))],
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  color: string,
  alpha: number
) {
  const inner = outerRadius * 0.26;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerRadius : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const NewYear2027Canvas: React.FC<NewYear2027CanvasProps> = ({
  effectiveTheme,
  reduceMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ResolvedThemeMode>(effectiveTheme);
  const redrawStaticRef = useRef<(() => void) | null>(null);
  themeRef.current = effectiveTheme;

  useEffect(() => {
    if (reduceMotion && redrawStaticRef.current) {
      redrawStaticRef.current();
    }
  }, [effectiveTheme, reduceMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const drawStaticFrame = () => {
      const palette = getNewYearPalette(themeRef.current);
      const isLight = themeRef.current === 'light';
      ctx.clearRect(0, 0, width, height);

      // Gentle fixed golden sparkles near top corners
      const anchors = [
        { x: width * 0.14, y: height * 0.11, r: 5.5, a: isLight ? 0.42 : 0.55 },
        { x: width * 0.85, y: height * 0.14, r: 6.5, a: isLight ? 0.4 : 0.52 },
        { x: width * 0.72, y: height * 0.08, r: 3.8, a: isLight ? 0.34 : 0.45 },
        { x: width * 0.28, y: height * 0.19, r: 3.4, a: isLight ? 0.3 : 0.42 },
        { x: width * 0.91, y: height * 0.34, r: 4.0, a: isLight ? 0.26 : 0.34 },
        { x: width * 0.09, y: height * 0.38, r: 3.6, a: isLight ? 0.26 : 0.34 },
      ];
      anchors.forEach((pt, idx) => {
        drawFourPointStar(ctx, pt.x, pt.y, pt.r, palette[idx % palette.length], pt.a);
      });

      const dotCount = 12;
      for (let i = 0; i < dotCount; i++) {
        const px = ((i * 197) % 100) * 0.01 * width;
        const py = ((i * 83) % 62) * 0.01 * height;
        ctx.save();
        ctx.globalAlpha = isLight ? 0.16 : 0.24;
        ctx.fillStyle = palette[i % 3];
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    redrawStaticRef.current = drawStaticFrame;

    if (reduceMotion) {
      drawStaticFrame();
      const onResizeStatic = () => {
        resize();
        drawStaticFrame();
      };
      window.addEventListener('resize', onResizeStatic);
      return () => {
        window.removeEventListener('resize', onResizeStatic);
        redrawStaticRef.current = null;
      };
    }

    let palette = getNewYearPalette(themeRef.current);
    const sparkles: ChampagneSparkle[] = Array.from(
      { length: computeNewYearSparkleCount(width, height) },
      () => createSparkle(width, height, palette, true)
    );
    const rockets: FireworkRocket[] = [];
    const particles: FireworkBurstParticle[] = [];
    const flashes: BurstFlash[] = [];
    const pendingTimers: number[] = [];

    const spawnBurstAt = (cx: number, cy: number, count = 42) => {
      palette = getNewYearPalette(themeRef.current);
      const nextParticles = computeFireworkBurstParticles(cx, cy, count, palette);
      // Cap total active particles to stay silky at 60fps on mobile devices
      if (particles.length > 260) {
        particles.splice(0, particles.length - 220);
      }
      particles.push(...nextParticles);
      flashes.push({
        x: cx,
        y: cy,
        radius: 54 + Math.random() * 24,
        life: 0.42,
        maxLife: 0.42,
        color: nextParticles[0]?.color ?? palette[0],
      });
    };

    const launchRocket = (targetX?: number, targetY?: number, burstCount = 38) => {
      palette = getNewYearPalette(themeRef.current);
      const tx =
        typeof targetX === 'number'
          ? Math.max(48, Math.min(width - 48, targetX))
          : width * (0.16 + Math.random() * 0.68);
      const ty =
        typeof targetY === 'number'
          ? Math.max(64, Math.min(height * 0.52, targetY))
          : height * (0.11 + Math.random() * 0.28);
      const startX = tx + (Math.random() - 0.5) * 90;
      const startY = height + 8;
      const flightTime = 0.72 + Math.random() * 0.28;
      const color = palette[Math.floor(Math.random() * palette.length)];

      rockets.push({
        x: startX,
        y: startY,
        vx: (tx - startX) / flightTime,
        vy: (ty - startY) / flightTime,
        targetY: ty,
        color,
        burstCount,
        trail: [],
      });
    };

    const scheduleSalvo = (detail: NewYearBurstEventDetail = {}) => {
      const count = Math.max(1, Math.min(5, Math.round(detail.salvoCount ?? 3)));
      for (let i = 0; i < count; i++) {
        const delay = i * 210;
        const timerId = window.setTimeout(() => {
          const offsetX = (i - (count - 1) / 2) * Math.min(96, width * 0.22);
          const baseX =
            typeof detail.x === 'number'
              ? detail.x + offsetX
              : width * (0.24 + ((i + 0.5) / count) * 0.52) + (Math.random() - 0.5) * 32;
          const baseY =
            typeof detail.y === 'number'
              ? detail.y + (Math.random() - 0.5) * 44
              : height * (0.15 + Math.random() * 0.18);
          spawnBurstAt(
            Math.max(44, Math.min(width - 44, baseX)),
            Math.max(68, Math.min(height * 0.5, baseY)),
            44
          );
        }, delay);
        pendingTimers.push(timerId);
      }
    };

    const onBurstEvent = (evt: Event) => {
      const custom = evt as CustomEvent<NewYearBurstEventDetail>;
      scheduleSalvo(custom.detail ?? {});
    };

    // Subtle opening welcome bursts shortly after mount
    pendingTimers.push(
      window.setTimeout(() => {
        spawnBurstAt(width * 0.28, height * 0.18, 36);
      }, 240)
    );
    pendingTimers.push(
      window.setTimeout(() => {
        spawnBurstAt(width * 0.74, height * 0.15, 38);
      }, 860)
    );

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nextAutoLaunchMs = lastTime + 3200;
    let paused = document.hidden;

    const frame = (now: number) => {
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const isLight = themeRef.current === 'light';
      palette = getNewYearPalette(themeRef.current);

      if (shouldAutoLaunchFirework(now, nextAutoLaunchMs, rockets.length, 2)) {
        launchRocket();
        nextAutoLaunchMs = now + 3400 + Math.random() * 2400;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Rising subtle champagne embers / bokeh
      for (let i = 0; i < sparkles.length; i++) {
        const s = sparkles[i];
        s.y -= s.speedY * dt;
        const driftX = Math.sin(elapsed * s.swayFreq + s.phase) * s.swayAmp * dt;
        s.x += driftX;

        if (s.y < -20) {
          sparkles[i] = createSparkle(width, height, palette, false);
          continue;
        }
        if (s.x < -16) s.x = width + 12;
        if (s.x > width + 16) s.x = -12;

        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.twinklePhase);
        const alpha = s.baseAlpha * twinkle * (isLight ? 0.72 : 1);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Burst ambient flashes (subtle, never harsh)
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= dt;
        if (f.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        const r = f.radius * (1.25 - t * 0.45);
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        grad.addColorStop(0, f.color);
        grad.addColorStop(1, 'rgba(245, 208, 138, 0)');
        ctx.save();
        ctx.globalAlpha = t * (isLight ? 0.14 : 0.22);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Rising firework shells (short delicate spark tail, no long vertical streak)
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 5) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Soft glowing comet tail
        if (r.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          for (let j = 1; j < r.trail.length; j++) {
            const frac = j / r.trail.length;
            ctx.globalAlpha = frac * frac * (isLight ? 0.32 : 0.38);
            ctx.beginPath();
            ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Subtle warm head glint
        ctx.save();
        ctx.globalAlpha = isLight ? 0.65 : 0.78;
        ctx.fillStyle = '#FFF7E6';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY) {
          spawnBurstAt(r.x, r.y, r.burstCount);
          rockets.splice(i, 1);
        }
      }

      // 4. Burst chrysanthemum & willow particles
      const dragPow = Math.pow(0.96, dt * 60);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const prevX = p.x;
        const prevY = p.y;
        const stepDrag = p.isWillow ? dragPow * 0.992 : dragPow;
        p.vx *= stepDrag;
        p.vy = p.vy * stepDrag + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const lifeRatio = Math.max(0, p.life / p.maxLife);
        const twinkle =
          lifeRatio < 0.45
            ? 0.55 + 0.45 * Math.sin(elapsed * p.twinkleSpeed + p.twinklePhase)
            : 1;
        const alpha = Math.pow(lifeRatio, 1.35) * twinkle * (isLight ? 0.6 : 0.72);
        const fineRadius = Math.max(0.85, p.radius * 0.72);

        // Short delicate shimmer streak
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.7, fineRadius * 0.9);
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha * 0.52;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Crisp spark tip
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, fineRadius * (0.55 + lifeRatio * 0.45), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (!paused) {
        lastTime = performance.now();
        nextAutoLaunchMs = lastTime + 2400;
        rafId = window.requestAnimationFrame(frame);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    const onResize = () => {
      resize();
    };

    window.addEventListener('resize', onResize);
    window.addEventListener(NEW_YEAR_2027_EVENT, onBurstEvent);
    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      pendingTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', onResize);
      window.removeEventListener(NEW_YEAR_2027_EVENT, onBurstEvent);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      redrawStaticRef.current = null;
    };
  }, [reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="new-year-2027-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full z-[39]"
    />
  );
};
