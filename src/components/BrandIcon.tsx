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
  const bgGradId = `ah-min-bg-${uid}`;
  const auraGradId = `ah-min-aura-${uid}`;
  const rimGradId = `ah-min-rim-${uid}`;
  const arcGradId = `ah-min-arc-${uid}`;
  const dotGradId = `ah-min-dot-${uid}`;
  const sheenGradId = `ah-min-sheen-${uid}`;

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
        <linearGradient id={bgGradId} x1="16%" y1="0%" x2="84%" y2="100%">
          <stop offset="0%" stopColor="#162238" />
          <stop offset="52%" stopColor="#0A101E" />
          <stop offset="100%" stopColor="#050811" />
        </linearGradient>

        <radialGradient id={auraGradId} cx="50%" cy="40%" r="58%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#0A84FF" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#0A84FF" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={rimGradId} x1="12%" y1="4%" x2="88%" y2="96%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id={arcGradId} x1="112" y1="384" x2="400" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A84FF" />
          <stop offset="48%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#30D158" />
        </linearGradient>

        <radialGradient id={dotGradId} cx="35%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#F0FDF4" />
          <stop offset="38%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#30D158" />
        </radialGradient>

        <linearGradient id={sheenGradId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {rounded === 'circle' ? (
        <>
          <circle cx="256" cy="256" r="248" fill={`url(#${bgGradId})`} />
          <circle cx="256" cy="256" r="248" fill={`url(#${auraGradId})`} />
          <circle cx="256" cy="256" r="242" stroke={`url(#${rimGradId})`} strokeWidth="10" />
        </>
      ) : (
        <>
          <rect x="8" y="8" width="496" height="496" rx="124" fill={`url(#${bgGradId})`} />
          <rect x="8" y="8" width="496" height="496" rx="124" fill={`url(#${auraGradId})`} />
          <rect
            x="38"
            y="24"
            width="436"
            height="196"
            rx="98"
            fill={`url(#${sheenGradId})`}
            opacity="0.45"
          />
          <rect
            x="13"
            y="13"
            width="486"
            height="486"
            rx="119"
            stroke={`url(#${rimGradId})`}
            strokeWidth="10"
          />
        </>
      )}

      {/* Minimal sculptural A-pulse arch */}
      <path
        d="M148 364L234 156C243 134 269 134 278 156L364 364"
        stroke={`url(#${arcGradId})`}
        strokeWidth="52"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Luminous vitality dot floating cleanly inside the arch */}
      <circle cx="256" cy="306" r="34" fill={`url(#${dotGradId})`} />
    </svg>
  );
}
