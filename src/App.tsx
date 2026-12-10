import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ActivityWorkoutLog } from './components/ActivityWorkoutLog';
import { AppShell } from './components/AppShell';
import { HealthInsights } from './components/HealthInsights';
import { HomeDashboard } from './components/HomeDashboard';
import { LogFuelModal } from './components/LogFuelModal';
import { LogWorkoutModal } from './components/LogWorkoutModal';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProfileGoals } from './components/ProfileGoals';
import { StartupSplash } from './components/StartupSplash';
import { UndoToast } from './components/UndoToast';
import { HealthProvider, useHealth } from './context/HealthContext';
import type { AppTab } from './types/health';

function AetherApp() {
  const { hasCompletedSetup } = useHealth();
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [fuelModalOpen, setFuelModalOpen] = useState(false);

  return (
    <AnimatePresence mode="wait">
      {showSplash ? (
        <StartupSplash key="startup-splash" onComplete={() => setShowSplash(false)} />
      ) : !hasCompletedSetup ? (
        <motion.div
          key="onboarding"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <OnboardingFlow />
        </motion.div>
      ) : (
        <motion.div
          key="main-app"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          <AppShell
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onOpenWorkoutModal={() => setWorkoutModalOpen(true)}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1"
              >
                {activeTab === 'home' && <HomeDashboard />}
                {activeTab === 'activity' && (
                  <ActivityWorkoutLog onOpenWorkoutModal={() => setWorkoutModalOpen(true)} />
                )}
                {activeTab === 'insights' && (
                  <HealthInsights onOpenFuelModal={() => setFuelModalOpen(true)} />
                )}
                {activeTab === 'profile' && <ProfileGoals />}
              </motion.div>
            </AnimatePresence>
          </AppShell>

          <LogWorkoutModal open={workoutModalOpen} onClose={() => setWorkoutModalOpen(false)} />
          <LogFuelModal open={fuelModalOpen} onClose={() => setFuelModalOpen(false)} />
          <UndoToast />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <HealthProvider>
      <AetherApp />
    </HealthProvider>
  );
}
