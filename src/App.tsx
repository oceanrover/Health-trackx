import React, { Component, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
import { getMotionSpring } from './utils/uiCustomization';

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
            <h1 className="font-headline text-[20px] font-bold oneui-text-primary">
              Aether Health Recovery
            </h1>
            <p className="font-body text-[13px] oneui-text-secondary">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pebble-spring liquid-cta min-h-[44px] rounded-full text-white font-label text-[13px] font-semibold"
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
  } = useHealth();
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('autostart') !== '1';
  });
  const autoCheckEnabled = !showSplash && isHydrated && authReady && hasCompletedSetup;
  const tabTransition = getMotionSpring(settings.motionEffects, 'default');
  const tabInitial = settings.motionEffects.stretch
    ? { opacity: 0, y: 14, scaleX: 1.03, scaleY: 0.96 }
    : { opacity: 0, y: 12, scale: 0.98 };
  const tabAnimate = { opacity: 1, y: 0, scale: 1, scaleX: 1, scaleY: 1 };

  return (
    <AppUpdaterProvider autoCheckEnabled={autoCheckEnabled}>
      {showSplash || !isHydrated || !authReady ? (
        <AnimatePresence mode="wait">
          <StartupSplash key="startup-splash" onComplete={() => setShowSplash(false)} />
        </AnimatePresence>
      ) : !authUser && !guestModeAccepted ? (
        <GoogleStartupScreen />
      ) : !hasCompletedSetup ? (
        <OnboardingFlow />
      ) : (
        <>
          <AppShell>
            <AnimatePresence mode="wait">
              {activeTab === 'home' && (
                <motion.div
                  key="tab-home"
                  initial={tabInitial}
                  animate={tabAnimate}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={tabTransition}
                >
                  <HomeScreen />
                </motion.div>
              )}
              {activeTab === 'activity' && (
                <motion.div
                  key="tab-activity"
                  initial={tabInitial}
                  animate={tabAnimate}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={tabTransition}
                >
                  <ActivityScreen />
                </motion.div>
              )}
              {activeTab === 'insights' && (
                <motion.div
                  key="tab-insights"
                  initial={tabInitial}
                  animate={tabAnimate}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={tabTransition}
                >
                  <InsightsScreen />
                </motion.div>
              )}
              {activeTab === 'profile' && (
                <motion.div
                  key="tab-profile"
                  initial={tabInitial}
                  animate={tabAnimate}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={tabTransition}
                >
                  <SettingsScreen />
                </motion.div>
              )}
            </AnimatePresence>
          </AppShell>

          <DetailSheets />
          <ConfettiBurst />
          <UndoToast />
        </>
      )}

      {!showSplash && isHydrated && <UpdateBottomSheet />}
    </AppUpdaterProvider>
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
