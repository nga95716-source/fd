import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import { getLevelXpProgress, getTierForLevel } from '../data/seedData';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import { MaterialIcon } from './MaterialIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface ProfileSyncModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileSyncModal: React.FC<ProfileSyncModalProps> = ({
  open,
  onClose,
}) => {
  const {
    profile,
    firebaseUser,
    syncing,
    signInWithGoogle,
    signOutUser,
    resetAllProgress,
  } = useForge();
  const [confirmReset, setConfirmReset] = useState(false);

  const { level } = getLevelXpProgress(profile.xp);
  const tier = getTierForLevel(level);

  const handleClose = () => {
    setConfirmReset(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Athlete profile and cloud sync"
          variants={sheetBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={handleClose}
        >
          <motion.div
            variants={sheetPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <ResilientImage
                  src={profile.photoUrl}
                  alt={`${profile.displayName} avatar`}
                  fallbackIcon="person"
                  className="w-12 h-12 rounded-full object-cover border-2 border-dark-primary"
                />
                <div className="flex flex-col">
                  <h2 className="font-headline text-title-lg text-dark-on-surface">
                    {profile.displayName}
                  </h2>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    Level {level} · {tier.name} · {profile.streakDays}d Streak
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close profile dialog"
                onClick={handleClose}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-dark-on-surface">
                  Forge Cloud Sync
                </span>
                <span className="font-mono text-mono-sm text-dark-primary">
                  {syncing
                    ? 'Syncing…'
                    : firebaseUser
                      ? 'Connected'
                      : 'Local Mode'}
                </span>
              </div>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                {firebaseUser
                  ? `Signed in as ${firebaseUser.email || firebaseUser.displayName}. Your workouts, lifts, body weight, meals, and XP are saved to Firestore.`
                  : 'Sign in with Google to save your lifts, body weight history, macros, and XP milestones across sessions and devices.'}
              </p>
            </div>

            <PWAInstallButton variant="full" />

            {firebaseUser ? (
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  handleClose();
                }}
                className="min-h-[44px] w-full rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface py-gutter-sm px-gutter-lg font-label text-label-lg hover:bg-dark-surface-container-highest"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await signInWithGoogle();
                  handleClose();
                }}
                className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95"
              >
                Sign In with Google to Sync
              </button>
            )}

            <div className="pt-gutter-sm border-t border-dark-outline-variant/60 flex flex-col gap-gutter-sm">
              {!confirmReset ? (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[40px] w-full inline-flex items-center justify-center gap-gutter-xs rounded-full bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant py-gutter-xs px-gutter-md font-label text-label-md hover:border-dark-error hover:text-dark-error transition-colors"
                >
                  <MaterialIcon name="restart_alt" className="text-label-lg" />
                  <span>Reset All Progress to Zero</span>
                </button>
              ) : (
                <div className="rounded-lg bg-dark-surface-container-low border border-dark-error/60 p-gutter-md flex flex-col gap-gutter-sm">
                  <p className="font-body text-body-md text-dark-on-surface text-pretty">
                    Clear all workouts, logged sets, weight logs, photos, meals, and XP back to Level 1?
                  </p>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[40px] rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-md"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={syncing}
                      onClick={async () => {
                        await resetAllProgress();
                        handleClose();
                      }}
                      className="min-h-[40px] rounded-full bg-dark-error text-dark-surface font-label text-label-md disabled:opacity-60"
                    >
                      {syncing ? 'Resetting…' : 'Confirm Reset'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
