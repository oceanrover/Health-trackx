import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';
import { useScrollSentinel } from '../hooks/useIntersectionObserver';
import type { AppTab } from '../types/health';
import { getMotionSpring } from '../utils/uiCustomization';
import { LiquidBottomNav } from './LiquidBottomNav';

const NAV_ITEMS: { id: AppTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'analytics' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    weekDays,
    selectedDateKey,
    todayDateKey,
    selectDate,
    profile,
    settings,
    authUser,
    cloudSyncing,
    sensorStatus,
    enableMotionSensors,
  } = useHealth();

  const { sentinelRef, isScrolled } = useScrollSentinel();

  const orderedWeekDays = useMemo(() => {
    const sorted = [...weekDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    return sorted;
  }, [weekDays]);

  const avatarSrc = profile.photoDataUrl || authUser?.photoURL || null;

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
      {/* Desktop iOS Sidebar Liquid Glass Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 md:p-4 sticky top-0 h-screen">
        <div className="ios-glass-card ios-glass-hero flex-1 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 px-2 pt-1 mb-7">
              <div className="w-10 h-10 rounded-[13px] liquid-cta flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <path
                    d="M4 19.5H11L15 10L19.5 26L24 14.5L26.8 19.5H32"
                    stroke="#ffffff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <h2 className="ios-display-title text-[17px] font-bold oneui-text-primary leading-tight whitespace-nowrap">
                  Aether Health
                </h2>
                <p className="ios-micro-label oneui-text-secondary whitespace-nowrap">
                  Apple Health+ Studio
                </p>
              </div>
            </div>

            <nav aria-label="Primary desktop navigation" className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`pebble-spring relative flex items-center gap-3 px-3.5 min-h-[46px] rounded-[16px] text-[14px] font-semibold text-left whitespace-nowrap ${
                      active
                        ? 'text-white'
                        : 'oneui-text-secondary hover:oneui-text-primary hover:bg-white/5'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-lens"
                        transition={getMotionSpring(
                          settings.motionEffects,
                          'lens',
                          settings.reduceMotion
                        )}
                        className="absolute inset-0 rounded-[16px] liquid-cta"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className="material-symbols-rounded text-[20px] shrink-0 relative z-10"
                      style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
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
            className="pebble-spring oneui-subsurface p-3 flex items-center gap-3 text-left min-h-[58px] hover:opacity-90"
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-white/25"
              />
            ) : (
              <div className="w-10 h-10 rounded-full liquid-cta flex items-center justify-center text-[13px] font-bold text-white shrink-0">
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

        {/* Frosted Sticky Translucent Header Bar (Title + Avatar Pill + 7-Day Circular Strip) */}
        <header
          className={`sticky top-0 z-30 w-full transition-all duration-300 ${
            isScrolled
              ? 'ios-sticky-header shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)]'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="w-full max-w-[460px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6">
            {/* Top Bar: Collapsible iOS Navigation Title + Status / Avatar Pill */}
            <div
              className={`flex items-center justify-between gap-3 transition-all duration-200 ${
                isScrolled ? 'h-[50px]' : 'h-[58px] pt-1'
              }`}
            >
              <div className="min-w-0 flex flex-col justify-center">
                {!isScrolled && (
                  <span className="ios-micro-label oneui-text-secondary leading-none mb-1 truncate whitespace-nowrap block">
                    {getGreeting()}, {profile.firstName}
                  </span>
                )}
                <h1
                  className={`ios-display-title font-extrabold oneui-text-primary leading-none truncate transition-all duration-200 ${
                    isScrolled ? 'text-[20px] md:text-[22px]' : 'text-[25px] sm:text-[26px] md:text-[30px]'
                  }`}
                >
                  {activeTab === 'profile' ? (
                    <>
                      <span className="sm:hidden">Profile</span>
                      <span className="hidden sm:inline">{pageTitle}</span>
                    </>
                  ) : (
                    pageTitle
                  )}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
                  <button
                    type="button"
                    onClick={() => void enableMotionSensors()}
                    className="pebble-spring min-h-[38px] px-3 sm:px-3.5 rounded-full ios-glass-card text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    style={{ color: 'var(--accent-soft)' }}
                  >
                    <span className="material-symbols-rounded text-[15px]">sensors</span>
                    <span>Allow Steps</span>
                  </button>
                )}

                {authUser && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    title={authUser.email || 'Google Sync Connected'}
                    className="pebble-spring hidden sm:flex min-h-[38px] px-3.5 rounded-full ios-glass-card text-[11px] font-semibold items-center gap-1.5 whitespace-nowrap text-[#30D158]"
                  >
                    <span className="material-symbols-rounded text-[15px]">
                      {cloudSyncing ? 'sync' : 'cloud_done'}
                    </span>
                    <span>{cloudSyncing ? 'Syncing' : 'Synced'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  aria-label="Open profile and settings"
                  className="pebble-spring h-10 w-10 sm:w-auto sm:px-1.5 sm:pr-2.5 md:hidden rounded-full ios-glass-card flex items-center justify-center sm:justify-start gap-2"
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-white/25"
                    />
                  ) : (
                    <span
                      className="w-7 h-7 rounded-full liquid-cta flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                    >
                      {profile.initials}
                    </span>
                  )}
                  <span className="hidden sm:inline text-[11px] font-semibold oneui-text-primary max-w-[68px] truncate">
                    {profile.firstName}
                  </span>
                </button>
              </div>
            </div>

            {/* 7-Day Interactive Circular Calendar Strip Inside Frosted Sticky Header */}
            {activeTab !== 'profile' && (
              <div className="pb-2.5 pt-1">
                <div className="ios-glass-card rounded-full px-2 py-1.5 grid grid-cols-7 gap-1">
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
                        className={`pebble-spring relative min-h-[44px] py-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                          selected
                            ? 'text-white'
                            : isToday
                            ? 'oneui-text-primary hover:bg-white/5'
                            : 'oneui-text-secondary hover:oneui-text-primary hover:bg-white/5'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="week-day-pill"
                            transition={getMotionSpring(
                              settings.motionEffects,
                              'lens',
                              settings.reduceMotion
                            )}
                            className="absolute inset-0.5 rounded-full liquid-cta"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-[10px] font-semibold opacity-85 relative z-10 leading-none">
                          {day.dayLetter}
                        </span>
                        <span className="text-[13px] font-bold tabular-nums leading-none relative z-10">
                          {day.dayNumber}
                        </span>
                        <span
                          className={`w-1 h-1 rounded-full relative z-10 transition-opacity ${
                            hasActivity
                              ? selected
                                ? 'bg-white/90 opacity-100'
                                : 'bg-[var(--accent-primary)] opacity-85'
                              : 'opacity-0'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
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
}
