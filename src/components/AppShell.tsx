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
      {/* Desktop Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 md:border-r oneui-divider md:px-5 md:py-7 justify-between sticky top-0 h-screen">
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <div
              className="w-10 h-10 rounded-[14px] flex items-center justify-center text-white shadow-md"
              style={{
                background: 'linear-gradient(135deg, var(--accent-primary), #25C77A)',
              }}
            >
              <span className="material-symbols-rounded text-[21px]">ecg_heart</span>
            </div>
            <div>
              <h1 className="font-display text-[17px] font-bold tracking-tight oneui-text-primary leading-tight">
                Aether Health
              </h1>
              <p className="font-label text-[11px] oneui-text-secondary">
                Hardware Wellness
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
                  className={`pebble-spring flex items-center gap-3 px-4 py-3 rounded-[18px] font-label text-[14px] font-semibold text-left ${
                    active
                      ? 'text-white'
                      : 'oneui-text-secondary hover:oneui-text-primary hover:oneui-card'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          boxShadow: '0 8px 20px var(--accent-glow)',
                        }
                      : undefined
                  }
                >
                  <span
                    className="material-symbols-rounded text-[20px]"
                    style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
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
          className="pebble-spring oneui-card rounded-[22px] p-3.5 flex items-center gap-3 text-left"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={profile.name}
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-headline text-[14px] font-bold text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {profile.initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-title text-[14px] font-semibold oneui-text-primary truncate">
              {profile.name}
            </p>
            <p className="font-label text-[11px] oneui-text-secondary truncate">
              {authUser
                ? cloudSyncing
                  ? 'Syncing Google Cloud...'
                  : 'Google Sync Connected'
                : 'Settings & Health Connect'}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div ref={sentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />

        <header
          className={`sticky top-0 z-30 w-full transition-all duration-200 ${
            isScrolled
              ? 'backdrop-blur-xl bg-[var(--bg-dock)] border-b oneui-divider shadow-sm'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="w-full max-w-[430px] md:max-w-3xl mx-auto px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-label text-[12px] oneui-text-secondary">
                {getGreeting()}, {profile.firstName}
              </p>
              <h1 className="font-display text-[22px] md:text-[26px] font-bold tracking-tight oneui-text-primary truncate">
                {activeTab === 'home' && 'Today'}
                {activeTab === 'activity' && 'Activity & Workouts'}
                {activeTab === 'insights' && 'Insights & Reports'}
                {activeTab === 'profile' && 'Profile & Settings'}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
                <button
                  type="button"
                  onClick={() => void enableMotionSensors()}
                  className="pebble-spring h-9 px-3 rounded-full oneui-card font-label text-[11px] font-semibold flex items-center gap-1.5"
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
                  className="pebble-spring hidden sm:flex h-9 px-3 rounded-full oneui-card font-label text-[11px] font-semibold items-center gap-1.5"
                  style={{ color: '#25C77A' }}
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

        {/* 7-day Compact One UI Calendar Strip (on Home, Activity, Insights) */}
        {activeTab !== 'profile' && (
          <div className="w-full max-w-[430px] md:max-w-3xl mx-auto px-4 pt-1 pb-2">
            <div className="grid grid-cols-7 gap-1.5">
              {orderedWeekDays.map((day) => {
                const selected = day.dateKey === selectedDateKey;
                const isToday = day.dateKey === todayDateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => selectDate(day.dateKey)}
                    className={`pebble-spring py-2 rounded-[18px] flex flex-col items-center justify-center gap-0.5 border ${
                      selected
                        ? 'text-white border-transparent'
                        : 'oneui-card oneui-text-secondary hover:oneui-text-primary'
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            boxShadow: '0 6px 16px var(--accent-glow)',
                          }
                        : undefined
                    }
                  >
                    <span className="font-label text-[10px] font-medium opacity-80">
                      {day.dayLetter}
                    </span>
                    <span className="font-mono text-[13px] font-bold tabular-nums">
                      {day.dayNumber}
                    </span>
                    {isToday && (
                      <span
                        className="w-1 h-1 rounded-full"
                        style={{
                          backgroundColor: selected ? '#FFFFFF' : 'var(--accent-soft)',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <main className="w-full max-w-[430px] md:max-w-3xl mx-auto px-4 pt-2 pb-28 md:pb-12 flex-1">
          {children}
        </main>
      </div>

      <LiquidBottomNav />
    </div>
  );
}
