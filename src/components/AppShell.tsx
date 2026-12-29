import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useActiveTab, useHealth } from '../hooks/useHealth';
import { useScrollSentinel } from '../hooks/useIntersectionObserver';
import type { AppTab } from '../types/health';
import { sanitizeImageSrc } from '../utils/inputSecurity';
import { getMotionSpring } from '../utils/uiCustomization';
import { BrandIcon } from './BrandIcon';
import { LiquidBottomNav } from './LiquidBottomNav';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export const AppShell = React.memo(function AppShell({ children }: { children: React.ReactNode }) {
  const { activeTab, setActiveTab } = useActiveTab();
  const {
    weekDays,
    selectedDateKey,
    todayDateKey,
    selectDate,
    profile,
    settings,
    authUser,
    cloudSyncing,
    sensorStatus,
    effectiveTheme,
    enableMotionSensors,
  } = useHealth();
  const isLight = effectiveTheme === 'light';
  const isMaterialTheme = settings.designTheme === 'material_design';

  const { sentinelRef, isScrolled } = useScrollSentinel();

  const orderedWeekDays = useMemo(() => {
    const sorted = [...weekDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    return sorted;
  }, [weekDays]);

  const avatarSrc = sanitizeImageSrc(profile.photoDataUrl || authUser?.photoURL);

  const pageTitle =
    activeTab === 'home'
      ? 'Today'
      : activeTab === 'activity'
      ? 'Activity'
      : activeTab === 'insights'
      ? 'Insights'
      : 'Profile & Settings';

  return (
    <div className="min-h-screen w-full oneui-text-primary flex flex-col md:flex-row relative">
      {/* Desktop Navigation Rail / M3 Navigation Drawer */}
      <aside
        className={`hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 sticky top-0 h-screen ${
          isMaterialTheme ? 'md:p-0 border-r' : 'md:p-4'
        }`}
        style={
          isMaterialTheme
            ? {
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
              }
            : undefined
        }
      >
        <div
          className={`flex-1 flex flex-col justify-between ${
            isMaterialTheme ? 'p-4' : 'ios-glass-card ios-glass-hero p-4'
          }`}
        >
          <div>
            <div className={`flex items-center gap-3 pt-1 mb-7 ${isMaterialTheme ? 'px-3' : 'px-2'}`}>
              <BrandIcon size={40} className="shrink-0 shadow-md" />
              <div className="min-w-0">
                <h2 className="ios-display-title text-[17px] font-bold oneui-text-primary leading-tight whitespace-nowrap">
                  Aether Health
                </h2>
                <p className="text-[11px] font-medium oneui-text-secondary whitespace-nowrap mt-0.5">
                  Personal Wellness
                </p>
              </div>
            </div>

            <nav aria-label="Primary desktop navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    style={
                      isMaterialTheme && active
                        ? { color: 'var(--md-on-secondary-container)' }
                        : undefined
                    }
                    className={`pebble-spring relative flex items-center gap-3.5 text-[14px] text-left whitespace-nowrap ${
                      isMaterialTheme
                        ? `px-4 min-h-[50px] rounded-full ${
                            active
                              ? 'font-bold'
                              : 'font-medium oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--md-state-hover)]'
                          }`
                        : `px-3.5 min-h-[46px] rounded-[16px] font-semibold ${
                            active
                              ? 'oneui-text-primary'
                              : 'oneui-text-secondary hover:oneui-text-primary hover:bg-white/5'
                          }`
                    }`}
                  >
                    {active && (
                      <span
                        className={
                          isMaterialTheme
                            ? 'absolute inset-0 rounded-full m3-drawer-pill'
                            : 'absolute inset-0 rounded-[16px]'
                        }
                        style={
                          isMaterialTheme
                            ? undefined
                            : {
                                backgroundColor: isLight
                                  ? 'rgba(15, 23, 42, 0.08)'
                                  : 'rgba(255, 255, 255, 0.08)',
                                border: isLight
                                  ? '1px solid rgba(15, 23, 42, 0.08)'
                                  : '1px solid rgba(255, 255, 255, 0.08)',
                              }
                        }
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className="material-symbols-rounded text-[21px] shrink-0 relative z-10"
                      style={{
                        fontVariationSettings: active
                          ? "'FILL' 1, 'wght' 500"
                          : "'FILL' 0, 'wght' 400",
                      }}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`pebble-spring oneui-subsurface p-3 flex items-center gap-3 text-left min-h-[58px] ${
              isMaterialTheme
                ? 'rounded-2xl hover:bg-[var(--md-state-hover)]'
                : isLight
                ? 'hover:bg-white/75'
                : 'hover:bg-white/[0.08]'
            }`}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className={`w-10 h-10 rounded-full object-cover shrink-0 ring-1 ${
                  isLight ? 'ring-black/10' : 'ring-white/20'
                }`}
              />
            ) : (
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 border"
                style={{
                  backgroundColor: isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(255, 255, 255, 0.08)',
                  borderColor: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)',
                  color: 'var(--text-primary)',
                }}
              >
                {profile.initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold oneui-text-primary truncate">
                {profile.name}
              </p>
              <p className="text-[11px] oneui-text-secondary truncate">
                {authUser
                  ? cloudSyncing
                    ? 'Syncing Cloud...'
                    : 'Google Cloud Active'
                  : 'Profile & Settings'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div ref={sentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />

        {/* Frosted Sticky Translucent Header Bar / M3 Top App Bar */}
        <header
          className={`sticky top-0 z-30 w-full transition-[background-color,border-color,box-shadow] duration-200 ${
            isScrolled
              ? isMaterialTheme
                ? 'border-b shadow-[0_6px_18px_-10px_rgba(0,0,0,0.28)]'
                : 'ios-sticky-header shadow-[0_10px_28px_-12px_rgba(0,0,0,0.48)]'
              : 'bg-transparent border-b border-transparent'
          }`}
          style={{
            paddingTop: 'var(--safe-top)',
            ...(isScrolled && isMaterialTheme
              ? {
                  backgroundColor: 'color-mix(in srgb, var(--md-surface-container) 94%, transparent)',
                  borderColor: 'var(--md-outline-variant)',
                }
              : undefined),
          }}
        >
          <div className="w-full max-w-[460px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6">
            {/* Minimal Top Bar matching clean hardware-monitor header */}
            <div className="flex items-center justify-between gap-3 h-[58px] py-1">
              <div className="min-w-0 flex flex-col justify-center">
                <h1 className="ios-display-title font-bold oneui-text-primary leading-none truncate text-[22px] sm:text-[24px] md:text-[26px] tracking-[-0.025em]">
                  {activeTab === 'home' ? (
                    'Aether Health'
                  ) : activeTab === 'profile' ? (
                    <>
                      <span className="sm:hidden">Profile</span>
                      <span className="hidden sm:inline">{pageTitle}</span>
                    </>
                  ) : (
                    pageTitle
                  )}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
                  <button
                    type="button"
                    onClick={() => void enableMotionSensors()}
                    aria-label="Enable step sensor"
                    title="Enable step sensor"
                    className={`pebble-spring h-10 w-10 rounded-full flex items-center justify-center transition-colors ${
                      isLight
                        ? 'text-slate-700 hover:bg-slate-900/[0.06]'
                        : 'text-white/80 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="material-symbols-rounded text-[21px]">sensors</span>
                  </button>
                )}

                {authUser && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    title={authUser.email || 'Google Sync Connected'}
                    aria-label={cloudSyncing ? 'Syncing cloud backup' : 'Cloud backup synced'}
                    className={`pebble-spring hidden sm:flex h-10 w-10 rounded-full items-center justify-center transition-colors ${
                      isLight
                        ? 'text-emerald-700 hover:bg-slate-900/[0.06]'
                        : 'text-[#66DA8E] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="material-symbols-rounded text-[20px]">
                      {cloudSyncing ? 'sync' : 'cloud_done'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  aria-label="Open profile and settings"
                  className={`pebble-spring h-10 w-10 md:hidden rounded-full flex items-center justify-center transition-colors ${
                    isLight ? 'hover:bg-slate-900/[0.06]' : 'hover:bg-white/[0.08]'
                  }`}
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      className={`w-7 h-7 rounded-full object-cover shrink-0 ring-1 ${
                        isLight ? 'ring-black/15' : 'ring-white/20'
                      }`}
                    />
                  ) : (
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 border"
                      style={{
                        backgroundColor: isLight
                          ? 'rgba(15, 23, 42, 0.08)'
                          : 'rgba(255, 255, 255, 0.1)',
                        borderColor: isLight
                          ? 'rgba(15, 23, 42, 0.1)'
                          : 'rgba(255, 255, 255, 0.12)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {profile.initials}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Quiet 7-Day Calendar Strip */}
            <div className={activeTab === 'profile' ? 'hidden' : 'pb-2 pt-0.5'}>
                <div className="ios-glass-card rounded-[20px] px-1.5 py-1 grid grid-cols-7 gap-1">
                  {orderedWeekDays.map((day) => {
                    const selected = day.dateKey === selectedDateKey;
                    const isToday = day.dateKey === todayDateKey;
                    const hasActivity = day.stepsCount > 0 || day.workouts.length > 0;
                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        onClick={() => selectDate(day.dateKey)}
                        aria-label={`${day.fullDateLabel}`}
                        className={`pebble-spring relative min-h-[42px] w-full max-w-[50px] mx-auto py-1 rounded-[14px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                          selected
                            ? 'font-bold'
                            : isMaterialTheme
                            ? isToday
                              ? 'oneui-text-primary hover:bg-[var(--md-state-hover)]'
                              : 'oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--md-state-hover)]'
                            : isToday
                            ? 'oneui-text-primary hover:bg-white/5'
                            : 'oneui-text-secondary hover:oneui-text-primary hover:bg-white/5'
                        }`}
                        style={
                          selected
                            ? {
                                color: isMaterialTheme
                                  ? 'var(--md-on-secondary-container)'
                                  : isLight
                                  ? '#059669'
                                  : '#66DA8E',
                              }
                            : undefined
                        }
                      >
                        {selected && (
                          <motion.span
                            layoutId="week-day-pill"
                            transition={getMotionSpring(
                              settings.motionEffects,
                              'lens',
                              settings.reduceMotion,
                              settings.designTheme
                            )}
                            className={`absolute inset-0.5 rounded-[12px] ${
                              isMaterialTheme ? 'm3-drawer-pill' : ''
                            }`}
                            style={
                              isMaterialTheme
                                ? undefined
                                : {
                                    backgroundColor: isLight
                                      ? 'rgba(5, 150, 105, 0.12)'
                                      : 'rgba(102, 218, 142, 0.14)',
                                    border: isLight
                                      ? '1px solid rgba(5, 150, 105, 0.22)'
                                      : '1px solid rgba(102, 218, 142, 0.22)',
                                  }
                            }
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-[10px] font-semibold opacity-80 relative z-10 leading-none">
                          {day.dayLetter}
                        </span>
                        <span className="text-[13px] font-bold tabular-nums leading-none relative z-10">
                          {day.dayNumber}
                        </span>
                        <span
                          className={`w-1 h-1 rounded-full relative z-10 transition-opacity ${
                            hasActivity
                              ? selected
                                ? isMaterialTheme
                                  ? 'bg-[var(--md-on-secondary-container)] opacity-90'
                                  : 'bg-[#66DA8E] opacity-100'
                                : 'bg-[#66DA8E] opacity-80'
                              : 'opacity-0'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
          </div>
        </header>

        {/* Generous bottom scroll clearance above floating Liquid Glass Tab Bar */}
        <main className="w-full max-w-[460px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-2 pb-[calc(110px+env(safe-area-inset-bottom))] md:pb-12 flex-1">
          {children}
        </main>
      </div>

      <LiquidBottomNav />
    </div>
  );
});
