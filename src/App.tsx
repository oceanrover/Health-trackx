import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppShell } from './components/AppShell';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DetailSheets } from './components/DetailSheets';
import { OnboardingFlow } from './components/OnboardingFlow';
import { StartupSplash } from './components/StartupSplash';
import { UndoToast } from './components/UndoToast';
import { HealthProvider, useHealth } from './hooks/useHealth';
import { ActivityScreen } from './screens/ActivityScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

function AppRoot() {
  const { activeTab, hasCompletedSetup, isHydrated } = useHealth();
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash || !isHydrated) {
    return (
      <AnimatePresence mode="wait">
        <StartupSplash key="startup-splash" onComplete={() => setShowSplash(false)} />
      </AnimatePresence>
    );
  }

  if (!hasCompletedSetup) {
    return <OnboardingFlow />;
  }

  return (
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
      <ConfettiBurst />
      <UndoToast />
    </>
  );
}

export default function App() {
  return (
    <HealthProvider>
      <AppRoot />
    </HealthProvider>
  );
}
