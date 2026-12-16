import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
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
import { getBottomLensMotion } from '../utils/uiCustomization';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export const LiquidBottomNav = React.memo(function LiquidBottomNav() {
  const { activeTab, setActiveTab, settings } = useHealth();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const dragFractionRef = useRef(0);

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((i) => i.id === activeTab)
  );
  const prevIndexRef = useRef(activeIndex);

  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [travelSteps, setTravelSteps] = useState(1);

  // Direct MotionValues drive the indicator pill at 120fps without React re-renders during drag
  const lensIndexMv = useMotionValue(activeIndex);
  const lensX = useTransform(lensIndexMv, (v) => `${v * 100}%`);
  const lensScaleX = useMotionValue(1);
  const lensScaleY = useMotionValue(1);

  const isSnowTheme = settings.designTheme === 'snow_animated';
  const isMaterialTheme = settings.designTheme === 'material_design';

  const [snowLevel, setSnowLevel] = useState(() =>
    isSnowTheme ? SNOW_COLLECTION_INITIAL_DUSTING : 0
  );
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

  // Snow accumulation ticker along the bottom bar when Snow Animated theme is active
  useEffect(() => {
    if (!isSnowTheme) {
      setSnowLevel(0);
      setIsScattering(false);
      return;
    }

    setSnowLevel((prev) => (prev > 0 ? prev : SNOW_COLLECTION_INITIAL_DUSTING));
    if (settings.reduceMotion) {
      setSnowLevel((prev) => advanceSnowCollection(prev, 0, true));
      return;
    }

    const tickMs = 420;
    const interval = window.setInterval(() => {
      if (Date.now() < scatterCooldownUntilRef.current) return;
      setSnowLevel((prev) => advanceSnowCollection(prev, tickMs / 1000, false));
    }, tickMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [isSnowTheme, settings.reduceMotion]);

  // Listen for mobile accelerometer shake gestures to clear accumulated bottom-bar snow
  useEffect(() => {
    if (!isSnowTheme) return;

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
  }, [isSnowTheme, clearSnowOnShake]);

  const motionFx = settings.motionEffects;

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      const steps = Math.max(1, Math.abs(activeIndex - prevIndexRef.current));
      prevIndexRef.current = activeIndex;
      setTravelSteps(steps);
      if (!isDragging && !settings.reduceMotion) {
        setIsSwitching(true);
        const timer = window.setTimeout(() => setIsSwitching(false), 160);
        return () => window.clearTimeout(timer);
      }
    }
    return undefined;
  }, [activeIndex, isDragging, settings.reduceMotion]);

  const lensMotion = getBottomLensMotion(
    motionFx,
    isDragging,
    isSwitching,
    travelSteps,
    settings.reduceMotion,
    settings.designTheme
  );

  // Sync pill indicator smoothly whenever activeIndex changes (tap or after swipe release)
  useEffect(() => {
    if (isDragging) return;
    if (settings.reduceMotion) {
      lensIndexMv.set(activeIndex);
      return;
    }
    const ctrl = animate(lensIndexMv, activeIndex, lensMotion.transition);
    return () => ctrl.stop();
  }, [activeIndex, isDragging, settings.reduceMotion, lensIndexMv, lensMotion.transition]);

  // Animate subtle lens stretch without restarting X interpolation
  useEffect(() => {
    if (settings.reduceMotion) {
      lensScaleX.set(1);
      lensScaleY.set(1);
      return;
    }
    const cX = animate(lensScaleX, lensMotion.scaleX, lensMotion.transition);
    const cY = animate(lensScaleY, lensMotion.scaleY, lensMotion.transition);
    return () => {
      cX.stop();
      cY.stop();
    };
  }, [
    lensMotion.scaleX,
    lensMotion.scaleY,
    lensMotion.transition,
    settings.reduceMotion,
    lensScaleX,
    lensScaleY,
  ]);

  const selectTabWithHaptic = useCallback(
    (tab: AppTab) => {
      if (tab !== activeTab) {
        void triggerLightHaptic();
        setActiveTab(tab);
      }
    },
    [activeTab, setActiveTab]
  );

  const resolveFractionFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return activeIndex;
    const rect = el.getBoundingClientRect();
    return computeDragFraction(clientX, rect.left, rect.width, NAV_ITEMS.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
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
    // Light EMA smoothing on velocity to prevent single-frame pointer jitter
    velocityRef.current = velocityRef.current * 0.55 + instVel * 0.45;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    const totalDelta = Math.abs(e.clientX - startXRef.current);
    if (totalDelta > 8) {
      if (!didSwipeRef.current) {
        didSwipeRef.current = true;
        setIsDragging(true);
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

    if (wasSwipe) {
      // Block the browser's delayed click event on the starting button after pointerup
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
            totalDeltaX: (typeof clientX === 'number' ? clientX : lastXRef.current) - startXRef.current,
            itemCount: NAV_ITEMS.length,
          });

      const targetTab = NAV_ITEMS[targetIdx]?.id;
      if (targetTab && targetTab !== activeTab) {
        void triggerLightHaptic();
        setActiveTab(targetTab);
      } else {
        // Snap indicator pill back cleanly to current active tab
        if (settings.reduceMotion) {
          lensIndexMv.set(activeIndex);
        } else {
          animate(lensIndexMv, activeIndex, lensMotion.transition);
        }
      }
    }

    activePointerIdRef.current = null;
    didSwipeRef.current = false;
    setIsDragging(false);
    setPreviewIndex(null);
  };

  const highlightedIndex = isDragging && previewIndex !== null ? previewIndex : activeIndex;

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[424px] md:hidden z-40"
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      {/* Refined Sculpted Snow Collection Cap on Bottom Navigation Bar (Shake Mobile to Clear) */}
      {isSnowTheme && (
        <div
          data-testid="bottom-bar-snow"
          data-snow-level={snowLevel.toFixed(2)}
          data-shake-cleared={isScattering ? 'true' : 'false'}
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] inset-x-3 h-[26px] z-20 overflow-visible"
        >
          {/* Multi-layer sculpted snowbank with ice-blue depth, soft contact shadow & powder overhangs */}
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
              <linearGradient id="dock-snow-back" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.68" />
              </linearGradient>
              <linearGradient id="dock-snow-front" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="64%" stopColor="#F0F9FF" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.88" />
              </linearGradient>
            </defs>

            {/* Back alpine snow ridge for 3D layered depth */}
            <path
              d="M12,18 C40,9 66,5 96,9 C126,13 152,3 188,6 C224,9 252,2 288,7 C318,11 338,11 348,18 L348,22 L12,22 Z"
              fill="url(#dock-snow-back)"
            />

            {/* Foreground powdery snowbank with gentle rounded overhangs clinging to pill bevel */}
            <path
              d="M4,18 C22,12 46,6 76,10 C104,14 130,5 164,8 C196,11 224,4 258,9 C292,14 322,8 356,18 C350,21 334,20 318,22 C304,24 294,19 276,20 C256,21 246,25 228,21 C208,18 192,23 172,20 C148,18 134,25 112,21 C90,18 76,24 54,20 C36,18 18,22 4,18 Z"
              fill="url(#dock-snow-front)"
            />

            {/* Crisp specular snow crest highlight */}
            <path
              d="M14,15 C36,10 58,8 84,11 C112,14 134,7 166,9 C198,11 224,6 258,10 C290,14 318,10 346,16"
              fill="none"
              stroke="rgba(255,255,255,0.98)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>

          {/* Subtle settled crystalline specks along the snow crest */}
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

          {/* Shake-to-clear snow scatter puff burst */}
          {isScattering && !settings.reduceMotion && (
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
      )}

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
          {/* 120fps MotionValue-Driven Sliding Indicator Pill */}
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
                background: isMaterialTheme
                  ? 'color-mix(in srgb, var(--accent-primary) 92%, #ffffff 8%)'
                  : 'linear-gradient(180deg, color-mix(in srgb, var(--accent-primary) 86%, #ffffff 14%) 0%, var(--accent-primary) 100%)',
                border: isMaterialTheme
                  ? '1px solid rgba(255, 255, 255, 0.16)'
                  : '1px solid rgba(255, 255, 255, 0.28)',
                boxShadow: isMaterialTheme
                  ? '0 4px 12px -4px color-mix(in srgb, var(--accent-primary) 48%, transparent)'
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 8px 18px -6px color-mix(in srgb, var(--accent-primary) 55%, transparent)',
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
                whileTap={
                  settings.reduceMotion || isDragging
                    ? undefined
                    : { scale: isMaterialTheme ? 0.96 : 0.94 }
                }
                onClick={() => {
                  if (didSwipeRef.current || performance.now() < suppressClickUntilRef.current) {
                    return;
                  }
                  selectTabWithHaptic(item.id);
                }}
                style={{
                  color: isHighlighted ? '#ffffff' : 'var(--text-secondary)',
                }}
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 h-[50px] rounded-full transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] hover:opacity-100"
              >
                <span
                  className={`material-symbols-rounded text-[21px] transition-transform duration-100 ${
                    isHighlighted ? '-translate-y-0.5 scale-105' : ''
                  }`}
                  style={{
                    fontVariationSettings: isHighlighted ? "'FILL' 1" : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span
                  className={`text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap transition-opacity duration-100 ${
                    isHighlighted ? 'opacity-100' : 'opacity-90'
                  }`}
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
});
