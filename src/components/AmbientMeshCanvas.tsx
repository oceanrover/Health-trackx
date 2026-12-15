import React, { useMemo } from 'react';
import type { AppTab, ResolvedThemeMode } from '../types/health';

interface AmbientMeshCanvasProps {
  activeTab: AppTab;
  effectiveTheme: ResolvedThemeMode;
  enabled: boolean;
  reduceMotion: boolean;
}

const TAB_MESH_HUES: Record<AppTab, { primary: string; secondary: string; tertiary: string }> = {
  home: {
    primary: 'rgba(10, 132, 255, 0.24)',
    secondary: 'rgba(48, 209, 88, 0.16)',
    tertiary: 'rgba(90, 200, 250, 0.18)',
  },
  activity: {
    primary: 'rgba(48, 209, 88, 0.24)',
    secondary: 'rgba(10, 132, 255, 0.18)',
    tertiary: 'rgba(255, 159, 10, 0.14)',
  },
  insights: {
    primary: 'rgba(139, 92, 246, 0.24)',
    secondary: 'rgba(236, 72, 153, 0.16)',
    tertiary: 'rgba(56, 189, 248, 0.16)',
  },
  profile: {
    primary: 'rgba(56, 189, 248, 0.22)',
    secondary: 'rgba(99, 102, 241, 0.18)',
    tertiary: 'rgba(148, 163, 184, 0.14)',
  },
};

const LIGHT_TAB_MESH_HUES: Record<AppTab, { primary: string; secondary: string; tertiary: string }> = {
  home: {
    primary: 'rgba(56, 189, 248, 0.22)',
    secondary: 'rgba(129, 140, 248, 0.16)',
    tertiary: 'rgba(52, 211, 153, 0.14)',
  },
  activity: {
    primary: 'rgba(52, 211, 153, 0.22)',
    secondary: 'rgba(56, 189, 248, 0.18)',
    tertiary: 'rgba(251, 191, 36, 0.14)',
  },
  insights: {
    primary: 'rgba(167, 139, 250, 0.22)',
    secondary: 'rgba(244, 114, 182, 0.16)',
    tertiary: 'rgba(96, 165, 250, 0.16)',
  },
  profile: {
    primary: 'rgba(96, 165, 250, 0.2)',
    secondary: 'rgba(192, 132, 252, 0.14)',
    tertiary: 'rgba(148, 163, 184, 0.16)',
  },
};

export const AmbientMeshCanvas: React.FC<AmbientMeshCanvasProps> = ({
  activeTab,
  effectiveTheme,
  enabled,
  reduceMotion,
}) => {
  const timeTint = useMemo(() => {
    const hr = new Date().getHours();
    if (hr >= 5 && hr < 12) return 'morning';
    if (hr >= 12 && hr < 18) return 'day';
    return 'evening';
  }, []);

  const isLight = effectiveTheme === 'light';
  const isOled = effectiveTheme === 'amoled';
  const palette = isLight ? LIGHT_TAB_MESH_HUES[activeTab] : TAB_MESH_HUES[activeTab];

  const baseGradient = isLight
    ? 'linear-gradient(180deg, #F4F8FF 0%, #E8EFFA 55%, #EFF4FC 100%)'
    : isOled
    ? 'linear-gradient(180deg, #030408 0%, #010205 100%)'
    : timeTint === 'morning'
    ? 'linear-gradient(180deg, #0B1528 0%, #070D19 60%, #060A14 100%)'
    : 'linear-gradient(180deg, #091121 0%, #060B16 60%, #050811 100%)';

  const orbOpacity = !enabled ? 0 : isOled ? 0.42 : isLight ? 0.9 : 0.85;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700"
      style={{ background: baseGradient }}
    >
      {/* Primary organic atmospheric bloom (multi-stop gradient avoids heavy GPU Gaussian blur) */}
      <div
        className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute -left-[18%] -top-[12%] h-[62vw] max-h-[540px] w-[62vw] max-w-[540px] rounded-full transition-opacity duration-500`}
        style={{
          opacity: orbOpacity,
          willChange: reduceMotion ? undefined : 'transform',
          background: `radial-gradient(circle at 42% 42%, ${palette.primary} 0%, color-mix(in srgb, var(--accent-primary) 16%, transparent) 38%, color-mix(in srgb, var(--accent-primary) 6%, transparent) 60%, transparent 76%)`,
        }}
      />

      {/* Secondary counterweight bloom */}
      <div
        className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute -right-[14%] top-[22%] h-[54vw] max-h-[480px] w-[54vw] max-w-[480px] rounded-full transition-opacity duration-500`}
        style={{
          opacity: orbOpacity,
          animationDelay: '-6s',
          willChange: reduceMotion ? undefined : 'transform',
          background: `radial-gradient(circle at 55% 45%, ${palette.secondary} 0%, color-mix(in srgb, var(--accent-secondary) 14%, transparent) 40%, color-mix(in srgb, var(--accent-secondary) 5%, transparent) 62%, transparent 78%)`,
        }}
      />

      {/* Lower horizon bloom so floating glass dock catches subtle depth */}
      <div
        className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute bottom-[-16%] left-[18%] h-[48vw] max-h-[420px] w-[66vw] max-w-[620px] rounded-full transition-opacity duration-500`}
        style={{
          opacity: orbOpacity * 0.8,
          animationDelay: '-11s',
          willChange: reduceMotion ? undefined : 'transform',
          background: `radial-gradient(circle at 50% 50%, ${palette.tertiary} 0%, color-mix(in srgb, var(--accent-soft) 10%, transparent) 44%, transparent 74%)`,
        }}
      />
    </div>
  );
};
