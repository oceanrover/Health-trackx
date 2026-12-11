import React, { useMemo } from 'react';
import { useHealth } from '../hooks/useHealth';
import { useScrollSentinel } from '../hooks/useIntersectionObserver';
import type { AppTab } from '../types/health';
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
      {/* Desktop Navigation Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 md:border-r oneui-divider md:px-5 md:py-7 justify-between sticky top-0 h-screen">
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <svg className="w-9 h-9 shrink-0" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <rect width="36" height="36" rx="11" fill="var(--bg-elevated)" />
              <path
                d="M6 19.5H12L15.5 11L19.5 25L23.5 15L26 19.5H30"
                stroke="var(--accent-primary)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-extrabold tracking-tight oneui-text-primary leading-tight whitespace-nowrap">
                Aether Health
              </h1>
              <p className="font-label text-[11px] oneui-text-secondary whitespace-nowrap">
                Sensor &amp; Cloud Wellness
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
                  onClick={() => setActiveTab(item.id)}
                  className={`pebble-spring flex items-center gap-3 px-3.5 min-h-[46px] rounded-[16px] font-label text-[14px] font-semibold text-left whitespace-nowrap ${
                    active
                      ? 'text-white'
                      : 'oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--bg-elevated)]'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          boxShadow: '0 6px 16px var(--accent-glow)',
                        }
                      : undefined
                  }
                >
                  <span
                    className="material-symbols-rounded text-[20px] shrink-0"
                    style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="pebble-spring oneui-card p-3 flex items-center gap-3 text-left min-h-[56px]"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-headline text-[13px] font-bold text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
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
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div ref={sentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />

        {/* Slim Sticky Top Header (<= 54px on mobile for 15% sticky cap) */}
        <header
          className={`sticky top-0 z-30 w-full transition-colors duration-200 ${
            isScrolled
              ? 'backdrop-blur-xl bg-[var(--bg-dock)] border-b oneui-divider'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 h-[54px] flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="font-display text-[20px] md:text-[24px] font-extrabold tracking-tight oneui-text-primary truncate">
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
                  className="pebble-spring min-h-[38px] px-3 rounded-full oneui-subsurface font-label text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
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
                  className="pebble-spring hidden sm:flex min-h-[38px] px-3 rounded-full oneui-subsurface font-label text-[11px] font-semibold items-center gap-1.5 whitespace-nowrap text-[#25C77A]"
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

        {/* Clean 7-day Horizontal Date Selector */}
        {activeTab !== 'profile' && (
          <div className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-1 pb-2.5">
            <div className="oneui-card px-1.5 py-1.5 grid grid-cols-7 gap-1">
              {orderedWeekDays.map((day) => {
                const selected = day.dateKey === selectedDateKey;
                const isToday = day.dateKey === todayDateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => selectDate(day.dateKey)}
                    className={`pebble-spring min-h-[44px] py-1.5 rounded-[14px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      selected
                        ? 'text-white'
                        : isToday
                        ? 'oneui-text-primary hover:bg-[var(--bg-elevated)]'
                        : 'oneui-text-secondary hover:oneui-text-primary hover:bg-[var(--bg-elevated)]'
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            boxShadow: '0 4px 12px var(--accent-glow)',
                          }
                        : undefined
                    }
                  >
                    <span className="font-label text-[10px] font-medium opacity-80">
                      {day.dayLetter}
                    </span>
                    <span className="font-mono text-[13px] font-bold tabular-nums leading-none">
                      {day.dayNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <main className="w-full max-w-[440px] md:max-w-4xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-1 pb-24 md:pb-12 flex-1">
          {children}
        </main>
      </div>

      <LiquidBottomNav />
    </div>
  );
}
