import React, { Component, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AmbientMeshCanvas } from './components/AmbientMeshCanvas';
import { AppShell } from './components/AppShell';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DetailSheets } from './components/DetailSheets';
import { GoogleStartupScreen } from './components/GoogleStartupScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { StartupSplash } from './components/StartupSplash';
import { UndoToast } from './components/UndoToast';
import { UpdateBottomSheet } from './components/UpdateBottomSheet';
import { AppUpdaterProvider } from './hooks/useAppUpdater';
import { HealthProvider, useHealth } from './hooks/useHealth';
import { ActivityScreen } from './screens/ActivityScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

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

  const autoCheckEnabled = !showSplash && isHydrated && authReady && hasCompletedSetup;
  const tabTransition = settings.reduceMotion
    ? { duration: 0.01 }
    : settings.motionEffects.bounce
    ? { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const }
    : { duration: 0.12, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <AppUpdaterProvider autoCheckEnabled={autoCheckEnabled}>
      <AmbientMeshCanvas
        activeTab={activeTab}
        effectiveTheme={effectiveTheme}
        enabled={settings.ambientGlow}
        reduceMotion={settings.reduceMotion}
      />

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
                    <motion.div
                      key={activeTab}
                      initial={settings.reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={tabTransition}
                      style={{ willChange: 'transform, opacity' }}
                    >
                      {activeTab === 'home' && <HomeScreen />}
                      {activeTab === 'activity' && <ActivityScreen />}
                      {activeTab === 'insights' && <InsightsScreen />}
                      {activeTab === 'profile' && <SettingsScreen />}
                    </motion.div>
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
