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
    const startOffset = settings.weekStart === 'sun' ? 0 : 1;
    return [...weekDays].sort((a, b) => {
      const da = new Date(`${a.dateKey}T12:00:00`).getDay();
      const db = new Date(`${b.dateKey}T12:00:00`).getDay();
      const oa = (da - startOffset + 7) % 7;
      const ob = (db - startOffset + 7) % 7;
      return oa - ob;
    });
  }, [weekDays, settings.weekStart]);

  const avatarSrc = profile.photoDataUrl || authUser?.photoURL || null;

  return (
    <div className="min-h-screen w-full oneui-canvas oneui-text-primary flex flex-col md:flex-row">
      {/* Desktop iOS Sidebar Glass Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 md:p-4 sticky top-0 h-screen">
        <div className="oneui-card flex-1 rounded-[30px] p-4 flex flex-col justify-between">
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
                <h1 className="font-display text-[17px] font-bold tracking-tight oneui-text-primary leading-tight whitespace-nowrap">
                  Aether Health
                </h1>
                <p className="font-label text-[11px] oneui-text-secondary whitespace-nowrap">
                  Vitals &amp; Cloud Sync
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
                    className={`pebble-spring relative flex items-center gap-3 px-3.5 min-h-[46px] rounded-[16px] font-label text-[14px] font-semibold text-left whitespace-nowrap ${
                      active
                        ? 'text-white'
                        : 'oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-lens"
                        transition={getMotionSpring(settings.motionEffects, 'lens')}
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
            className="pebble-spring oneui-subsurface rounded-[20px] p-3 flex items-center gap-3 text-left min-h-[58px] hover:bg-[var(--bg-hover)]"
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-white/25"
              />
            ) : (
              <div className="w-10 h-10 rounded-full liquid-cta flex items-center justify-center font-headline text-[13px] font-bold text-white shrink-0">
                {profile.initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-title text-[13px] font-semibold oneui-text-primary truncate">
                {profile.name}
              </p>
              <p className="font-label text-[11px] oneui-text-secondary truncate">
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

        {/* Slim iOS Sticky Frosted Bar (<= 54px on mobile for 15% sticky cap) */}
        <header
          className={`sticky top-0 z-30 w-full transition-all duration-200 ${
            isScrolled
              ? 'backdrop-blur-2xl bg-[var(--bg-dock)] border-b border-[var(--glass-border)] shadow-sm'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 h-[54px] flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="font-display text-[21px] md:text-[25px] font-extrabold tracking-tight oneui-text-primary truncate">
                {activeTab === 'home' && 'Today'}
                {activeTab === 'activity' && 'Activity'}
                {activeTab === 'insights' && 'Insights'}
                {activeTab === 'profile' && 'Profile & Settings'}
              </h1>
              <span className="hidden sm:inline font-label text-[12px] oneui-text-secondary whitespace-nowrap">
                · {getGreeting()}, {profile.firstName}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
                <button
                  type="button"
                  onClick={() => void enableMotionSensors()}
                  className="pebble-spring min-h-[38px] px-3.5 rounded-full oneui-card font-label text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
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
                  className="pebble-spring hidden sm:flex min-h-[38px] px-3.5 rounded-full oneui-card font-label text-[11px] font-semibold items-center gap-1.5 whitespace-nowrap text-[#25C77A]"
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
                className="pebble-spring w-10 h-10 rounded-full overflow-hidden oneui-card flex items-center justify-center md:hidden"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    className="font-headline text-[13px] font-bold"
                    style={{ color: 'var(--accent-soft)' }}
                  >
                    {profile.initials}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* iOS Frosted 7-day Calendar Pill Strip with Glowing Active Orb */}
        {activeTab !== 'profile' && (
          <div className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-1 pb-2.5">
            <div className="oneui-card rounded-[26px] p-1.5 grid grid-cols-7 gap-1">
              {orderedWeekDays.map((day) => {
                const selected = day.dateKey === selectedDateKey;
                const isToday = day.dateKey === todayDateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => selectDate(day.dateKey)}
                    className={`pebble-spring relative min-h-[46px] py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      selected
                        ? 'text-white'
                        : isToday
                        ? 'oneui-text-primary hover:bg-[var(--bg-elevated)]'
                        : 'oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="week-day-pill"
                        transition={getMotionSpring(settings.motionEffects, 'lens')}
                        className="absolute inset-0.5 rounded-full liquid-cta"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-label text-[10px] font-medium opacity-85 relative z-10">
                      {day.dayLetter}
                    </span>
                    <span className="font-mono text-[13px] font-bold tabular-nums leading-none relative z-10">
                      {day.dayNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <main className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-1 pb-28 md:pb-12 flex-1">
          {children}
        </main>
      </div>

      <LiquidBottomNav />
    </div>
  );
}
