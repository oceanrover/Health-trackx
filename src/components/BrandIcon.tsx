import React, { useId } from 'react';

interface BrandIconProps {
  size?: number;
  className?: string;
  rounded?: 'squircle' | 'circle';
  title?: string;
}

export function BrandIcon({
  size = 40,
  className = '',
  rounded = 'squircle',
  title,
}: BrandIconProps) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `ah-bg-${uid}`;
  const glowGradId = `ah-glow-${uid}`;
  const rimGradId = `ah-rim-${uid}`;
  const blueGradId = `ah-blue-${uid}`;
  const coralGradId = `ah-coral-${uid}`;
  const greenGradId = `ah-green-${uid}`;
  const waterGradId = `ah-water-${uid}`;
  const dropClipId = `ah-drop-${uid}`;
  const topSheenId = `ah-sheen-${uid}`;

  // Ring circumferences at r=168, r=138, r=108
  const outerC = 2 * Math.PI * 168; // ~1055.58
  const midC = 2 * Math.PI * 138;   // ~867.08
  const innerC = 2 * Math.PI * 108; // ~678.58

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={bgGradId} cx="50%" cy="32%" r="76%">
          <stop offset="0%" stopColor="#142343" />
          <stop offset="56%" stopColor="#091022" />
          <stop offset="100%" stopColor="#050914" />
        </radialGradient>

        <radialGradient id={glowGradId} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#0A84FF" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#0A84FF" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={rimGradId} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id={blueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0A84FF" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>

        <linearGradient id={coralGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF375F" />
          <stop offset="100%" stopColor="#FF7A59" />
        </linearGradient>

        <linearGradient id={greenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#30D158" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>

        <linearGradient id={waterGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#0A84FF" stopOpacity="0.96" />
        </linearGradient>

        <linearGradient id={topSheenId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <clipPath id={dropClipId}>
          <circle cx="256" cy="256" r="78" />
        </clipPath>
      </defs>

      {/* Squircle or circular Liquid Glass backdrop */}
      {rounded === 'circle' ? (
        <>
          <circle cx="256" cy="256" r="248" fill={`url(#${bgGradId})`} />
          <circle cx="256" cy="256" r="248" fill={`url(#${glowGradId})`} />
          <circle
            cx="256"
            cy="256"
            r="242"
            stroke={`url(#${rimGradId})`}
            strokeWidth="10"
          />
        </>
      ) : (
        <>
          <rect x="8" y="8" width="496" height="496" rx="116" fill={`url(#${bgGradId})`} />
          <rect x="8" y="8" width="496" height="496" rx="116" fill={`url(#${glowGradId})`} />
          <rect
            x="13"
            y="13"
            width="486"
            height="486"
            rx="111"
            stroke={`url(#${rimGradId})`}
            strokeWidth="10"
          />
        </>
      )}

      {/* Subtle frosted outer glass disc halo */}
      <circle
        cx="256"
        cy="256"
        r="204"
        fill="#FFFFFF"
        fillOpacity="0.045"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="4"
      />

      {/* Ring tracks */}
      <circle cx="256" cy="256" r="168" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="20" />
      <circle cx="256" cy="256" r="138" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="20" />
      <circle cx="256" cy="256" r="108" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="20" />

      {/* 3 Concentric Liquid Fitness Rings matching StartupSplash */}
      <g transform="rotate(-90 256 256)">
        <circle
          cx="256"
          cy="256"
          r="168"
          stroke={`url(#${blueGradId})`}
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={`${outerC * 0.86} ${outerC}`}
        />
        <circle
          cx="256"
          cy="256"
          r="138"
          stroke={`url(#${coralGradId})`}
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={`${midC * 0.78} ${midC}`}
        />
        <circle
          cx="256"
          cy="256"
          r="108"
          stroke={`url(#${greenGradId})`}
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={`${innerC * 0.82} ${innerC}`}
        />
      </g>

      {/* Center Liquid Droplet Core + Rising Wave + ECG */}
      <circle cx="256" cy="256" r="78" fill="#0B1429" fillOpacity="0.86" />
      <g clipPath={`url(#${dropClipId})`}>
        <path
          d="M168 248 C198 232 228 264 256 248 C284 232 314 264 344 248 L344 344 L168 344 Z"
          fill={`url(#${waterGradId})`}
        />
        <ellipse cx="256" cy="204" rx="52" ry="22" fill={`url(#${topSheenId})`} />
      </g>
      <circle
        cx="256"
        cy="256"
        r="78"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="4"
      />

      {/* Crisp ECG Waveform */}
      <path
        d="M196 260 H224 L238 226 L254 282 L270 238 L284 260 H316"
        stroke="#FFFFFF"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
