import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import { SLIDE_EASE } from '../lib/motion';
import type { AppRoute } from '../types/forge';
import { MaterialIcon } from './MaterialIcon';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenQuickLog: () => void;
  onOpenProfile: () => void;
  hideBottomNav?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  route: AppRoute;
  label: string;
  icon: string;
}> = [
  { route: 'home', label: 'Home', icon: 'home' },
  { route: 'lifts', label: 'Lifts', icon: 'fitness_center' },
  { route: 'body', label: 'Body', icon: 'monitor_weight' },
  { route: 'macros', label: 'Macros', icon: 'pie_chart' },
];

export const AppShell: React.FC<AppShellProps> = ({
  route,
  onNavigate,
  onOpenQuickLog,
  onOpenProfile,
  hideBottomNav = false,
  children,
}) => {
  const { profile, firebaseUser, toastMessage, dismissToast } = useForge();

  const isNavActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'home' && route === 'milestones') return true;
    if (itemRoute === 'lifts' && route === 'manual-workout') return true;
    return route === itemRoute;
  };

  return (
    <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface font-body">
      <div className="min-h-screen w-full max-w-6xl mx-auto flex lg:gap-8 lg:px-6">
        {/* Desktop Navigation Rail */}
        <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 py-8 sticky top-0 h-screen">
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="font-headline text-headline-md text-dark-on-surface tracking-tight text-left"
              >
                Forge
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-2.5 py-1 font-mono text-mono-sm text-dark-on-surface tabular-nums">
                <MaterialIcon
                  name="local_fire_department"
                  filled
                  className="text-label-lg text-lime-accent"
                />
                {profile.streakDays}d
              </span>
            </div>

            <nav aria-label="Desktop navigation" className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(item.route);
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={`min-h-[44px] w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-left transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                      active
                        ? 'bg-dark-secondary-container border border-dark-primary text-dark-on-surface'
                        : 'text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface border border-transparent'
                    }`}
                  >
                    <MaterialIcon
                      name={item.icon}
                      filled={active}
                      className={`text-title-lg ${
                        active ? 'text-lime-accent' : ''
                      }`}
                    />
                    <span className="font-label text-label-lg">{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onNavigate('milestones')}
                aria-current={route === 'milestones' ? 'page' : undefined}
                className={`min-h-[44px] w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-left transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                  route === 'milestones'
                    ? 'bg-dark-secondary-container border border-dark-primary text-dark-on-surface'
                    : 'text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface border border-transparent'
                }`}
              >
                <MaterialIcon
                  name="emoji_events"
                  filled={route === 'milestones'}
                  className={`text-title-lg ${
                    route === 'milestones' ? 'text-lime-accent' : ''
                  }`}
                />
                <span className="font-label text-label-lg">Ranks &amp; XP</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={onOpenQuickLog}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent px-5 py-3 font-label text-label-lg transition-transform duration-state-change ease-state-change active:scale-95"
            >
              <MaterialIcon name="add" className="text-title-lg" />
              <span>Quick Log</span>
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <PWAInstallButton variant="full" />
            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-[52px] w-full rounded-xl bg-dark-surface-container border border-dark-outline-variant p-3 flex items-center gap-3 hover:bg-dark-surface-container-high transition-colors text-left"
            >
            <ResilientImage
              src={profile.photoUrl}
              alt={`${profile.displayName} profile`}
              fallbackIcon="person"
              className="w-10 h-10 rounded-full object-cover border-2 border-dark-primary shrink-0"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-headline text-label-lg text-dark-on-surface truncate">
                {profile.displayName}
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                {firebaseUser ? 'Cloud Synced' : 'Local Preview · Sign In'}
              </span>
            </div>
              <MaterialIcon
                name="chevron_right"
                className="text-dark-on-surface-variant shrink-0"
              />
            </button>
          </div>
        </aside>

        {/* Main Viewport Column */}
        <div className="flex-1 min-w-0 max-w-[430px] lg:max-w-none mx-auto w-full bg-dark-surface ambient-emerald-glow flex flex-col relative pb-28 lg:pb-12 lg:py-4">
          {children}
        </div>
      </div>

      {/* Floating Bottom Navigation (Mobile / Tablet) */}
      <AnimatePresence>
        {!hideBottomNav && (
          <motion.nav
            initial={{ y: 72, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 72, opacity: 0 }}
            transition={{ duration: 0.22, ease: SLIDE_EASE }}
            aria-label="Primary navigation"
            className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 px-page-margin pb-gutter-md pt-gutter-sm bg-gradient-to-t from-dark-surface via-dark-surface/95 to-transparent"
          >
            <div className="rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-current={isNavActive('home') ? 'page' : undefined}
                className={`relative min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-gutter-xs transition-colors ${
                  isNavActive('home')
                    ? 'text-dark-on-surface'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {isNavActive('home') && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -inset-x-2 -inset-y-0.5 rounded-full bg-dark-secondary-container/70 border border-dark-primary/40 -z-10"
                  />
                )}
                <MaterialIcon
                  name="home"
                  filled={isNavActive('home')}
                  className={`text-title-lg transition-transform duration-150 ${
                    isNavActive('home') ? 'text-lime-accent scale-105' : ''
                  }`}
                />
                <span className="font-label text-label-sm">Home</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('lifts')}
                aria-current={isNavActive('lifts') ? 'page' : undefined}
                className={`relative min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-gutter-xs transition-colors ${
                  isNavActive('lifts')
                    ? 'text-dark-on-surface'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {isNavActive('lifts') && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -inset-x-2 -inset-y-0.5 rounded-full bg-dark-secondary-container/70 border border-dark-primary/40 -z-10"
                  />
                )}
                <MaterialIcon
                  name="fitness_center"
                  filled={isNavActive('lifts')}
                  className={`text-title-lg transition-transform duration-150 ${
                    isNavActive('lifts') ? 'text-lime-accent scale-105' : ''
                  }`}
                />
                <span className="font-label text-label-sm">Lifts</span>
              </button>

              <button
                type="button"
                onClick={onOpenQuickLog}
                aria-label="Quick log workout, weight, or photo"
                className="-mt-6 w-14 h-14 rounded-full bg-lime-accent text-on-lime-accent border-4 border-dark-surface flex items-center justify-center transition-transform duration-state-change ease-state-change active:scale-95 shrink-0"
              >
                <MaterialIcon name="add" className="text-headline-md" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('body')}
                aria-current={isNavActive('body') ? 'page' : undefined}
                className={`relative min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-gutter-xs transition-colors ${
                  isNavActive('body')
                    ? 'text-dark-on-surface'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {isNavActive('body') && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -inset-x-2 -inset-y-0.5 rounded-full bg-dark-secondary-container/70 border border-dark-primary/40 -z-10"
                  />
                )}
                <MaterialIcon
                  name="monitor_weight"
                  filled={isNavActive('body')}
                  className={`text-title-lg transition-transform duration-150 ${
                    isNavActive('body') ? 'text-lime-accent scale-105' : ''
                  }`}
                />
                <span className="font-label text-label-sm">Body</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('macros')}
                aria-current={isNavActive('macros') ? 'page' : undefined}
                className={`relative min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-gutter-xs transition-colors ${
                  isNavActive('macros')
                    ? 'text-dark-on-surface'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {isNavActive('macros') && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -inset-x-2 -inset-y-0.5 rounded-full bg-dark-secondary-container/70 border border-dark-primary/40 -z-10"
                  />
                )}
                <MaterialIcon
                  name="pie_chart"
                  filled={isNavActive('macros')}
                  className={`text-title-lg transition-transform duration-150 ${
                    isNavActive('macros') ? 'text-lime-accent scale-105' : ''
                  }`}
                />
                <span className="font-label text-label-sm">Macros</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            initial={{ y: -24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: SLIDE_EASE }}
            role="status"
            aria-live="polite"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)]"
          >
            <div className="rounded-full bg-dark-surface-container-highest border border-dark-primary/50 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2 min-w-0">
                <MaterialIcon
                  name="check_circle"
                  filled
                  className="text-title-md text-lime-accent shrink-0"
                />
                <span className="font-label text-label-md text-dark-on-surface truncate">
                  {toastMessage}
                </span>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="text-dark-on-surface-variant hover:text-dark-on-surface shrink-0"
              >
                <MaterialIcon name="close" className="text-label-lg" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />
    </div>
  );
};
