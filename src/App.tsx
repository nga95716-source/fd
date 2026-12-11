/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LogWeightModal } from './components/LogWeightModal';
import { ProfileSyncModal } from './components/ProfileSyncModal';
import { QuickLogSheetModal } from './components/QuickLogSheetModal';
import { ForgeProvider } from './context/ForgeContext';
import { BodyWeightPhotosPage } from './pages/BodyWeightPhotosPage';
import { LevelUpMilestonesPage } from './pages/LevelUpMilestonesPage';
import { LiftTrackingPage } from './pages/LiftTrackingPage';
import { MacrosMealsPage } from './pages/MacrosMealsPage';
import { ManualWorkoutBuilderPage } from './pages/ManualWorkoutBuilderPage';
import { ProgressHomePage } from './pages/ProgressHomePage';
import type { AppRoute } from './types/forge';

function ForgeAppContent() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>('wk-upper-power');
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [logWeightOpen, setLogWeightOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [addPhotoSignal, setAddPhotoSignal] = useState(0);
  const [logMealSignal, setLogMealSignal] = useState(0);

  const handleNavigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell
      route={route}
      onNavigate={handleNavigate}
      onOpenQuickLog={() => setQuickLogOpen(true)}
      onOpenProfile={() => setProfileOpen(true)}
      hideBottomNav={route === 'manual-workout'}
    >
      {route === 'home' && (
        <ProgressHomePage
          onNavigate={handleNavigate}
          onSelectWorkout={(id) => setActiveWorkoutId(id)}
          onOpenLogWeight={() => setLogWeightOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />
      )}

      {route === 'lifts' && (
        <LiftTrackingPage
          activeWorkoutId={activeWorkoutId}
          onNavigate={handleNavigate}
        />
      )}

      {route === 'manual-workout' && (
        <ManualWorkoutBuilderPage
          onNavigate={handleNavigate}
          onWorkoutCreated={(id) => setActiveWorkoutId(id)}
        />
      )}

      {route === 'body' && (
        <BodyWeightPhotosPage
          onOpenLogWeight={() => setLogWeightOpen(true)}
          addPhotoSignal={addPhotoSignal}
        />
      )}

      {route === 'milestones' && (
        <LevelUpMilestonesPage onNavigate={handleNavigate} />
      )}

      {route === 'macros' && <MacrosMealsPage logMealSignal={logMealSignal} />}

      <QuickLogSheetModal
        open={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onNavigate={handleNavigate}
        onOpenAddPhoto={() => setAddPhotoSignal((s) => s + 1)}
        onOpenLogMeal={() => setLogMealSignal((s) => s + 1)}
      />

      <LogWeightModal
        open={logWeightOpen}
        onClose={() => setLogWeightOpen(false)}
      />

      <ProfileSyncModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ForgeProvider>
        <ForgeAppContent />
      </ForgeProvider>
    </ErrorBoundary>
  );
}
