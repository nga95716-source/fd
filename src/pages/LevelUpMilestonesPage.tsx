import React from 'react';
import { useForge } from '../context/ForgeContext';
import { getLevelXpProgress, getTierForLevel } from '../data/seedData';
import type { AppRoute } from '../types/forge';
import { MaterialIcon } from '../components/MaterialIcon';

interface LevelUpMilestonesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const LevelUpMilestonesPage: React.FC<LevelUpMilestonesPageProps> = ({
  onNavigate,
}) => {
  const { profile, xpEvents } = useForge();
  const xpProgress = getLevelXpProgress(profile.xp);
  const currentTier = getTierForLevel(xpProgress.level);

  const tiers = [
    {
      name: 'Bronze Tier',
      subtitle:
        xpProgress.level <= 5
          ? 'Levels 1–5 · Current'
          : 'Levels 1–5 · Foundation',
      unlocked: xpProgress.level >= 1,
      current: xpProgress.level <= 5,
      badge: xpProgress.level <= 5 ? `LVL ${xpProgress.level}` : 'Unlocked',
    },
    {
      name: 'Iron Tier',
      subtitle:
        xpProgress.level >= 6 && xpProgress.level <= 15
          ? 'Levels 6–15 · Current'
          : 'Levels 6–15 · Strength Base',
      unlocked: xpProgress.level >= 6,
      current: xpProgress.level >= 6 && xpProgress.level <= 15,
      badge:
        xpProgress.level >= 6 && xpProgress.level <= 15
          ? `LVL ${xpProgress.level}`
          : xpProgress.level > 15
            ? 'Unlocked'
            : 'LVL 6',
    },
    {
      name: 'Steel Tier',
      subtitle:
        xpProgress.level >= 16
          ? 'Levels 16–30 · Current'
          : 'Levels 16–30 · Peak Strength',
      unlocked: xpProgress.level >= 16,
      current: xpProgress.level >= 16,
      badge: xpProgress.level >= 16 ? `LVL ${xpProgress.level}` : 'LVL 16',
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Contextual Detail Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            aria-label="Back to Home"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface shrink-0 transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-highest"
          >
            <MaterialIcon name="arrow_back" className="text-title-md" />
          </button>
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Progression System
            </span>
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              Level-Up &amp; Ranks
            </h1>
          </div>
        </div>

        <span className="font-mono text-mono-sm rounded-full bg-dark-secondary-container text-dark-primary px-gutter-md py-gutter-xs tabular-nums">
          {profile.streakDays}d Streak
        </span>
      </header>

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Hero Rank Card */}
          <section aria-label="Current level and XP">
            <div className="rounded-xl bg-gradient-to-br from-lime-accent to-dark-primary-container text-on-lime-accent p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <div className="w-14 h-14 rounded-full bg-on-lime-accent text-lime-accent flex items-center justify-center shrink-0">
                    <MaterialIcon
                      name="emoji_events"
                      filled
                      className="text-headline-lg-mobile"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-on-lime-accent">
                      Current Rank
                    </span>
                    <h2 className="font-headline text-headline-lg-mobile text-on-lime-accent">
                      Level {xpProgress.level} · {currentTier.name.replace(' Tier', '')}
                    </h2>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-md text-on-lime-accent tabular-nums">
                    {xpProgress.currentLevelXp.toLocaleString()} /{' '}
                    {xpProgress.levelSpanXp.toLocaleString()} XP
                  </span>
                  <span className="font-label text-label-sm text-on-lime-accent">
                    {xpProgress.xpToNext.toLocaleString()} XP to Level{' '}
                    {xpProgress.level + 1}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-on-lime-accent/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-on-lime-accent transition-all duration-300"
                    style={{ width: `${xpProgress.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* How to Earn XP */}
          <section
            aria-label="XP earning rules"
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              How You Level Up
            </h2>

            <div className="grid grid-cols-3 gap-gutter-sm items-stretch">
              <article className="h-full rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <MaterialIcon
                  name="trending_up"
                  className="text-title-lg text-lime-accent"
                />
                <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                  +50 XP
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  New Lift PR
                </span>
              </article>

              <article className="h-full rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <MaterialIcon
                  name="fitness_center"
                  className="text-title-lg text-dark-primary"
                />
                <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                  +30 XP
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Workout Done
                </span>
              </article>

              <article className="h-full rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <MaterialIcon
                  name="photo_camera"
                  className="text-title-lg text-warning"
                />
                <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                  +20 XP
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Check-in
                </span>
              </article>
            </div>
          </section>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Tier Ladder */}
          <section aria-label="Rank tiers" className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              Strength Tiers
            </h2>

            <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant/60 overflow-hidden">
              {tiers.map((t) => (
                <div
                  key={t.name}
                  className={`px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm ${
                    t.current ? 'bg-dark-secondary-container/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <MaterialIcon
                      name={
                        t.current
                          ? 'bolt'
                          : t.unlocked
                            ? 'check_circle'
                            : 'lock'
                      }
                      filled={t.current || t.unlocked}
                      className={`text-title-lg ${
                        t.current
                          ? 'text-lime-accent'
                          : t.unlocked
                            ? 'text-dark-primary'
                            : 'text-dark-on-surface-variant'
                      }`}
                    />
                    <div className="flex flex-col">
                      <span
                        className={`font-headline text-title-md ${
                          t.unlocked
                            ? 'text-dark-on-surface'
                            : 'text-dark-on-surface-variant'
                        }`}
                      >
                        {t.name}
                      </span>
                      <span
                        className={`font-label text-label-sm ${
                          t.current
                            ? 'text-dark-primary'
                            : 'text-dark-on-surface-variant'
                        }`}
                      >
                        {t.subtitle}
                      </span>
                    </div>
                  </div>
                  {t.current ? (
                    <span className="font-mono text-mono-sm rounded-full bg-lime-accent text-on-lime-accent px-gutter-sm py-gutter-xs tabular-nums">
                      {t.badge}
                    </span>
                  ) : (
                    <span
                      className={`font-label text-label-sm ${
                        t.unlocked
                          ? 'text-dark-primary'
                          : 'font-mono text-mono-sm text-dark-on-surface-variant tabular-nums'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </div>
              ))}
            </article>
          </section>

          {/* Recent XP Activity */}
          <section aria-label="Recent XP log" className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              Recent XP
            </h2>

            {xpEvents.length === 0 ? (
              <article className="rounded-lg bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-lg text-center">
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  No XP earned yet. Log a weigh-in, lift set, workout, or progress photo to start leveling up from Level 1.
                </p>
              </article>
            ) : (
              <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant/60">
                {xpEvents.slice(0, 10).map((ev) => (
                  <div
                    key={ev.id}
                    className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col">
                      <span className="font-headline text-title-md text-dark-on-surface">
                        {ev.title}
                      </span>
                      <span className="font-label text-label-sm text-dark-on-surface-variant">
                        {ev.subtitle}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        ev.xpAmount >= 50
                          ? 'text-lime-accent'
                          : 'text-dark-primary'
                      }`}
                    >
                      +{ev.xpAmount} XP
                    </span>
                  </div>
                ))}
              </article>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
