import React, { useEffect, useRef } from 'react';
import type { ResolvedThemeMode } from '../types/health';

interface SnowfallCanvasProps {
  effectiveTheme: ResolvedThemeMode;
  reduceMotion: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  spin: number;
  spinSpeed: number;
  opacity: number;
  tier: 0 | 1 | 2;
}

function createSnowflake(width: number, height: number, initialRandomY: boolean): Snowflake {
  const tierRoll = Math.random();
  const tier: 0 | 1 | 2 = tierRoll < 0.48 ? 0 : tierRoll < 0.84 ? 1 : 2;
  const radius =
    tier === 0
      ? 1.4 + Math.random() * 1.1
      : tier === 1
      ? 2.5 + Math.random() * 1.5
      : 4.1 + Math.random() * 1.8;
  const speedY =
    tier === 0
      ? 24 + Math.random() * 18
      : tier === 1
      ? 40 + Math.random() * 24
      : 56 + Math.random() * 28;

  return {
    x: Math.random() * Math.max(1, width),
    y: initialRandomY ? Math.random() * Math.max(1, height) : -radius * 4,
    radius,
    speedY,
    speedX: -8 + Math.random() * 16,
    swayAmp: tier === 0 ? 10 + Math.random() * 12 : 16 + Math.random() * 18,
    swayFreq: 0.45 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    spin: Math.random() * Math.PI,
    spinSpeed: (-0.6 + Math.random() * 1.2) * (tier === 2 ? 1 : 0.4),
    opacity:
      tier === 0
        ? 0.42 + Math.random() * 0.25
        : tier === 1
        ? 0.62 + Math.random() * 0.28
        : 0.78 + Math.random() * 0.2,
    tier,
  };
}

export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({
  effectiveTheme,
  reduceMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ResolvedThemeMode>(effectiveTheme);
  themeRef.current = effectiveTheme;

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
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();

    const targetCount = Math.max(58, Math.min(115, Math.round((width * height) / 11500)));
    const flakes: Snowflake[] = Array.from({ length: targetCount }, () =>
      createSnowflake(width, height, true)
    );

    const drawFrame = (elapsedSec: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isLight = themeRef.current === 'light';
      const breezeShift = Math.sin(elapsedSec * 0.35) * 12;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const swayOffset =
          Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp +
          breezeShift * (f.tier * 0.35);
        const drawX =
          (((f.x + swayOffset) % (width + 32)) + (width + 32)) % (width + 32) - 16;

        if (f.tier === 2) {
          const glow = ctx.createRadialGradient(
            drawX,
            f.y,
            0,
            drawX,
            f.y,
            f.radius * 2.2
          );
          if (isLight) {
            glow.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            glow.addColorStop(0.45, `rgba(59, 130, 246, ${Math.min(0.55, f.opacity * 0.6)})`);
            glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
          } else {
            glow.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.96, f.opacity)})`);
            glow.addColorStop(0.5, `rgba(186, 230, 253, ${f.opacity * 0.45})`);
            glow.addColorStop(1, 'rgba(186, 230, 253, 0)');
          }
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Delicate 6-point crystalline star inside foreground snowflakes
          const angleBase = f.spin + elapsedSec * f.spinSpeed;
          const armLen = f.radius * 1.15;
          ctx.strokeStyle = isLight
            ? `rgba(255, 255, 255, ${Math.min(0.95, f.opacity * 0.92).toFixed(2)})`
            : `rgba(240, 249, 255, ${Math.min(0.95, f.opacity * 0.88).toFixed(2)})`;
          ctx.lineWidth = 1.05;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let arm = 0; arm < 3; arm++) {
            const a = angleBase + (arm * Math.PI) / 3;
            const dx = Math.cos(a) * armLen;
            const dy = Math.sin(a) * armLen;
            ctx.moveTo(drawX - dx, f.y - dy);
            ctx.lineTo(drawX + dx, f.y + dy);
          }
          ctx.stroke();
        } else if (f.tier === 1) {
          ctx.fillStyle = isLight
            ? `rgba(255, 255, 255, ${Math.min(0.92, f.opacity + 0.14).toFixed(2)})`
            : `rgba(240, 249, 255, ${Math.min(0.9, f.opacity + 0.08).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isLight
            ? `rgba(96, 165, 250, ${Math.min(0.7, f.opacity * 0.8).toFixed(2)})`
            : `rgba(224, 242, 254, ${Math.min(0.75, f.opacity).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (reduceMotion) {
      drawFrame(0);
      window.addEventListener('resize', resize);
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedSec += dt;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        f.x += f.speedX * dt;
        if (f.y > height + f.radius * 4) {
          flakes[i] = createSnowflake(width, height, false);
        }
      }

      drawFrame(elapsedSec);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion, effectiveTheme]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="snowfall-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full z-[38]"
    />
  );
};
