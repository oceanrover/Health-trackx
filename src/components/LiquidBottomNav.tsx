import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { triggerLightHaptic } from '../services/sensors/sensorBridge';
import type { AppTab } from '../types/health';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export function LiquidBottomNav() {
  const { activeTab, setActiveTab } = useHealth();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerDownRef = useRef(false);
  const didSwipeRef = useRef(false);
  const startXRef = useRef(0);
  const startIndexRef = useRef(0);

  const [dragFraction, setDragFraction] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndex = NAV_ITEMS.findIndex((i) => i.id === activeTab);
  const displayIndex = dragFraction ?? activeIndex;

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
    startIndexRef.current = activeIndex;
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

  const pillScaleX = isDragging ? 1.12 : 1;
  const pillScaleY = isDragging ? 0.92 : 1;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] md:hidden z-40">
      <nav
        aria-label="Primary navigation"
        className="oneui-dock rounded-[34px] p-1.5 select-none touch-pan-y"
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishGesture(e.clientX)}
          onPointerCancel={() => finishGesture()}
          className="relative grid grid-cols-4 items-center"
        >
          {/* Spring / Bouncy Sliding Active Pill */}
          <motion.div
            aria-hidden="true"
            animate={{
              x: `${displayIndex * 100}%`,
              scaleX: pillScaleX,
              scaleY: pillScaleY,
            }}
            transition={
              isDragging
                ? { type: 'spring', stiffness: 700, damping: 38, mass: 0.5 }
                : { type: 'spring', stiffness: 420, damping: 21, mass: 0.85 }
            }
            className="absolute inset-y-0 left-0 w-1/4 p-0.5 pointer-events-none"
          >
            <motion.div
              key={activeTab}
              initial={{ scaleX: 0.86, scaleY: 0.94 }}
              animate={{ scaleX: [0.86, 1.07, 1], scaleY: [0.94, 1.03, 1] }}
              transition={{ duration: 0.38, ease: [0.34, 1.56, 0.64, 1] }}
              className="w-full h-full rounded-[26px]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                boxShadow: '0 8px 20px var(--accent-glow)',
              }}
            />
          </motion.div>

          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (!didSwipeRef.current) {
                    selectTabWithHaptic(item.id);
                  }
                }}
                className={`relative z-10 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[54px] rounded-[26px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent-soft)] ${
                  isActive
                    ? 'text-white'
                    : 'oneui-text-secondary hover:oneui-text-primary'
                }`}
              >
                <motion.span
                  animate={
                    isActive
                      ? { scale: [1, 1.28, 1.05], y: -1 }
                      : { scale: 1, y: 0 }
                  }
                  transition={{
                    type: 'spring',
                    stiffness: 460,
                    damping: 17,
                    mass: 0.7,
                  }}
                  className="material-symbols-rounded text-[22px]"
                  style={{
                    fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </motion.span>
                <span className="font-label text-[10px] leading-none font-semibold tracking-wide">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
