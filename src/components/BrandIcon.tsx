import React, { useId } from 'react';

interface BrandIconProps {
  size?: number;
  className?: string;
  rounded?: 'squircle' | 'circle';
  title?: string;
}

/**
 * Minimalist Aether Health emblem:
 * deep matte slate surface, calm blue-to-mint open vitality ring,
 * and a crisp rounded pulse line centered inside.
 */
export function BrandIcon({
  size = 40,
  className = '',
  rounded = 'squircle',
  title,
}: BrandIconProps) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `ah-bg-${uid}`;
  const rimGradId = `ah-rim-${uid}`;
  const ringGradId = `ah-ring-${uid}`;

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
        <linearGradient id={bgGradId} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#121C2E" />
          <stop offset="55%" stopColor="#0B1220" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>

        <linearGradient id={rimGradId} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#94A3B8" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient
          id={ringGradId}
          x1="120"
          y1="140"
          x2="392"
          y2="372"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      {rounded === 'circle' ? (
        <>
          <circle cx="256" cy="256" r="248" fill={`url(#${bgGradId})`} />
          <circle cx="256" cy="256" r="243" stroke={`url(#${rimGradId})`} strokeWidth="8" />
        </>
      ) : (
        <>
          <rect x="8" y="8" width="496" height="496" rx="124" fill={`url(#${bgGradId})`} />
          <rect
            x="12"
            y="12"
            width="488"
            height="488"
            rx="120"
            stroke={`url(#${rimGradId})`}
            strokeWidth="8"
          />
        </>
      )}

      {/* Subtle matte full ring track */}
      <circle
        cx="256"
        cy="256"
        r="138"
        stroke="#94A3B8"
        strokeOpacity="0.16"
        strokeWidth="30"
      />

      {/* Calm open vitality ring arc (approx 265 deg) */}
      <circle
        cx="256"
        cy="256"
        r="138"
        stroke={`url(#${ringGradId})`}
        strokeWidth="30"
        strokeLinecap="round"
        strokeDasharray="630 868"
        transform="rotate(-135 256 256)"
      />

      {/* Crisp minimal pulse line centered inside the ring */}
      <path
        d="M170 264H202L236 196L276 318L306 264H342"
        stroke="#F1F5F9"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
