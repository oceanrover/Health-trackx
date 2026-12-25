import React, { useEffect, useRef } from 'react';
import type { ResolvedThemeMode } from '../types/health';
import { computeSnowflakeCount } from '../utils/uiCustomization';

interface SnowfallCanvasProps {
  effectiveTheme: ResolvedThemeMode;
  reduceMotion: boolean;
}

type SnowTier = 0 | 1 | 2 | 3;

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  vxBoost: number;
  vyBoost: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  flutterFreq: number;
  spin: number;
  spinSpeed: number;
  opacity: number;
  twinklePhase: number;
  tier: SnowTier;
  branchRatio: number;
}

function createSnowflake(width: number, height: number, initialRandomY: boolean): Snowflake {
  const roll = Math.random();
  // 0: distant micro-powder, 1: mid soft flakes, 2: dendritic crystals, 3: foreground bokeh
  const tier: SnowTier = roll < 0.36 ? 0 : roll < 0.72 ? 1 : roll < 0.91 ? 2 : 3;

  const radius =
    tier === 0
      ? 0.9 + Math.random() * 0.9
      : tier === 1
      ? 2.0 + Math.random() * 1.4
      : tier === 2
      ? 4.4 + Math.random() * 2.6
      : 6.2 + Math.random() * 3.8;

  const speedY =
    tier === 0
      ? 16 + Math.random() * 14
      : tier === 1
      ? 30 + Math.random() * 22
      : tier === 2
      ? 42 + Math.random() * 24
      : 68 + Math.random() * 34;

  const opacity =
    tier === 0
      ? 0.32 + Math.random() * 0.24
      : tier === 1
      ? 0.56 + Math.random() * 0.28
      : tier === 2
      ? 0.74 + Math.random() * 0.22
      : 0.4 + Math.random() * 0.24;

  return {
    x: Math.random() * Math.max(1, width),
    y: initialRandomY ? Math.random() * Math.max(1, height) : -radius * 3 - Math.random() * 24,
    radius,
    speedY,
    speedX: -6 + Math.random() * 14,
    vxBoost: 0,
    vyBoost: 0,
    swayAmp:
      tier === 0
        ? 6 + Math.random() * 8
        : tier === 1
        ? 14 + Math.random() * 14
        : tier === 2
        ? 18 + Math.random() * 18
        : 28 + Math.random() * 22,
    swayFreq: 0.38 + Math.random() * 0.65,
    flutterFreq: 1.4 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.55),
    opacity,
    twinklePhase: Math.random() * Math.PI * 2,
    tier,
    branchRatio: 0.56 + Math.random() * 0.14,
  };
}

function drawDendriticCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  branchRatio: number,
  color: string,
  haloColor: string,
  lineWidth: number
) {
  // Soft crystalline aura behind the star
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.8);
  halo.addColorStop(0, haloColor);
  halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();

  const bDist = radius * branchRatio;
  const bLen = radius * 0.34;

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // Main crystal spine
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * radius, sin * radius);

    // Side chevron branches near outer third
    const bx = cos * bDist;
    const by = sin * bDist;
    const leftA = a - Math.PI / 4;
    const rightA = a + Math.PI / 4;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(leftA) * bLen, by + Math.sin(leftA) * bLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(rightA) * bLen, by + Math.sin(rightA) * bLen);
  }
  ctx.stroke();

  // Tiny center core sparkle
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, lineWidth * 1.05), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({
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

    const flakes: Snowflake[] = Array.from(
      { length: computeSnowflakeCount(width, height) },
      () => createSnowflake(width, height, true)
    );

    const syncFlakeCount = () => {
      const target = computeSnowflakeCount(width, height);
      if (flakes.length < target) {
        while (flakes.length < target) {
          flakes.push(createSnowflake(width, height, true));
        }
      } else if (flakes.length > target) {
        flakes.length = target;
      }
      for (let i = 0; i < flakes.length; i++) {
        if (flakes[i].x > width + 24) flakes[i].x = Math.random() * Math.max(1, width);
        if (flakes[i].y > height + 24) flakes[i].y = Math.random() * Math.max(1, height);
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      syncFlakeCount();
      if (reduceMotion) {
        redrawStaticRef.current?.();
      }
    };

    resize();

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, lastX: 0, lastY: 0, active: false };
    const onPointerMove = (e: PointerEvent) => {
      if (pointer.active) {
        pointer.vx = Math.max(-45, Math.min(45, e.clientX - pointer.lastX));
        pointer.vy = Math.max(-30, Math.min(30, e.clientY - pointer.lastY));
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    const drawFrame = (elapsedSec: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isLight = themeRef.current === 'light';
      // Dual-harmonic gentle winter wind gust
      const windGust =
        Math.sin(elapsedSec * 0.24) * 18 + Math.sin(elapsedSec * 0.61 + 1.3) * 7;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const parallax = f.tier === 0 ? 0.22 : f.tier === 1 ? 0.48 : f.tier === 2 ? 0.78 : 1.15;
        const swayOffset =
          Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp +
          Math.cos(elapsedSec * f.flutterFreq + f.phase) * (f.tier >= 2 ? 4.2 : 1.4) +
          windGust * parallax;

        const wrapW = width + 48;
        const drawX = (((f.x + swayOffset) % wrapW) + wrapW) % wrapW - 24;
        const twinkle = 0.86 + 0.14 * Math.sin(elapsedSec * 2.1 + f.twinklePhase);
        const alpha = Math.min(0.98, f.opacity * twinkle);

        if (f.tier === 3) {
          // Out-of-focus foreground bokeh snowflake
          const grad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, f.radius * 1.45);
          if (isLight) {
            grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.76, alpha * 1.15).toFixed(2)})`);
            grad.addColorStop(0.55, `rgba(125, 211, 252, ${(alpha * 0.38).toFixed(2)})`);
            grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
          } else {
            grad.addColorStop(0, `rgba(248, 252, 255, ${(alpha * 0.92).toFixed(2)})`);
            grad.addColorStop(0.52, `rgba(186, 230, 253, ${(alpha * 0.34).toFixed(2)})`);
            grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius * 1.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.tier === 2) {
          const stroke = isLight
            ? `rgba(255, 255, 255, ${Math.min(0.96, alpha * 1.05).toFixed(2)})`
            : `rgba(240, 249, 255, ${alpha.toFixed(2)})`;
          const halo = isLight
            ? `rgba(56, 189, 248, ${(alpha * 0.42).toFixed(2)})`
            : `rgba(186, 230, 253, ${(alpha * 0.32).toFixed(2)})`;
          drawDendriticCrystal(
            ctx,
            drawX,
            f.y,
            f.radius,
            f.spin + elapsedSec * f.spinSpeed,
            f.branchRatio,
            stroke,
            halo,
            Math.max(0.85, f.radius * 0.16)
          );
        } else if (f.tier === 1) {
          const grad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, f.radius * 1.35);
          if (isLight) {
            grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.94, alpha + 0.18).toFixed(2)})`);
            grad.addColorStop(0.65, `rgba(96, 165, 250, ${(alpha * 0.35).toFixed(2)})`);
            grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
          } else {
            grad.addColorStop(0, `rgba(248, 252, 255, ${alpha.toFixed(2)})`);
            grad.addColorStop(0.6, `rgba(224, 242, 254, ${(alpha * 0.36).toFixed(2)})`);
            grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius * 1.35, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isLight
            ? `rgba(56, 189, 248, ${(alpha * 0.72).toFixed(2)})`
            : `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    redrawStaticRef.current = () => drawFrame(0);

    if (reduceMotion) {
      drawFrame(0);
      window.addEventListener('resize', resize);
      return () => {
        redrawStaticRef.current = null;
        window.removeEventListener('resize', resize);
      };
    }

    let rafId = 0;
    let disposed = false;
    let isPaused = document.hidden;
    let lastTime = performance.now();
    let elapsedSec = 0;

    const tick = (now: number) => {
      if (disposed || isPaused) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedSec += dt;

      const windDrift = Math.sin(elapsedSec * 0.24) * 14;
      const damp = Math.pow(0.22, dt);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const parallax = f.tier === 0 ? 0.3 : f.tier === 1 ? 0.6 : f.tier === 2 ? 0.85 : 1.15;

        // Interactive pointer breeze deflection
        if (pointer.active) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 120 * 120 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 120) * (f.tier >= 2 ? 18 : 10);
            f.vxBoost += ((dx / dist) * force * 0.35 + pointer.vx * 0.55) * dt * 12;
            f.vyBoost += ((dy / dist) * force * 0.14 + pointer.vy * 0.2) * dt * 10;
          }
        }

        f.vxBoost *= damp;
        f.vyBoost *= damp;

        f.y += (f.speedY + f.vyBoost) * dt;
        f.x += (f.speedX + windDrift * parallax + f.vxBoost) * dt;

        if (f.y > height + f.radius * 4 + 18) {
          flakes[i] = createSnowflake(width, height, false);
        }
      }

      pointer.vx *= damp;
      pointer.vy *= damp;

      drawFrame(elapsedSec);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!disposed) {
        isPaused = false;
        lastTime = performance.now();
        if (!rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    if (!isPaused) {
      rafId = window.requestAnimationFrame(tick);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disposed = true;
      redrawStaticRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="snowfall-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full z-[38]"
    />
  );
};
