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
          <div className="oneui-card rounded-[28px] p-6 max-w-sm w-full flex flex-col gap-3">
            <h1 className="font-headline text-[20px] font-bold oneui-text-primary">
              Aether Health Recovery
            </h1>
            <p className="font-body text-[13px] oneui-text-secondary">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pebble-spring min-h-[44px] rounded-full text-white font-label text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--accent-primary)' }}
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
  } = useHealth();
  const [showSplash, setShowSplash] = useState(true);
  const autoCheckEnabled =
    !showSplash && isHydrated && authReady && hasCompletedSetup && (Boolean(authUser) || guestModeAccepted);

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
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <HomeScreen />
                </motion.div>
              )}
              {activeTab === 'activity' && (
                <motion.div
                  key="tab-activity"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <ActivityScreen />
                </motion.div>
              )}
              {activeTab === 'insights' && (
                <motion.div
                  key="tab-insights"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <InsightsScreen />
                </motion.div>
              )}
              {activeTab === 'profile' && (
                <motion.div
                  key="tab-profile"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <SettingsScreen />
                </motion.div>
              )}
            </AnimatePresence>
          </AppShell>

          <DetailSheets />
          <UpdateBottomSheet />
          <ConfettiBurst />
          <UndoToast />
        </>
      )}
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
