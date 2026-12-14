import React from 'react';
import { motion } from 'motion/react';
import {
  SEMI_RING_STROKE_WIDTH,
  SEMI_RING_VIEWBOX_HEIGHT,
  SEMI_RING_VIEWBOX_WIDTH,
  type SemiCircleRingSpec,
} from '../utils/activityRings';

interface ActivitySemiRingsProps {
  rings: SemiCircleRingSpec[];
  stepsCount: number;
  stepPct: number;
  motionMoving?: boolean;
  greenColor: string;
}

export function ActivitySemiRings({
  rings,
  stepsCount,
  stepPct,
  motionMoving = false,
  greenColor,
}: ActivitySemiRingsProps) {
  return (
    <div
      className="relative w-full max-w-[264px] shrink-0 mx-auto md:mx-0 select-none"
      data-testid="activity-semi-rings"
    >
      <svg
        className="w-full h-auto block overflow-visible"
        viewBox={`0 0 ${SEMI_RING_VIEWBOX_WIDTH} ${SEMI_RING_VIEWBOX_HEIGHT}`}
        role="img"
        aria-label={`Activity rings: ${rings
          .map((r) => `${r.label} ${r.formattedValue} of ${r.formattedTarget}`)
          .join(', ')}`}
      >
        <defs>
          {rings.map((ring) => (
            <linearGradient
              key={ring.id}
              id={`liquid-semi-${ring.id}`}
              gradientUnits="userSpaceOnUse"
              x1={132 - ring.radius}
              y1="134"
              x2={132 + ring.radius}
              y2={134 - ring.radius}
            >
              <stop offset="0%" stopColor={ring.colorStart} />
              <stop offset="100%" stopColor={ring.colorEnd} />
            </linearGradient>
          ))}
        </defs>

        {rings.map((ring, idx) => (
          <g key={ring.id}>
            {/* Frosted translucent liquid track */}
            <path
              d={ring.pathD}
              fill="none"
              stroke={ring.trackTint}
              strokeWidth={SEMI_RING_STROKE_WIDTH}
              strokeLinecap="round"
            />

            {/* Primary liquid color fill */}
            <motion.path
              d={ring.pathD}
              fill="none"
              stroke={`url(#liquid-semi-${ring.id})`}
              strokeWidth={SEMI_RING_STROKE_WIDTH}
              strokeLinecap="round"
              strokeDasharray={ring.arcLength}
              initial={{ strokeDashoffset: ring.arcLength }}
              animate={{ strokeDashoffset: ring.strokeDashoffset }}
              transition={{
                duration: 0.7 + idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
            />

            {/* Subtle internal liquid refraction filament */}
            {ring.value > 0 && (
              <motion.path
                d={ring.pathD}
                fill="none"
                stroke="rgba(255, 255, 255, 0.24)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={ring.arcLength}
                initial={{ strokeDashoffset: ring.arcLength }}
                animate={{ strokeDashoffset: ring.strokeDashoffset }}
                transition={{
                  duration: 0.7 + idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            )}
          </g>
        ))}
      </svg>

      {/* Center readout nested cleanly inside the inner semi-circle */}
      <div className="absolute inset-x-0 bottom-1.5 flex flex-col items-center justify-end text-center pointer-events-none px-12">
        {motionMoving && (
          <span
            className="font-label text-[10px] font-semibold leading-none mb-0.5"
            style={{ color: greenColor }}
          >
            Moving
          </span>
        )}
        <span className="font-display text-[28px] leading-[31px] font-extrabold oneui-text-primary tabular-nums">
          {stepsCount.toLocaleString()}
        </span>
        <span className="font-label text-[11px] oneui-text-secondary mt-0.5 tabular-nums">
          {stepPct}% step goal
        </span>
      </div>
    </div>
  );
}
