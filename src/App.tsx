import React, { Component, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AmbientMeshCanvas } from './components/AmbientMeshCanvas';
import { AppShell } from './components/AppShell';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DetailSheets } from './components/DetailSheets';
import { GoogleStartupScreen } from './components/GoogleStartupScreen';
import { MaterialDesignEffects } from './components/MaterialDesignEffects';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { StartupSplash } from './components/StartupSplash';
import { UndoToast } from './components/UndoToast';
import { UpdateBottomSheet } from './components/UpdateBottomSheet';
import { AppUpdaterProvider } from './hooks/useAppUpdater';
import { HealthProvider, useHealth } from './hooks/useHealth';
import { ActivityScreen } from './screens/ActivityScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import type { AppTab } from './types/health';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full oneui-canvas oneui-text-primary flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="liquid-sheet rounded-[32px] p-6 max-w-sm w-full flex flex-col gap-3">
            <h1 className="ios-display-title text-[22px] font-bold oneui-text-primary">
              Aether Health Recovery
            </h1>
            <p className="text-[13px] oneui-text-secondary">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pebble-spring liquid-cta min-h-[44px] rounded-full text-white text-[13px] font-semibold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppRoot() {
  const {
    activeTab,
    hasCompletedSetup,
    isHydrated,
    authUser,
    authReady,
    guestModeAccepted,
    settings,
    effectiveTheme,
  } = useHealth();

  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('autostart') !== '1';
  });
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [visitedTabs, setVisitedTabs] = useState<Record<AppTab, boolean>>(() => ({
    home: true,
    activity: false,
    insights: false,
    profile: false,
  }));

  useEffect(() => {
    setVisitedTabs((prev) => (prev[activeTab] ? prev : { ...prev, [activeTab]: true }));
    if (activeTab === 'activity') {
      const raf = window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
      return () => window.cancelAnimationFrame(raf);
    }
    return undefined;
  }, [activeTab]);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const autoCheckEnabled = !showSplash && isHydrated && authReady && hasCompletedSetup;

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <AppUpdaterProvider autoCheckEnabled={autoCheckEnabled}>
        <AmbientMeshCanvas
          activeTab={activeTab}
          effectiveTheme={effectiveTheme}
          designTheme={settings.designTheme}
          enabled={settings.ambientGlow}
          reduceMotion={settings.reduceMotion}
        />
        {settings.designTheme === 'snow_animated' && (
          <SnowfallCanvas
            effectiveTheme={effectiveTheme}
            reduceMotion={settings.reduceMotion}
          />
        )}
        <MaterialDesignEffects
          enabled={settings.designTheme === 'material_design' && !settings.reduceMotion}
        />

        <div className="relative z-[1]">
        {quotaExceeded && (
          <div
            role="alert"
            className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm sticky top-0 z-50 shadow-sm flex items-center justify-between gap-3"
          >
            <span className="flex-1 text-center">
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
            <button
              type="button"
              onClick={() => setQuotaExceeded(false)}
              aria-label="Dismiss maps quota alert"
              className="w-7 h-7 rounded-full hover:bg-amber-200/60 flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-rounded text-[16px]">close</span>
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {showSplash || !isHydrated || !authReady ? (
            <StartupSplash
              key="startup-splash"
              onComplete={() => setShowSplash(false)}
              effectiveTheme={effectiveTheme}
              reduceMotion={settings.reduceMotion}
            />
          ) : (
            <motion.div
              key="app-main-stage"
              initial={settings.reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: settings.reduceMotion ? 0.01 : 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {!authUser && !guestModeAccepted ? (
                <GoogleStartupScreen />
              ) : !hasCompletedSetup ? (
                <OnboardingFlow />
              ) : (
                <>
                  <AppShell>
                    {visitedTabs.home && (
                      <div
                        className={
                          activeTab === 'home'
                            ? settings.reduceMotion
                              ? 'block'
                              : 'block fast-tab-stage'
                            : 'hidden'
                        }
                        aria-hidden={activeTab !== 'home'}
                      >
                        <HomeScreen />
                      </div>
                    )}

                    {visitedTabs.activity && (
                      <div
                        className={
                          activeTab === 'activity'
                            ? settings.reduceMotion
                              ? 'block'
                              : 'block fast-tab-stage'
                            : 'hidden'
                        }
                        aria-hidden={activeTab !== 'activity'}
                      >
                        <ActivityScreen />
                      </div>
                    )}

                    {visitedTabs.insights && (
                      <div
                        className={
                          activeTab === 'insights'
                            ? settings.reduceMotion
                              ? 'block'
                              : 'block fast-tab-stage'
                            : 'hidden'
                        }
                        aria-hidden={activeTab !== 'insights'}
                      >
                        <InsightsScreen />
                      </div>
                    )}

                    {visitedTabs.profile && (
                      <div
                        className={
                          activeTab === 'profile'
                            ? settings.reduceMotion
                              ? 'block'
                              : 'block fast-tab-stage'
                            : 'hidden'
                        }
                        aria-hidden={activeTab !== 'profile'}
                      >
                        <SettingsScreen />
                      </div>
                    )}
                  </AppShell>

                  <DetailSheets />
                  <ConfettiBurst />
                  <UndoToast />
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!showSplash && isHydrated && <UpdateBottomSheet />}
        </div>
      </AppUpdaterProvider>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <HealthProvider>
        <AppRoot />
      </HealthProvider>
    </AppErrorBoundary>
  );
}
