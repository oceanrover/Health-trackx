import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { triggerLightHaptic } from '../services/sensors/sensorBridge';
import type { AppTab } from '../types/health';
import { getBottomLensMotion, getMotionSpring } from '../utils/uiCustomization';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export function LiquidBottomNav() {
  const { activeTab, setActiveTab, settings } = useHealth();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerDownRef = useRef(false);
  const didSwipeRef = useRef(false);
  const startXRef = useRef(0);

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((i) => i.id === activeTab)
  );
  const prevIndexRef = useRef(activeIndex);

  const [dragFraction, setDragFraction] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [travelSteps, setTravelSteps] = useState(1);

  const motionFx = settings.motionEffects;
  const isPureWater = settings.surfaceEffect === 'pure_water';
  const isAquaMirror = settings.surfaceEffect === 'aqua_mirror';
  const displayIndex = dragFraction ?? activeIndex;

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      const steps = Math.max(1, Math.abs(activeIndex - prevIndexRef.current));
      prevIndexRef.current = activeIndex;
      setTravelSteps(steps);
      if (!isDragging) {
        setIsSwitching(true);
        const timer = window.setTimeout(() => setIsSwitching(false), 190);
        return () => window.clearTimeout(timer);
      }
    }
    return undefined;
  }, [activeIndex, isDragging]);

  const lensMotion = getBottomLensMotion(motionFx, isDragging, isSwitching, travelSteps);

  const selectTabWithHaptic = (tab: AppTab) => {
    if (tab !== activeTab) {
      void triggerLightHaptic();
      setActiveTab(tab);
    }
  };

  const resolveFractionFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return activeIndex;
    const rect = el.getBoundingClientRect();
    const stepWidth = rect.width / NAV_ITEMS.length;
    const rawIndex = (clientX - rect.left) / stepWidth - 0.5;
    return Math.max(0, Math.min(NAV_ITEMS.length - 1, rawIndex));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownRef.current = true;
    didSwipeRef.current = false;
    startXRef.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    const deltaX = Math.abs(e.clientX - startXRef.current);
    if (deltaX > 10) {
      if (!didSwipeRef.current) {
        didSwipeRef.current = true;
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore on synthetic events
        }
      }
      const nextFrac = resolveFractionFromClientX(e.clientX);
      setDragFraction(nextFrac);
      const nearest = Math.round(nextFrac);
      if (NAV_ITEMS[nearest] && NAV_ITEMS[nearest].id !== activeTab) {
        void triggerLightHaptic();
        setActiveTab(NAV_ITEMS[nearest].id);
      }
    }
  };

  const finishGesture = (clientX?: number) => {
    if (!pointerDownRef.current) return;
    if (didSwipeRef.current && typeof clientX === 'number') {
      const snapped = Math.round(resolveFractionFromClientX(clientX));
      if (NAV_ITEMS[snapped]) {
        selectTabWithHaptic(NAV_ITEMS[snapped].id);
      }
    }
    pointerDownRef.current = false;
    didSwipeRef.current = false;
    setIsDragging(false);
    setDragFraction(null);
  };

  return (
    <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-28px)] max-w-[412px] md:hidden z-40">
      <nav
        aria-label="Primary navigation"
        className="oneui-dock rounded-full p-1.5 select-none touch-pan-y relative overflow-hidden"
      >
        {/* Specular top rim catchlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-85"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.68) 50%, transparent 100%)',
          }}
        />

        {/* Subtle inner bottom glass edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-0 h-px opacity-45"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.38) 50%, transparent 100%)',
          }}
        />

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishGesture(e.clientX)}
          onPointerCancel={() => finishGesture()}
          className="relative grid grid-cols-4 items-center"
        >
          {/* Floating Liquid Glass / Pure Water Refractive Droplet Lens */}
          <motion.div
            aria-hidden="true"
            animate={{
              x: `${displayIndex * 100}%`,
              scaleX: lensMotion.scaleX,
              scaleY: lensMotion.scaleY,
            }}
            transition={lensMotion.transition}
            className="absolute inset-y-0 left-0 w-1/4 p-0.5 pointer-events-none will-change-transform"
          >
            <div
              className="w-full h-full rounded-full relative overflow-hidden"
              style={{
                background: isPureWater
                  ? 'linear-gradient(155deg, color-mix(in srgb, #ffffff 34%, var(--accent-primary)) 0%, color-mix(in srgb, var(--accent-primary) 82%, transparent) 52%, color-mix(in srgb, var(--accent-secondary) 88%, transparent) 100%)'
                  : 'linear-gradient(148deg, color-mix(in srgb, #ffffff 24%, var(--accent-primary)) 0%, var(--accent-primary) 54%, var(--accent-secondary) 100%)',
                border: isPureWater
                  ? '1px solid rgba(255, 255, 255, 0.56)'
                  : '1px solid rgba(255, 255, 255, 0.44)',
                boxShadow:
                  '0 7px 18px -5px rgba(0, 0, 0, 0.34), inset 0 1.5px 0 rgba(255, 255, 255, 0.62)',
              }}
            >
              {/* Curved upper glass / water dome specular catchlight */}
              <div
                className="pointer-events-none absolute inset-x-2 top-[2px] h-[44%] rounded-full"
                style={{
                  background: isAquaMirror
                    ? 'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.06) 100%)'
                    : isPureWater
                    ? 'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.04) 100%)'
                    : 'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 100%)',
                }}
              />

              {/* Bottom meniscus caustic refraction edge */}
              <div
                className="pointer-events-none absolute inset-x-3 bottom-[2px] h-[2.5px] rounded-full"
                style={{
                  background: isPureWater || isAquaMirror
                    ? 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.58) 50%, transparent 100%)'
                    : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                }}
              />
            </div>
          </motion.div>

          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                whileTap={{
                  scaleX: motionFx.stretch ? 1.1 : 0.94,
                  scaleY: motionFx.stretch ? 0.88 : 0.94,
                  rotate: motionFx.jiggle ? -2.8 : 0,
                }}
                transition={getMotionSpring(motionFx, 'default')}
                onClick={() => {
                  if (!didSwipeRef.current) {
                    selectTabWithHaptic(item.id);
                  }
                }}
                className={`pebble-spring relative z-10 flex flex-col items-center justify-center gap-0.5 h-[50px] rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] ${
                  isActive
                    ? 'text-white'
                    : 'oneui-text-secondary hover:oneui-text-primary'
                }`}
              >
                <motion.span
                  animate={
                    isActive
                      ? {
                          y: -1.5,
                          scale: motionFx.bounce ? 1.14 : 1.06,
                          rotate: motionFx.jiggle ? [0, -9, 7, -3.5, 0] : 0,
                        }
                      : { y: 0, scale: 1, rotate: 0 }
                  }
                  transition={
                    isActive && motionFx.jiggle
                      ? { duration: 0.44, ease: [0.22, 1, 0.36, 1] }
                      : getMotionSpring(motionFx, 'default')
                  }
                  className="material-symbols-rounded text-[21px]"
                  style={{
                    fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </motion.span>
                <span
                  className={`font-label text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-85'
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
}
