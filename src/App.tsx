/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LogWeightModal } from './components/LogWeightModal';
import { ProfileSyncModal } from './components/ProfileSyncModal';
import { QuickLogSheetModal } from './components/QuickLogSheetModal';
import { ForgeProvider } from './context/ForgeContext';
import { screenSlideTransition, screenSlideVariants } from './lib/motion';
import { BodyWeightPhotosPage } from './pages/BodyWeightPhotosPage';
import { LevelUpMilestonesPage } from './pages/LevelUpMilestonesPage';
import { LiftTrackingPage } from './pages/LiftTrackingPage';
import { MacrosMealsPage } from './pages/MacrosMealsPage';
import { ManualWorkoutBuilderPage } from './pages/ManualWorkoutBuilderPage';
import { ProgressHomePage } from './pages/ProgressHomePage';
import type { AppRoute } from './types/forge';

const PRIMARY_TABS: AppRoute[] = ['home', 'lifts', 'body', 'macros'];

const ROUTE_ORDER: Record<AppRoute, number> = {
  home: 0,
  milestones: 0.5,
  lifts: 1,
  'manual-workout': 1.5,
  body: 2,
  macros: 3,
};

function computeDirection(prevRoute: AppRoute, nextRoute: AppRoute): number {
  if (nextRoute === 'milestones' || nextRoute === 'manual-workout') {
    return 1;
  }
  if (prevRoute === 'milestones' && nextRoute === 'home') {
    return -1;
  }
  if (prevRoute === 'manual-workout' && nextRoute === 'lifts') {
    return -1;
  }
  return ROUTE_ORDER[nextRoute] >= ROUTE_ORDER[prevRoute] ? 1 : -1;
}

function ForgeAppContent() {
  const [{ route, direction }, setRouteState] = useState<{
    route: AppRoute;
    direction: number;
  }>({ route: 'home', direction: 1 });
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>('wk-upper-power');
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [logWeightOpen, setLogWeightOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [addPhotoSignal, setAddPhotoSignal] = useState(0);
  const [logMealSignal, setLogMealSignal] = useState(0);

  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    blocked: boolean;
  } | null>(null);

  const handleNavigate = (nextRoute: AppRoute) => {
    setRouteState((prev) => {
      if (prev.route === nextRoute) return prev;
      return {
        route: nextRoute,
        direction: computeDirection(prev.route, nextRoute),
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    if (!PRIMARY_TABS.includes(route)) return;
    const target = e.target as HTMLElement | null;
    const blocked = Boolean(
      target?.closest('.overflow-x-auto, input, textarea, select, [data-no-swipe]'),
    );
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
      blocked,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.blocked || e.changedTouches.length !== 1) return;

    const currentIdx = PRIMARY_TABS.indexOf(route);
    if (currentIdx === -1) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (
      elapsed < 550 &&
      Math.abs(dx) > 68 &&
      Math.abs(dx) > Math.abs(dy) * 1.75
    ) {
      if (dx < 0 && currentIdx < PRIMARY_TABS.length - 1) {
        handleNavigate(PRIMARY_TABS[currentIdx + 1]);
      } else if (dx > 0 && currentIdx > 0) {
        handleNavigate(PRIMARY_TABS[currentIdx - 1]);
      }
    }
  };

  return (
    <AppShell
      route={route}
      onNavigate={handleNavigate}
      onOpenQuickLog={() => setQuickLogOpen(true)}
      onOpenProfile={() => setProfileOpen(true)}
      hideBottomNav={route === 'manual-workout'}
    >
      <div
        className="relative w-full flex-1 overflow-x-clip"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={route}
            custom={direction}
            variants={screenSlideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={screenSlideTransition}
            className="w-full will-change-transform"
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

            {route === 'macros' && (
              <MacrosMealsPage logMealSignal={logMealSignal} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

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
      <MotionConfig reducedMotion="user">
        <ForgeProvider>
          <ForgeAppContent />
        </ForgeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
