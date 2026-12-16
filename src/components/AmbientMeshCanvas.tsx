import React, { useMemo } from 'react';
import type { AppTab, DesignThemeMode, ResolvedThemeMode } from '../types/health';

interface AmbientMeshCanvasProps {
  activeTab: AppTab;
  effectiveTheme: ResolvedThemeMode;
  designTheme: DesignThemeMode;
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
  designTheme,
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
  const isMaterial = designTheme === 'material_design';
  const isSnow = designTheme === 'snow_animated';
  const palette = isLight ? LIGHT_TAB_MESH_HUES[activeTab] : TAB_MESH_HUES[activeTab];

  const baseGradient = isMaterial
    ? isLight
      ? 'linear-gradient(180deg, #F4F7FC 0%, #EDF2FA 100%)'
      : isOled
      ? 'linear-gradient(180deg, #060709 0%, #030406 100%)'
      : 'linear-gradient(180deg, #111318 0%, #14171E 100%)'
    : isSnow
    ? isLight
      ? 'linear-gradient(180deg, #DCEBFF 0%, #EBF4FF 55%, #F5F9FF 100%)'
      : isOled
      ? 'linear-gradient(180deg, #030914 0%, #05101F 100%)'
      : 'linear-gradient(180deg, #061222 0%, #0B1D33 55%, #071426 100%)'
    : isLight
    ? 'linear-gradient(180deg, #F4F8FF 0%, #E8EFFA 55%, #EFF4FC 100%)'
    : isOled
    ? 'linear-gradient(180deg, #030408 0%, #010205 100%)'
    : timeTint === 'morning'
    ? 'linear-gradient(180deg, #0B1528 0%, #070D19 60%, #060A14 100%)'
    : 'linear-gradient(180deg, #091121 0%, #060B16 60%, #050811 100%)';

  const orbOpacity = isMaterial ? 0 : !enabled ? 0 : isOled ? 0.42 : isLight ? 0.9 : 0.85;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500"
      style={{ background: baseGradient }}
    >
      {isMaterial ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 18% 8%, color-mix(in srgb, var(--accent-primary) 8%, transparent) 0%, transparent 52%)'
              : 'radial-gradient(circle at 18% 8%, color-mix(in srgb, var(--accent-primary) 10%, transparent) 0%, transparent 54%)',
          }}
        />
      ) : isSnow ? (
        <>
          <div
            className="pointer-events-none absolute -top-[18%] left-[10%] h-[55vw] max-h-[520px] w-[80vw] rounded-full"
            style={{
              background: isLight
                ? 'radial-gradient(circle, rgba(147, 197, 253, 0.34) 0%, rgba(186, 230, 253, 0.14) 46%, transparent 74%)'
                : 'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(125, 211, 252, 0.08) 46%, transparent 74%)',
            }}
          />
          <div
            className="pointer-events-none absolute bottom-[-18%] right-[-8%] h-[48vw] max-h-[440px] w-[62vw] rounded-full"
            style={{
              background: isLight
                ? 'radial-gradient(circle, rgba(191, 219, 254, 0.32) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(147, 197, 253, 0.16) 0%, transparent 72%)',
            }}
          />
        </>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
};
