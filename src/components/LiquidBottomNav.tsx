import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { triggerLightHaptic } from '../services/sensors/sensorBridge';
import type { AppTab } from '../types/health';
import { getBottomLensMotion } from '../utils/uiCustomization';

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
  const displayIndex = dragFraction ?? activeIndex;

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      const steps = Math.max(1, Math.abs(activeIndex - prevIndexRef.current));
      prevIndexRef.current = activeIndex;
      setTravelSteps(steps);
      if (!isDragging && !settings.reduceMotion) {
        setIsSwitching(true);
        const timer = window.setTimeout(() => setIsSwitching(false), 200);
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
    settings.reduceMotion
  );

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
          // Ignore on synthetic pointer events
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
    <div
      className="fixed left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[424px] md:hidden z-40"
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="Primary navigation"
        className="ios-glass-pill-frame rounded-full p-1.5 select-none touch-pan-y overflow-hidden"
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishGesture(e.clientX)}
          onPointerCancel={() => finishGesture()}
          className="relative grid grid-cols-4 items-center"
        >
          {/* Spring-physics Sliding Liquid Glass Indicator Pill */}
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
              className="w-full h-full rounded-full"
              style={{
                background:
                  'linear-gradient(180deg, color-mix(in srgb, var(--accent-primary) 86%, #ffffff 14%) 0%, var(--accent-primary) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 8px 18px -6px color-mix(in srgb, var(--accent-primary) 55%, transparent)',
              }}
            />
          </motion.div>

          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                whileTap={settings.reduceMotion ? undefined : { scale: 0.92 }}
                onClick={() => {
                  if (!didSwipeRef.current) {
                    selectTabWithHaptic(item.id);
                  }
                }}
                style={{
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                }}
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 h-[50px] rounded-full transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] hover:opacity-100"
              >
                <span
                  className={`material-symbols-rounded text-[21px] transition-transform duration-200 ${
                    isActive ? '-translate-y-0.5 scale-105' : ''
                  }`}
                  style={{
                    fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span
                  className={`text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-90'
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
