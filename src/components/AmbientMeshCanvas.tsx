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
    primary: 'rgba(203, 213, 225, 0.045)',
    secondary: 'rgba(148, 163, 184, 0.03)',
    tertiary: 'rgba(100, 116, 139, 0.025)',
  },
  activity: {
    primary: 'rgba(186, 206, 198, 0.04)',
    secondary: 'rgba(148, 163, 184, 0.03)',
    tertiary: 'rgba(100, 116, 139, 0.025)',
  },
  insights: {
    primary: 'rgba(196, 196, 218, 0.04)',
    secondary: 'rgba(148, 163, 184, 0.028)',
    tertiary: 'rgba(100, 116, 139, 0.025)',
  },
  profile: {
    primary: 'rgba(203, 213, 225, 0.04)',
    secondary: 'rgba(148, 163, 184, 0.026)',
    tertiary: 'rgba(100, 116, 139, 0.022)',
  },
};

const LIGHT_TAB_MESH_HUES: Record<AppTab, { primary: string; secondary: string; tertiary: string }> = {
  home: {
    primary: 'rgba(255, 255, 255, 0.45)',
    secondary: 'rgba(203, 213, 225, 0.2)',
    tertiary: 'rgba(226, 232, 240, 0.18)',
  },
  activity: {
    primary: 'rgba(255, 255, 255, 0.42)',
    secondary: 'rgba(203, 213, 225, 0.18)',
    tertiary: 'rgba(226, 232, 240, 0.16)',
  },
  insights: {
    primary: 'rgba(255, 255, 255, 0.42)',
    secondary: 'rgba(203, 213, 225, 0.18)',
    tertiary: 'rgba(226, 232, 240, 0.16)',
  },
  profile: {
    primary: 'rgba(255, 255, 255, 0.42)',
    secondary: 'rgba(203, 213, 225, 0.18)',
    tertiary: 'rgba(226, 232, 240, 0.16)',
  },
};

export const AmbientMeshCanvas: React.FC<AmbientMeshCanvasProps> = React.memo(({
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
    ? 'var(--md-surface)'
    : isSnow
    ? isLight
      ? 'linear-gradient(180deg, #E2ECF7 0%, #EEF4FA 55%, #F4F7FB 100%)'
      : isOled
      ? 'linear-gradient(180deg, #040811 0%, #060D19 100%)'
      : 'linear-gradient(180deg, #08121E 0%, #0C1826 55%, #07101B 100%)'
    : isLight
    ? 'linear-gradient(180deg, #F5F7FA 0%, #ECEFF4 55%, #F1F4F8 100%)'
    : isOled
    ? '#000000'
    : timeTint === 'morning'
    ? 'linear-gradient(180deg, #030505 0%, #000000 58%, #000000 100%)'
    : '#000000';

  const orbOpacity = isMaterial ? 0 : !enabled ? 0 : isOled ? 0.2 : isLight ? 0.65 : 0.26;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ background: baseGradient }}
    >
      {isMaterial ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 18% 0%, rgba(255, 255, 255, 0.35) 0%, transparent 50%)'
              : 'radial-gradient(circle at 18% 0%, rgba(255, 255, 255, 0.025) 0%, transparent 50%)',
          }}
        />
      ) : isSnow ? (
        <>
          <div
            className="pointer-events-none absolute -top-[18%] left-[12%] h-[50vw] max-h-[480px] w-[76vw] rounded-full"
            style={{
              background: isLight
                ? 'radial-gradient(circle, rgba(255, 255, 255, 0.32) 0%, rgba(219, 234, 254, 0.12) 48%, transparent 74%)'
                : 'radial-gradient(circle, rgba(203, 213, 225, 0.055) 0%, rgba(148, 163, 184, 0.02) 48%, transparent 74%)',
            }}
          />
          <div
            className="pointer-events-none absolute bottom-[-16%] right-[-6%] h-[42vw] max-h-[380px] w-[58vw] rounded-full"
            style={{
              background: isLight
                ? 'radial-gradient(circle, rgba(203, 213, 225, 0.16) 0%, transparent 72%)'
                : 'radial-gradient(circle, rgba(148, 163, 184, 0.03) 0%, transparent 72%)',
            }}
          />
        </>
      ) : enabled ? (
        <>
          {/* Natural low-light overhead key wash */}
          <div
            className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute -left-[16%] -top-[14%] h-[60vw] max-h-[520px] w-[62vw] max-w-[540px] rounded-full`}
            style={{
              opacity: orbOpacity,
              willChange: reduceMotion ? undefined : 'transform',
              background: `radial-gradient(circle at 42% 42%, ${palette.primary} 0%, transparent 72%)`,
            }}
          />

          {/* Subtle cool counterweight fill */}
          <div
            className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute -right-[14%] top-[24%] h-[52vw] max-h-[440px] w-[52vw] max-w-[440px] rounded-full`}
            style={{
              opacity: orbOpacity,
              animationDelay: '-6s',
              willChange: reduceMotion ? undefined : 'transform',
              background: `radial-gradient(circle at 55% 45%, ${palette.secondary} 0%, transparent 74%)`,
            }}
          />

          {/* Faint lower horizon gradient so frosted bottom bar reads depth naturally */}
          <div
            className={`${reduceMotion ? '' : 'ambient-mesh-orb'} absolute bottom-[-16%] left-[18%] h-[44vw] max-h-[380px] w-[64vw] max-w-[600px] rounded-full`}
            style={{
              opacity: orbOpacity * 0.65,
              animationDelay: '-11s',
              willChange: reduceMotion ? undefined : 'transform',
              background: `radial-gradient(circle at 50% 50%, ${palette.tertiary} 0%, transparent 72%)`,
            }}
          />
        </>
      ) : null}
    </div>
  );
});
