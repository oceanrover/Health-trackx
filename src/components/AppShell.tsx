import React from 'react';
import { useHealth } from '../context/HealthContext';
import type { AppTab } from '../types/health';
import { LiquidBottomNav, type NavItem } from './LiquidBottomNav';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenWorkoutModal: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'activity', label: 'Activity', icon: 'directions_run' },
  { id: 'insights', label: 'Insights', icon: 'monitoring' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenWorkoutModal,
  children,
}: AppShellProps) {
  const {
    profile,
    currentDay,
    allDays,
    todayDateKey,
    selectedDateKey,
    setSelectedDateKey,
  } = useHealth();

  const greetingName = profile.name ? `, ${profile.firstName}` : '';

  const screenTitles: Record<AppTab, { kicker: string; title: string }> = {
    home: { kicker: currentDay.fullDateLabel, title: `Welcome${greetingName}` },
    activity: { kicker: currentDay.fullDateLabel, title: 'Activity & Sensors' },
    insights: { kicker: currentDay.fullDateLabel, title: 'Health Insights' },
    profile: { kicker: 'Sensors & targets', title: 'Profile & Goals' },
  };

  const { kicker, title } = screenTitles[activeTab];

  return (
    <div className="min-h-screen w-full oneui-canvas text-[#FAFAFC] flex flex-col">
      {/* Desktop Top Bar (3-Zone Contract: Brand — 4 Single-Line Links — 1 Primary Action) */}
      <header className="hidden md:flex items-center justify-between gap-8 w-full max-w-6xl mx-auto px-8 py-5 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="pebble-spring font-display text-xl font-bold tracking-tight text-[#FAFAFC] whitespace-nowrap shrink-0 hover:text-[#3E91FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0381FE] rounded-md"
        >
          Aether Health
        </button>

        <nav aria-label="Desktop primary navigation" className="flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`pebble-spring relative py-2 font-label text-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0381FE] rounded-md ${
                  isActive
                    ? 'text-[#3E91FF] font-semibold'
                    : 'text-[#9898A2] hover:text-[#FAFAFC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#0381FE]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenWorkoutModal}
            className="pebble-spring inline-flex items-center justify-center gap-2 rounded-full bg-[#0381FE] text-white px-5 py-2.5 font-label text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E91FF]"
          >
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
              sensors
            </span>
            <span>Track Session</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="w-full max-w-[430px] md:max-w-6xl mx-auto flex-1 flex flex-col px-4 md:px-8 pt-8 md:pt-8 pb-32 md:pb-14">
        {/* One UI Viewing Header */}
        <div className="flex items-end justify-between mb-5 md:mb-7 px-1">
          <div>
            <p className="font-label text-[13px] leading-4 text-[#9898A2] mb-1">
              {kicker}
              {activeTab !== 'profile' && selectedDateKey === todayDateKey ? ' · Today' : ''}
            </p>
            <h1 className="font-headline text-[30px] md:text-[34px] leading-[36px] md:leading-[40px] tracking-[-0.4px] font-bold text-[#FAFAFC] [text-wrap:balance]">
              {title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Open Profile and Goals"
            className={`pebble-spring w-11 h-11 rounded-full flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0381FE] shrink-0 ${
              activeTab === 'profile'
                ? 'bg-[#0381FE] text-white'
                : 'bg-[#17171A] border border-white/[0.08] text-[#3E91FF] hover:bg-[#222227]'
            }`}
          >
            <span className="font-title text-[15px] font-bold">
              {profile.initials}
            </span>
          </button>
        </div>

        {/* One UI 7-Day Real Calendar Date Selector Strip */}
        {activeTab !== 'profile' && (
          <div
            role="tablist"
            aria-label="Select day"
            className="grid grid-cols-7 gap-1.5 mb-5 md:mb-6 md:max-w-md"
          >
            {allDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              const isToday = day.dateKey === todayDateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  className={`pebble-spring min-h-[46px] py-1.5 px-1 rounded-[18px] flex flex-col items-center justify-center border focus-visible:outline-2 focus-visible:outline-[#0381FE] ${
                    isSelected
                      ? 'bg-[#0381FE] text-white border-[#3E91FF]/60 shadow-[0_6px_16px_rgba(3,129,254,0.35)]'
                      : 'bg-[#17171A] text-[#9898A2] border-white/[0.05] hover:bg-[#202025] hover:text-[#FAFAFC]'
                  }`}
                >
                  <span className="font-label text-[10px] leading-3 uppercase tracking-[0.3px] opacity-85">
                    {day.dayLetter}
                  </span>
                  <span className="font-mono text-[13px] leading-4 font-semibold tabular-nums mt-0.5">
                    {day.dayNumber}
                  </span>
                  {isToday && !isSelected && <span className="sr-only">Today</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 flex flex-col">{children}</main>
      </div>

      {/* Mobile Floating One UI Pill Dock with Liquid Swipe */}
      <LiquidBottomNav
        items={NAV_ITEMS}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
      />
    </div>
  );
}
