import React, { useEffect, useId, useMemo } from 'react';
import { motion } from 'motion/react';
import { triggerBackHaptic, triggerSectionHaptic } from '../services/sensors/sensorBridge';
import { buildScallopPath, buildWavyPath, clampProgress } from '../utils/m3Expressive';

/**
 * Material 3 Expressive 10-lobe scalloped shape container for hero icons & status badges.
 */
export function M3ExpressiveBadge({
  icon,
  color,
  size = 56,
  filled = false,
  spin = false,
  className = '',
}: {
  icon: string;
  color: string;
  size?: number;
  filled?: boolean;
  spin?: boolean;
  className?: string;
}) {
  const path = useMemo(() => buildScallopPath(64, 10, 0.075), []);
  const iconSize = Math.round(size * 0.44);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full"
        style={{
          color,
        }}
      >
        <path
          d={path}
          fill={color}
          fillOpacity={0.16}
          stroke={color}
          strokeOpacity={0.28}
          strokeWidth="1.5"
        />
      </svg>
      <span
        className={`material-symbols-rounded absolute leading-none ${spin ? 'animate-spin' : ''}`}
        style={{
          fontSize: iconSize,
          color,
          fontVariationSettings: filled
            ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24"
            : "'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 24",
        }}
      >
        {icon}
      </span>
    </div>
  );
}

/**
 * Material 3 Expressive Wavy Linear Progress Indicator (determinate or indeterminate).
 */
export function M3WavyProgress({
  value = 0,
  indeterminate = false,
  color = 'var(--accent-primary)',
  trackColor = 'var(--border-subtle)',
  height = 14,
  className = '',
}: {
  value?: number;
  indeterminate?: boolean;
  color?: string;
  trackColor?: string;
  height?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const clipId = `m3-wave-clip-${uid}`;
  const clamped = clampProgress(value);
  const viewW = 280;
  const wavePath = useMemo(() => buildWavyPath(viewW + 48, height, 24, 3.1, 0), [height]);
  const fillWidth = indeterminate ? viewW * 0.48 : Math.max(clamped > 0 ? 14 : 0, viewW * clamped);

  return (
    <div
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`relative w-full overflow-hidden flex items-center ${className}`}
      style={{ height }}
    >
      {/* Flat rounded inactive track + stop indicator dot */}
      <span
        aria-hidden="true"
        className="w-full h-[4px] rounded-full"
        style={{ backgroundColor: trackColor }}
      />
      {!indeterminate && clamped < 0.99 && (
        <span
          aria-hidden="true"
          className="absolute right-0 w-[4px] h-[4px] rounded-full"
          style={{ backgroundColor: color, opacity: 0.7 }}
        />
      )}

      {/* Expressive scrolling wavy active segment */}
      <svg
        viewBox={`0 0 ${viewW} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <motion.rect
              y={0}
              height={height}
              rx={height / 2}
              initial={false}
              animate={
                indeterminate
                  ? { x: [-viewW * 0.45, viewW * 1.0], width: viewW * 0.46 }
                  : { x: 0, width: fillWidth }
              }
              transition={
                indeterminate
                  ? { duration: 1.4, ease: [0.4, 0, 0.2, 1], repeat: Infinity }
                  : { type: 'spring', stiffness: 220, damping: 26 }
              }
            />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <motion.path
            d={wavePath}
            fill="none"
            stroke={color}
            strokeWidth="3.6"
            strokeLinecap="round"
            animate={{ x: [0, -24] }}
            transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }}
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Full-screen Material 3 Expressive pushed page wrapper.
 * Replaces floating pop-up modals and bottom-sheet dialogs with native page navigation.
 */
export function M3ExpressivePage({
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
  trailing,
  reduceMotion = false,
  children,
  scrollRef,
  maxWidthClass = 'max-w-3xl',
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  backLabel?: string;
  trailing?: React.ReactNode;
  reduceMotion?: boolean;
  children: React.ReactNode;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    void triggerSectionHaptic();
  }, []);

  return (
    <motion.div
      role="region"
      aria-label={title}
      initial={reduceMotion ? false : { x: '100%', opacity: 0.98 }}
      animate={{ x: 0, opacity: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { x: '100%', opacity: 0.98 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 320, damping: 34, mass: 0.82 }
      }
      style={{
        boxShadow: '-14px 0 38px rgba(0, 0, 0, 0.34)',
      }}
      className="fixed inset-0 z-50 flex flex-col oneui-canvas oneui-text-primary will-change-transform"
    >
      {/* Sticky Material 3 Expressive Top App Bar */}
      <header
        className="shrink-0 w-full border-b oneui-divider sticky top-0 z-20"
        style={{
          paddingTop: 'var(--safe-top)',
          backgroundColor: 'var(--glass-sticky-bg)',
          backdropFilter: 'blur(18px)',
        }}
      >
        <div
          className={`w-full ${maxWidthClass} mx-auto px-4 md:px-6 h-[64px] flex items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
              onClick={() => {
                void triggerBackHaptic();
                onBack();
              }}
              aria-label={backLabel}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-white/[0.06] active:bg-white/[0.1]"
              style={{
                backgroundColor: 'var(--m3e-chip-bg)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span
                className="material-symbols-rounded text-[21px] oneui-text-primary leading-none"
                style={{ fontVariationSettings: "'FILL' 0, 'wght' 500" }}
                aria-hidden="true"
              >
                arrow_back
              </span>
            </motion.button>

            <div className="min-w-0">
              <h1 className="ios-display-title text-[20px] sm:text-[22px] font-bold oneui-text-primary leading-tight tracking-[-0.02em] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11.5px] oneui-text-secondary truncate leading-tight mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {trailing && <div className="shrink-0 flex items-center gap-2">{trailing}</div>}
        </div>
      </header>

      {/* Scrollable full-page content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        <div
          className={`w-full ${maxWidthClass} mx-auto px-4 md:px-6 pt-4 pb-[calc(44px+env(safe-area-inset-bottom))] flex flex-col gap-4`}
        >
          {children}
        </div>
      </div>
    </motion.div>
  );
}
