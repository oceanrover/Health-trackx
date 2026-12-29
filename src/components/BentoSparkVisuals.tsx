import React, { useId } from 'react';

/**
 * Horizontal pill progress bar with diagonal hatched remainder track,
 * inspired by clean hardware telemetry tiles.
 */
export function HatchedProgressBar({
  ratio,
  color,
  trackColor = 'rgba(255, 255, 255, 0.14)',
  height = 8,
}: {
  ratio: number;
  color: string;
  trackColor?: string;
  height?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const pct = clamped > 0 ? Math.max(5, Math.round(clamped * 100)) : 0;

  return (
    <div
      className="relative w-full overflow-hidden rounded-full"
      style={{ height }}
      aria-hidden="true"
    >
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
        <defs>
          <pattern
            id={`hatch-${uid}`}
            width="8"
            height="8"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="2.8"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" rx={height / 2} fill={trackColor} opacity="0.35" />
        <rect width="100%" height="100%" rx={height / 2} fill={`url(#hatch-${uid})`} />
      </svg>
      {pct > 0 && (
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-300 ease-out"
          style={{
            width: `${pct}%`,
            backgroundColor: color,
          }}
        />
      )}
    </div>
  );
}

/**
 * Dual-segment horizontal rounded bar for comparing two complementary metrics side-by-side.
 */
export function DualSplitBar({
  leftRatio,
  rightRatio,
  leftColor = '#ECC164',
  rightColor = '#A7B4F8',
  height = 8,
}: {
  leftRatio: number;
  rightRatio: number;
  leftColor?: string;
  rightColor?: string;
  height?: number;
}) {
  const safeLeft = Math.max(0, Number.isFinite(leftRatio) ? leftRatio : 0);
  const safeRight = Math.max(0, Number.isFinite(rightRatio) ? rightRatio : 0);
  const total = safeLeft + safeRight;

  const leftFlex = total > 0 ? Math.max(12, Math.round((safeLeft / total) * 100)) : 50;
  const rightFlex = total > 0 ? Math.max(12, 100 - leftFlex) : 50;
  const isEmpty = total === 0;

  return (
    <div className="flex items-center gap-1.5 w-full" style={{ height }} aria-hidden="true">
      <div
        className="h-full rounded-full transition-all duration-300 ease-out"
        style={{
          flex: `${leftFlex} 1 0%`,
          backgroundColor: isEmpty ? 'rgba(236, 193, 100, 0.28)' : leftColor,
        }}
      />
      <div
        className="h-full rounded-full transition-all duration-300 ease-out"
        style={{
          flex: `${rightFlex} 1 0%`,
          backgroundColor: isEmpty ? 'rgba(167, 180, 248, 0.28)' : rightColor,
        }}
      />
    </div>
  );
}

/**
 * Smooth bezier sparkline with soft low-light vertical gradient area wash,
 * designed to sit flush along the bottom edge of a bento tile.
 */
export function AreaSparkline({
  values,
  color,
  height = 38,
  idleCurve = false,
  className = '',
}: {
  values: number[];
  color: string;
  height?: number;
  idleCurve?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const hasRealData = values.some((v) => v > 0);
  const safeValues = hasRealData
    ? values
    : idleCurve
    ? [0.18, 0.22, 0.16, 0.26, 0.2, 0.24, 0.18]
    : [0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06];

  const max = Math.max(0.01, ...safeValues);
  const min = hasRealData ? Math.min(...safeValues) : 0;
  const span = Math.max(0.01, max - min * 0.6);

  const w = 160;
  const h = 44;
  const padTop = 6;
  const padBottom = 2;
  const usableH = h - padTop - padBottom;

  const points = safeValues.map((v, i) => {
    const x = safeValues.length > 1 ? (i / (safeValues.length - 1)) * w : w / 2;
    const norm = hasRealData ? Math.max(0, Math.min(1, (v - min * 0.6) / span)) : v;
    const y = h - padBottom - norm * usableH;
    return { x, y };
  });

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M 0,${pts[0].y} L ${w},${pts[0].y}`;
    let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` C ${cx.toFixed(1)},${prev.y.toFixed(1)} ${cx.toFixed(1)},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
    }
    return d;
  };

  const lineD = buildSmoothPath(points);
  const areaD = `${lineD} L ${w},${h} L 0,${h} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={`w-full block ${className}`}
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={hasRealData ? '0.26' : '0.1'} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#area-${uid})`} />
      <path
        d={lineD}
        fill="none"
        stroke={color}
        strokeOpacity={hasRealData ? 0.92 : 0.36}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Compact history bar strip matching the clean dot + vertical pill bar cadence.
 * Zero values render as calm tiny muted dots; active values render as rounded vertical pill bars.
 */
export function PillBarHistory({
  values,
  primaryColor = '#66DA8E',
  secondaryColor = '#70C2FF',
  height = 36,
  selectedIndex,
  labels,
  onSelectIndex,
}: {
  values: number[];
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  selectedIndex?: number;
  labels?: string[];
  onSelectIndex?: (idx: number) => void;
}) {
  const max = Math.max(1, ...values);

  return (
    <div
      className="flex items-end justify-between gap-1.5 w-full"
      style={{ height }}
    >
      {values.map((val, idx) => {
        const isZero = val <= 0;
        const barPct = isZero ? 0 : Math.max(24, Math.round((val / max) * 100));
        const isSelected = selectedIndex === idx;
        const barColor =
          idx % 2 === 0 ? primaryColor : secondaryColor;

        const barContent = (
          <div className="flex flex-col items-center justify-end w-full h-full">
            {isZero ? (
              <span
                className="w-[5px] h-[5px] rounded-full mb-1 transition-transform"
                style={{
                  backgroundColor: isSelected
                    ? primaryColor
                    : 'rgba(148, 163, 184, 0.38)',
                }}
              />
            ) : (
              <span
                className="w-[5px] sm:w-[6px] rounded-full transition-all duration-300"
                style={{
                  height: `${barPct}%`,
                  backgroundColor: barColor,
                  opacity: isSelected ? 1 : 0.78,
                }}
              />
            )}
          </div>
        );

        if (onSelectIndex) {
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectIndex(idx);
              }}
              aria-label={labels?.[idx] ?? `Day ${idx + 1}: ${val}`}
              className="flex-1 h-full flex items-end justify-center rounded-md focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] hover:opacity-100 cursor-pointer"
            >
              {barContent}
            </button>
          );
        }

        return (
          <div key={idx} className="flex-1 h-full flex items-end justify-center">
            {barContent}
          </div>
        );
      })}
    </div>
  );
}
