import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useActiveTab, useHealth } from '../hooks/useHealth';
import { triggerLightHaptic } from '../services/sensors/sensorBridge';
import type { AppTab } from '../types/health';
import { computeDragFraction, resolveSwipeTargetIndex } from '../utils/bottomNavSwipe';
import {
  SNOW_COLLECTION_INITIAL_DUSTING,
  SNOW_SHAKE_RECOVER_DELAY_MS,
  advanceSnowCollection,
  createInitialShakeState,
  createSnowScatterParticles,
  evaluateMotionShake,
} from '../utils/snowPhysics';
import { MATERIAL_EMPHASIZED_EASE } from '../utils/uiCustomization';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

type AnimControls = ReturnType<typeof animate>;

interface SnowCapProps {
  reduceMotion: boolean;
}

const SnowCollectionCap = React.memo(function SnowCollectionCap({ reduceMotion }: SnowCapProps) {
  const uid = useId().replace(/:/g, '');
  const backGradId = `dock-snow-back-${uid}`;
  const frontGradId = `dock-snow-front-${uid}`;

  const [snowLevel, setSnowLevel] = useState(SNOW_COLLECTION_INITIAL_DUSTING);
  const [scatterBurstKey, setScatterBurstKey] = useState(0);
  const [isScattering, setIsScattering] = useState(false);

  const snowLevelRef = useRef(snowLevel);
  snowLevelRef.current = snowLevel;
  const shakeStateRef = useRef(createInitialShakeState());
  const scatterCooldownUntilRef = useRef(0);
  const scatterTimerRef = useRef<number | null>(null);

  const scatterParticles = useMemo(() => createSnowScatterParticles(18), []);

  const clearSnowOnShake = useCallback(() => {
    if (snowLevelRef.current <= 0.01) return;
    snowLevelRef.current = 0;
    setSnowLevel(0);
    scatterCooldownUntilRef.current = Date.now() + SNOW_SHAKE_RECOVER_DELAY_MS;
    setIsScattering(true);
    setScatterBurstKey((k) => k + 1);
    void triggerLightHaptic();

    if (scatterTimerRef.current !== null) {
      window.clearTimeout(scatterTimerRef.current);
    }
    scatterTimerRef.current = window.setTimeout(() => {
      setIsScattering(false);
      scatterTimerRef.current = null;
    }, 520);
  }, []);

  useEffect(() => {
    setSnowLevel((prev) => (prev > 0 ? prev : SNOW_COLLECTION_INITIAL_DUSTING));
    if (reduceMotion) {
      setSnowLevel((prev) => advanceSnowCollection(prev, 0, true));
      return undefined;
    }

    const tickMs = 420;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      if (Date.now() < scatterCooldownUntilRef.current) return;
      if (snowLevelRef.current >= 1) return;
      setSnowLevel((prev) => {
        const next = advanceSnowCollection(prev, tickMs / 1000, false);
        return Math.abs(next - prev) < 0.0005 ? prev : next;
      });
    }, tickMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [reduceMotion]);

  useEffect(() => {
    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const accel = event.acceleration;
      const accelG = event.accelerationIncludingGravity;

      let sample: { x: number; y: number; z: number; linear: boolean } | null = null;
      if (
        accel &&
        typeof accel.x === 'number' &&
        typeof accel.y === 'number' &&
        typeof accel.z === 'number' &&
        (accel.x !== 0 || accel.y !== 0 || accel.z !== 0)
      ) {
        sample = { x: accel.x, y: accel.y, z: accel.z, linear: true };
      } else if (
        accelG &&
        typeof accelG.x === 'number' &&
        typeof accelG.y === 'number' &&
        typeof accelG.z === 'number'
      ) {
        sample = { x: accelG.x, y: accelG.y, z: accelG.z, linear: false };
      }

      if (!sample) return;

      const evalRes = evaluateMotionShake(sample, shakeStateRef.current, Date.now());
      shakeStateRef.current = evalRes.nextState;
      if (evalRes.triggered) {
        clearSnowOnShake();
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion, { passive: true });
    return () => {
      window.removeEventListener('devicemotion', handleDeviceMotion);
      if (scatterTimerRef.current !== null) {
        window.clearTimeout(scatterTimerRef.current);
        scatterTimerRef.current = null;
      }
    };
  }, [clearSnowOnShake]);

  return (
    <div
      data-testid="bottom-bar-snow"
      data-snow-level={snowLevel.toFixed(2)}
      data-shake-cleared={isScattering ? 'true' : 'false'}
      aria-hidden="true"
      className="pointer-events-none absolute -top-[10px] inset-x-3 h-[26px] z-20 overflow-visible"
    >
      <svg
        viewBox="0 0 360 28"
        preserveAspectRatio="none"
        className="w-full h-full"
        style={{
          transformOrigin: '50% 62%',
          transform: `scaleY(${snowLevel > 0 ? (0.28 + snowLevel * 0.88).toFixed(3) : 0})`,
          opacity: snowLevel > 0 ? Math.min(1, 0.45 + snowLevel * 0.6) : 0,
          filter: 'drop-shadow(0 2px 5px rgba(14, 58, 110, 0.36))',
          transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease',
        }}
      >
        <defs>
          <linearGradient id={backGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.68" />
          </linearGradient>
          <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="64%" stopColor="#F0F9FF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        <path
          d="M12,18 C40,9 66,5 96,9 C126,13 152,3 188,6 C224,9 252,2 288,7 C318,11 338,11 348,18 L348,22 L12,22 Z"
          fill={`url(#${backGradId})`}
        />
        <path
          d="M4,18 C22,12 46,6 76,10 C104,14 130,5 164,8 C196,11 224,4 258,9 C292,14 322,8 356,18 C350,21 334,20 318,22 C304,24 294,19 276,20 C256,21 246,25 228,21 C208,18 192,23 172,20 C148,18 134,25 112,21 C90,18 76,24 54,20 C36,18 18,22 4,18 Z"
          fill={`url(#${frontGradId})`}
        />
        <path
          d="M14,15 C36,10 58,8 84,11 C112,14 134,7 166,9 C198,11 224,6 258,10 C290,14 318,10 346,16"
          fill="none"
          stroke="rgba(255,255,255,0.98)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {snowLevel >= 0.3 && (
        <div className="pointer-events-none absolute inset-x-4 top-1 h-3 flex items-center justify-between px-4">
          {[0.18, 0.36, 0.52, 0.68, 0.84].map((pos, idx) => (
            <span
              key={idx}
              className="rounded-full bg-white"
              style={{
                width: idx % 2 === 0 ? '3px' : '2.5px',
                height: idx % 2 === 0 ? '3px' : '2.5px',
                opacity: Math.min(0.95, (snowLevel - 0.2) * 1.15),
                transform: `translateY(${idx % 2 === 0 ? 0 : 2}px)`,
                boxShadow: '0 0 6px rgba(186, 230, 253, 0.9)',
                marginLeft: idx === 0 ? `${Math.round(pos * 12)}px` : undefined,
              }}
            />
          ))}
        </div>
      )}

      {isScattering && !reduceMotion && (
        <div key={scatterBurstKey} className="absolute inset-x-0 bottom-2 h-3">
          {scatterParticles.map((p) => (
            <span
              key={p.id}
              className="snow-scatter-puff absolute bottom-0 rounded-full bg-white"
              style={
                {
                  left: `${p.leftPct}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  boxShadow: '0 0 8px rgba(186, 230, 253, 0.9)',
                  '--puff-dx': `${p.dx}px`,
                  '--puff-dy': `${p.dy}px`,
                  '--puff-delay': `${p.delayMs}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
});

export const LiquidBottomNav = React.memo(function LiquidBottomNav() {
  const { activeTab, setActiveTab } = useActiveTab();
  const { settings } = useHealth();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const trackRectRef = useRef<{ left: number; width: number } | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const isDraggingRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const dragFractionRef = useRef(0);
  const lensXCtrlRef = useRef<AnimControls | null>(null);
  const lensScaleXCtrlRef = useRef<AnimControls | null>(null);
  const lensScaleYCtrlRef = useRef<AnimControls | null>(null);
  const dockScaleXCtrlRef = useRef<AnimControls | null>(null);
  const dockScaleYCtrlRef = useRef<AnimControls | null>(null);
  const dockXCtrlRef = useRef<AnimControls | null>(null);

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((i) => i.id === activeTab)
  );
  const prevIndexRef = useRef(activeIndex);

  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Direct MotionValues drive the sliding pill and dock rebound on the compositor thread
  const lensIndexMv = useMotionValue(activeIndex);
  const lensX = useTransform(lensIndexMv, (v) => `${v * 100}%`);
  const lensScaleX = useMotionValue(1);
  const lensScaleY = useMotionValue(1);
  const dockScaleX = useMotionValue(1);
  const dockScaleY = useMotionValue(1);
  const dockX = useMotionValue(0);

  const isSnowTheme = settings.designTheme === 'snow_animated';
  const isMaterialTheme = settings.designTheme === 'material_design';
  const reduceMotion = settings.reduceMotion;
  const motionBounce = settings.motionEffects.bounce;
  const motionStretch = settings.motionEffects.stretch;

  const stopLensAnimations = useCallback(() => {
    lensXCtrlRef.current?.stop();
    lensScaleXCtrlRef.current?.stop();
    lensScaleYCtrlRef.current?.stop();
    dockScaleXCtrlRef.current?.stop();
    dockScaleYCtrlRef.current?.stop();
    dockXCtrlRef.current?.stop();
    lensXCtrlRef.current = null;
    lensScaleXCtrlRef.current = null;
    lensScaleYCtrlRef.current = null;
    dockScaleXCtrlRef.current = null;
    dockScaleYCtrlRef.current = null;
    dockXCtrlRef.current = null;
  }, []);

  const triggerDockBounce = useCallback(
    (direction: -1 | 0 | 1 = 0) => {
      dockScaleXCtrlRef.current?.stop();
      dockScaleYCtrlRef.current?.stop();
      dockXCtrlRef.current?.stop();

      if (reduceMotion) {
        dockScaleX.set(1);
        dockScaleY.set(1);
        dockX.set(0);
        return;
      }

      if (isMaterialTheme) {
        dockScaleX.set(1);
        dockScaleY.set(1);
        dockX.set(0);
        return;
      }

      if (motionBounce || motionStretch) {
        dockScaleXCtrlRef.current = animate(dockScaleX, [1, 1.012, 0.997, 1], {
          duration: 0.28,
          ease: [0.22, 1, 0.36, 1],
        });
        dockScaleYCtrlRef.current = animate(dockScaleY, [1, 0.982, 1.006, 1], {
          duration: 0.28,
          ease: [0.22, 1, 0.36, 1],
        });
        if (direction !== 0) {
          dockXCtrlRef.current = animate(dockX, [0, direction * 2.2, -direction * 0.6, 0], {
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1],
          });
        } else {
          dockXCtrlRef.current = animate(dockX, 0, {
            type: 'spring',
            stiffness: 460,
            damping: 32,
          });
        }
      }
    },
    [dockScaleX, dockScaleY, dockX, isMaterialTheme, motionBounce, motionStretch, reduceMotion]
  );

  const animatePillTo = useCallback(
    (targetIdx: number, steps: number, direction: -1 | 0 | 1 = 0) => {
      lensXCtrlRef.current?.stop();
      lensScaleXCtrlRef.current?.stop();
      lensScaleYCtrlRef.current?.stop();

      if (reduceMotion) {
        lensIndexMv.set(targetIdx);
        lensScaleX.set(1);
        lensScaleY.set(1);
        dockX.set(0);
        dockScaleX.set(1);
        dockScaleY.set(1);
        return;
      }

      if (isMaterialTheme) {
        const m3Boost = Math.min(0.03, Math.max(0, steps - 1) * 0.012);
        lensXCtrlRef.current = animate(lensIndexMv, targetIdx, {
          type: 'spring',
          stiffness: 450,
          damping: 32,
          mass: 0.6,
        });
        lensScaleXCtrlRef.current = animate(lensScaleX, [1, 1.06 + m3Boost, 0.99, 1], {
          duration: 0.26,
          ease: MATERIAL_EMPHASIZED_EASE,
        });
        lensScaleYCtrlRef.current = animate(lensScaleY, [1, 0.95, 1.01, 1], {
          duration: 0.26,
          ease: MATERIAL_EMPHASIZED_EASE,
        });
        return;
      }

      // Smooth damped organic spring — gentle settle with zero cartoon wobble
      const xTransition = motionStretch
        ? { type: 'spring' as const, stiffness: 430, damping: 30, mass: 0.62 }
        : motionBounce
        ? { type: 'spring' as const, stiffness: 460, damping: 33, mass: 0.6 }
        : { type: 'spring' as const, stiffness: 540, damping: 38, mass: 0.56 };

      lensXCtrlRef.current = animate(lensIndexMv, targetIdx, xTransition);

      if (motionBounce || motionStretch) {
        const boost = Math.min(0.045, Math.max(0, steps - 1) * 0.018);
        const peakX = motionStretch ? 1.09 + boost : 1.045 + boost * 0.5;
        const peakY = motionStretch ? 0.935 : 0.965;
        lensScaleXCtrlRef.current = animate(lensScaleX, [1, peakX, 0.985, 1], {
          duration: 0.3,
          ease: [0.22, 1, 0.36, 1],
        });
        lensScaleYCtrlRef.current = animate(lensScaleY, [1, peakY, 1.018, 1], {
          duration: 0.3,
          ease: [0.22, 1, 0.36, 1],
        });
      } else {
        lensScaleX.set(1);
        lensScaleY.set(1);
      }

      triggerDockBounce(direction);
    },
    [
      dockScaleX,
      dockScaleY,
      dockX,
      isMaterialTheme,
      lensIndexMv,
      lensScaleX,
      lensScaleY,
      motionBounce,
      motionStretch,
      reduceMotion,
      triggerDockBounce,
    ]
  );

  // Animate indicator smoothly whenever activeIndex changes (tap or after swipe release)
  useEffect(() => {
    const rawDelta = activeIndex - prevIndexRef.current;
    const steps = Math.max(1, Math.abs(rawDelta));
    const direction: -1 | 0 | 1 = rawDelta > 0 ? 1 : rawDelta < 0 ? -1 : 0;
    prevIndexRef.current = activeIndex;
    if (isDraggingRef.current) return;
    animatePillTo(activeIndex, steps, direction);
  }, [activeIndex, animatePillTo]);

  useEffect(() => {
    return () => stopLensAnimations();
  }, [stopLensAnimations]);

  const selectTabWithHaptic = useCallback(
    (tab: AppTab) => {
      if (tab !== activeTab) {
        void triggerLightHaptic();
        setActiveTab(tab);
      } else {
        // Playful tap rebound even when re-tapping the current tab
        triggerDockBounce(0);
      }
    },
    [activeTab, setActiveTab, triggerDockBounce]
  );

  const resolveFractionFromClientX = (clientX: number) => {
    const cached = trackRectRef.current;
    if (cached && cached.width > 0) {
      return computeDragFraction(clientX, cached.left, cached.width, NAV_ITEMS.length);
    }
    const el = trackRef.current;
    if (!el) return activeIndex;
    const rect = el.getBoundingClientRect();
    trackRectRef.current = { left: rect.left, width: rect.width };
    return computeDragFraction(clientX, rect.left, rect.width, NAV_ITEMS.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    const el = trackRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      trackRectRef.current = { left: rect.left, width: rect.width };
    }
    activePointerIdRef.current = e.pointerId;
    didSwipeRef.current = false;
    startXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    dragStartIndexRef.current = activeIndex;
    dragFractionRef.current = activeIndex;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    const instVel = (e.clientX - lastXRef.current) / dt;
    velocityRef.current = velocityRef.current * 0.5 + instVel * 0.5;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    const totalDelta = Math.abs(e.clientX - startXRef.current);
    if (totalDelta > 7) {
      if (!didSwipeRef.current) {
        didSwipeRef.current = true;
        isDraggingRef.current = true;
        stopLensAnimations();
        if (!reduceMotion) {
          lensScaleX.set(isMaterialTheme ? 1.06 : motionStretch ? 1.12 : 1.05);
          lensScaleY.set(isMaterialTheme ? 0.94 : motionStretch ? 0.9 : 0.95);
        }
        setPreviewIndex(activeIndex);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore on synthetic pointer events
        }
      }

      const nextFrac = resolveFractionFromClientX(e.clientX);
      dragFractionRef.current = nextFrac;
      // Direct 1:1 pill motion with zero React re-renders or spring lag
      lensIndexMv.set(nextFrac);

      // Gentle elastic rubber-band nudge on whole dock when pulling past first/last tab
      if (!reduceMotion && !isMaterialTheme && trackRectRef.current) {
        const { left, width } = trackRectRef.current;
        const right = left + width;
        const overshoot =
          e.clientX < left
            ? Math.max(-44, e.clientX - left) * 0.22
            : e.clientX > right
            ? Math.min(44, e.clientX - right) * 0.22
            : 0;
        dockX.set(overshoot);
      }

      const nearest = Math.round(nextFrac);
      setPreviewIndex((prev) => {
        if (prev !== nearest) {
          void triggerLightHaptic();
          return nearest;
        }
        return prev;
      });
    }
  };

  const finishGesture = (e?: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (e && activePointerIdRef.current !== e.pointerId) return;
    if (activePointerIdRef.current === null) return;

    const wasSwipe = didSwipeRef.current;
    if (e && wasSwipe) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore on synthetic pointer events
      }
    }

    activePointerIdRef.current = null;
    didSwipeRef.current = false;
    isDraggingRef.current = false;
    trackRectRef.current = null;

    if (wasSwipe) {
      suppressClickUntilRef.current = performance.now() + 180;
      const clientX = e?.clientX;
      const finalFrac =
        typeof clientX === 'number' && clientX !== 0
          ? resolveFractionFromClientX(clientX)
          : dragFractionRef.current;

      const stalePause = performance.now() - lastTimeRef.current > 65;
      const targetIdx = cancelled
        ? dragStartIndexRef.current
        : resolveSwipeTargetIndex({
            startIndex: dragStartIndexRef.current,
            currentFraction: finalFrac,
            velocityPxPerMs: stalePause ? 0 : velocityRef.current,
            totalDeltaX:
              (typeof clientX === 'number' ? clientX : lastXRef.current) - startXRef.current,
            itemCount: NAV_ITEMS.length,
          });

      setPreviewIndex(null);

      const targetTab = NAV_ITEMS[targetIdx]?.id;
      const rawDelta = targetIdx - dragStartIndexRef.current;
      const steps = Math.max(1, Math.abs(rawDelta));
      const direction: -1 | 0 | 1 = rawDelta > 0 ? 1 : rawDelta < 0 ? -1 : 0;
      if (targetTab && targetTab !== activeTab) {
        void triggerLightHaptic();
        setActiveTab(targetTab);
      } else {
        animatePillTo(activeIndex, steps, direction);
      }
    } else {
      setPreviewIndex(null);
      if (!reduceMotion) {
        dockXCtrlRef.current = animate(dockX, 0, {
          type: 'spring',
          stiffness: 420,
          damping: 22,
        });
      }
    }
  };

  const highlightedIndex = previewIndex !== null ? previewIndex : activeIndex;

  if (isMaterialTheme) {
    return (
      <div
        className="fixed inset-x-0 bottom-0 w-full md:hidden z-40 m3-nav-bar"
        style={{
          paddingTop: '6px',
          paddingBottom: 'max(10px, var(--safe-bottom))',
        }}
      >
        <nav aria-label="Primary navigation" className="w-full max-w-[520px] mx-auto px-2 select-none touch-none">
          <div
            ref={trackRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className="relative grid grid-cols-4 items-center touch-none"
          >
            {/* Compositor-Driven M3 64×32 Stadium Active Indicator Pill with Bouncy Spring */}
            <motion.div
              aria-hidden="true"
              style={{
                x: lensX,
                scaleX: lensScaleX,
                scaleY: lensScaleY,
              }}
              className="absolute top-[4px] left-0 w-1/4 h-[32px] flex items-center justify-center pointer-events-none will-change-transform"
            >
              <div
                className="w-16 h-8 rounded-full"
                style={{
                  backgroundColor: 'var(--md-secondary-container)',
                }}
              />
            </motion.div>

            {NAV_ITEMS.map((item, idx) => {
              const isHighlighted = highlightedIndex === idx;
              const isActivePage = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  aria-current={isActivePage ? 'page' : undefined}
                  whileTap={reduceMotion ? undefined : { scale: 0.93, y: 1 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 30 }}
                  onClick={() => {
                    if (didSwipeRef.current || performance.now() < suppressClickUntilRef.current) {
                      return;
                    }
                    selectTabWithHaptic(item.id);
                  }}
                  className="relative z-10 flex flex-col items-center justify-start pt-[8px] gap-[5px] h-[58px] rounded-2xl transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <motion.span
                    className="material-symbols-rounded text-[22px] leading-none"
                    animate={
                      reduceMotion
                        ? undefined
                        : isHighlighted
                        ? { scale: 1.06, y: -1 }
                        : { scale: 1, y: 0 }
                    }
                    transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                    style={{
                      color: isHighlighted
                        ? 'var(--md-on-secondary-container)'
                        : 'var(--text-secondary)',
                      fontVariationSettings: isHighlighted
                        ? "'FILL' 1, 'wght' 500"
                        : "'FILL' 0, 'wght' 400",
                    }}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </motion.span>
                  <span
                    className={`text-[11px] leading-none tracking-[0.01em] whitespace-nowrap ${
                      isHighlighted ? 'font-bold' : 'font-medium'
                    }`}
                    style={{
                      color: isHighlighted ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-x-0 flex justify-center px-3 md:hidden z-40 pointer-events-none"
      style={{ bottom: 'max(14px, var(--safe-bottom))' }}
    >
      <motion.div
        className="relative w-full max-w-[424px] pointer-events-auto will-change-transform"
        style={{
          x: dockX,
          scaleX: dockScaleX,
          scaleY: dockScaleY,
        }}
      >
        {isSnowTheme && <SnowCollectionCap reduceMotion={reduceMotion} />}

        <nav
          aria-label="Primary navigation"
          className="ios-glass-pill-frame rounded-full p-1.5 select-none touch-none overflow-hidden"
        >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishGesture(e, false)}
          onPointerCancel={(e) => finishGesture(e, true)}
          className="relative grid grid-cols-4 items-center touch-none"
        >
          {/* Compositor-Driven Sliding Bouncy Glass Indicator Pill */}
          <motion.div
            aria-hidden="true"
            style={{
              x: lensX,
              scaleX: lensScaleX,
              scaleY: lensScaleY,
            }}
            className="absolute inset-y-0 left-0 w-1/4 p-0.5 pointer-events-none will-change-transform"
          >
            <div
              className="w-full h-full rounded-full"
              style={{
                backgroundColor:
                  settings.theme === 'light'
                    ? 'rgba(5, 150, 105, 0.14)'
                    : 'rgba(102, 218, 142, 0.16)',
                border:
                  settings.theme === 'light'
                    ? '1px solid rgba(5, 150, 105, 0.22)'
                    : '1px solid rgba(102, 218, 142, 0.24)',
              }}
            />
          </motion.div>

          {NAV_ITEMS.map((item, idx) => {
            const isHighlighted = highlightedIndex === idx;
            const isActivePage = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                aria-current={isActivePage ? 'page' : undefined}
                whileTap={reduceMotion ? undefined : { scale: 0.92, y: 1 }}
                transition={{ type: 'spring', stiffness: 480, damping: 28, mass: 0.58 }}
                onClick={() => {
                  if (didSwipeRef.current || performance.now() < suppressClickUntilRef.current) {
                    return;
                  }
                  selectTabWithHaptic(item.id);
                }}
                style={{
                  color: isHighlighted
                    ? settings.theme === 'light'
                      ? '#059669'
                      : '#66DA8E'
                    : 'var(--text-secondary)',
                }}
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 h-[50px] rounded-full transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] hover:opacity-100"
              >
                <motion.span
                  className="material-symbols-rounded text-[21px]"
                  animate={
                    reduceMotion
                      ? undefined
                      : isHighlighted
                      ? { y: -1, scale: 1.07 }
                      : { y: 0, scale: 1 }
                  }
                  transition={{ type: 'spring', stiffness: 440, damping: 26, mass: 0.58 }}
                  style={{
                    fontVariationSettings: isHighlighted ? "'FILL' 1" : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </motion.span>
                <motion.span
                  animate={
                    reduceMotion
                      ? undefined
                      : isHighlighted
                      ? { opacity: 1, scale: 1.01 }
                      : { opacity: 0.88, scale: 1 }
                  }
                  transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                  className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              </motion.button>
            );
          })}
        </div>
      </nav>
      </motion.div>
    </div>
  );
});
