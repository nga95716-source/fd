import React from 'react';
import { useForge } from '../context/ForgeContext';
import { getLevelXpProgress, getTierForLevel } from '../data/seedData';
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
  const { profile, firebaseUser, syncing, signInWithGoogle, signOutUser } =
    useForge();

  if (!open) return null;

  const { level } = getLevelXpProgress(profile.xp);
  const tier = getTierForLevel(level);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Athlete profile and cloud sync"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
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
            onClick={onClose}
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
              onClose();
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
              onClose();
            }}
            className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95"
          >
            Sign In with Google to Sync
          </button>
        )}
      </div>
    </div>
  );
};
