import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { AppTab } from '../types/health';

export interface NavItem {
  id: AppTab;
  label: string;
  icon: string;
}

interface LiquidBottomNavProps {
  items: NavItem[];
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function LiquidBottomNav({ items, activeTab, onSelectTab }: LiquidBottomNavProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeTab)
  );

  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState<number>(activeIndex);
  const [velocityStretch, setVelocityStretch] = useState(0);
  const [travelStretch, setTravelStretch] = useState(0);

  const pointerStartXRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const didDragRef = useRef(false);
  const prevIndexRef = useRef(activeIndex);
  const travelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isDragging) {
      const distance = Math.abs(activeIndex - prevIndexRef.current);
      if (distance > 0) {
        setTravelStretch(Math.min(0.26, distance * 0.1));
        if (travelTimerRef.current) window.clearTimeout(travelTimerRef.current);
        travelTimerRef.current = window.setTimeout(() => {
          setTravelStretch(0);
        }, 200);
      }
      prevIndexRef.current = activeIndex;
      setDragProgress(activeIndex);
    }
  }, [activeIndex, isDragging]);

  useEffect(() => {
    return () => {
      if (travelTimerRef.current) window.clearTimeout(travelTimerRef.current);
    };
  }, []);

  const getProgressFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return activeIndex;
    const rect = track.getBoundingClientRect();
    const slotWidth = rect.width / items.length;
    const rawProgress = (clientX - rect.left - slotWidth / 2) / slotWidth;
    return Math.max(0, Math.min(items.length - 1, rawProgress));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStartXRef.current = e.clientX;
    pointerIdRef.current = e.pointerId;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    didDragRef.current = false;

    setIsDragging(true);
    setVelocityStretch(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - pointerStartXRef.current;

    if (!didDragRef.current && Math.abs(deltaX) > 6) {
      didDragRef.current = true;
      const track = trackRef.current;
      if (track && pointerIdRef.current !== null && !track.hasPointerCapture(pointerIdRef.current)) {
        track.setPointerCapture(pointerIdRef.current);
      }
    }

    if (!didDragRef.current) return;

    const nextProgress = getProgressFromClientX(e.clientX);

    const now = performance.now();
    const dt = Math.max(8, now - lastTimeRef.current);
    const instantVel = (e.clientX - lastXRef.current) / dt;
    velocityRef.current = velocityRef.current * 0.6 + instantVel * 0.4;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    const stretch = Math.min(0.28, Math.abs(velocityRef.current) * 0.22);
    setVelocityStretch(stretch);
    setDragProgress(nextProgress);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const track = trackRef.current;
    if (track && track.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }

    setIsDragging(false);
    setVelocityStretch(0);
    pointerIdRef.current = null;

    if (didDragRef.current) {
      const flickBias =
        Math.abs(velocityRef.current) > 0.35 ? Math.sign(velocityRef.current) * 0.38 : 0;
      const targetIndex = Math.max(
        0,
        Math.min(items.length - 1, Math.round(dragProgress + flickBias))
      );
      setDragProgress(targetIndex);
      const targetTab = items[targetIndex]?.id;
      if (targetTab && targetTab !== activeTab) {
        onSelectTab(targetTab);
      }
    }
  };

  const previewIndex = isDragging ? Math.round(dragProgress) : activeIndex;
  const activeStretch = isDragging ? velocityStretch : travelStretch;
  const scaleX = 1 + activeStretch;
  const scaleY = 1 - activeStretch * 0.28;

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[358px] z-40 rounded-full oneui-dock p-1.5 select-none"
    >
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="aether-liquid-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative grid grid-cols-4 items-center touch-none"
      >
        {/* One UI Blue Liquid Gooey Aura */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden rounded-full"
          style={{ filter: 'url(#aether-liquid-goo)' }}
        >
          <motion.div
            animate={{
              left: `${(dragProgress / items.length) * 100}%`,
              scaleX: 0.92 + activeStretch * 0.65,
              scaleY: 0.88,
            }}
            transition={{
              type: 'spring',
              stiffness: 240,
              damping: 22,
              mass: 0.9,
            }}
            style={{ width: `${100 / items.length}%` }}
            className="absolute top-0 bottom-0 rounded-full bg-[#0381FE]/55"
          />

          <motion.div
            animate={{
              left: `${(dragProgress / items.length) * 100}%`,
              scaleX: scaleX * 0.98,
              scaleY,
            }}
            transition={
              isDragging
                ? { type: 'spring', stiffness: 700, damping: 38, mass: 0.4 }
                : { type: 'spring', stiffness: 380, damping: 24, mass: 0.7 }
            }
            style={{ width: `${100 / items.length}%` }}
            className="absolute top-0 bottom-0 rounded-full bg-[#0381FE]"
          />
        </div>

        {/* Crisp One UI Active Pill */}
        <motion.div
          aria-hidden="true"
          animate={{
            left: `${(dragProgress / items.length) * 100}%`,
            scaleX,
            scaleY,
          }}
          transition={
            isDragging
              ? { type: 'spring', stiffness: 700, damping: 38, mass: 0.4 }
              : { type: 'spring', stiffness: 380, damping: 24, mass: 0.7 }
          }
          style={{ width: `${100 / items.length}%` }}
          className="absolute top-0 bottom-0 rounded-full pointer-events-none bg-gradient-to-b from-[#2B96FF] to-[#0381FE] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_18px_rgba(3,129,254,0.45)]"
        />

        {/* Tab Buttons */}
        {items.map((item, idx) => {
          const isHighlighted = previewIndex === idx;
          const isCurrent = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (didDragRef.current) return;
                onSelectTab(item.id);
              }}
              aria-current={isCurrent ? 'page' : undefined}
              className={`pebble-spring relative z-10 w-full min-h-[46px] flex flex-col items-center justify-center py-1.5 rounded-full focus-visible:outline-2 focus-visible:outline-[#3E91FF] ${
                isHighlighted
                  ? 'text-white'
                  : 'text-[#9898A2] hover:text-[#FAFAFC]'
              }`}
            >
              <span
                className="material-symbols-rounded text-[21px] transition-transform duration-150"
                style={{
                  fontVariationSettings: isHighlighted ? "'FILL' 1" : "'FILL' 0",
                }}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-[11px] leading-[14px] tracking-[0.2px] whitespace-nowrap font-medium">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
