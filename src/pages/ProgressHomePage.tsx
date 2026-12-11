import React, { useMemo, useState } from 'react';
import { useForge } from '../context/ForgeContext';
import {
  CALENDAR_WEEK_DAYS,
  formatShortDate,
  getLevelXpProgress,
  getTierForLevel,
  GOAL_TARGETS,
  STITCH_IMAGES,
  TODAY_DATE_STR,
} from '../data/seedData';
import type { AppRoute } from '../types/forge';
import { MaterialIcon } from '../components/MaterialIcon';
import { ResilientImage } from '../components/ResilientImage';

interface ProgressHomePageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectWorkout: (workoutId: string) => void;
  onOpenLogWeight: () => void;
  onOpenProfile: () => void;
}

const WEEK_OPTIONS = [
  {
    label: 'Nov 2026',
    days: [
      { dateStr: '2026-11-29', dayLetter: 'S', dayNum: '29', trained: false },
      { dateStr: '2026-11-30', dayLetter: 'M', dayNum: '30', trained: true },
      { dateStr: '2026-12-01', dayLetter: 'T', dayNum: '01', trained: true },
      { dateStr: '2026-12-02', dayLetter: 'W', dayNum: '02', trained: true },
      { dateStr: '2026-12-03', dayLetter: 'T', dayNum: '03', trained: false },
      { dateStr: '2026-12-04', dayLetter: 'F', dayNum: '04', trained: true },
      { dateStr: '2026-12-05', dayLetter: 'S', dayNum: '05', trained: false },
    ],
  },
  {
    label: 'December 2026',
    days: CALENDAR_WEEK_DAYS,
  },
  {
    label: 'Dec 2026 (Next)',
    days: [
      { dateStr: '2026-12-13', dayLetter: 'S', dayNum: '13', trained: false },
      { dateStr: '2026-12-14', dayLetter: 'M', dayNum: '14', trained: false },
      { dateStr: '2026-12-15', dayLetter: 'T', dayNum: '15', trained: false },
      { dateStr: '2026-12-16', dayLetter: 'W', dayNum: '16', trained: false },
      { dateStr: '2026-12-17', dayLetter: 'T', dayNum: '17', trained: false },
      { dateStr: '2026-12-18', dayLetter: 'F', dayNum: '18', trained: false },
      { dateStr: '2026-12-19', dayLetter: 'S', dayNum: '19', trained: false },
    ],
  },
];

export const ProgressHomePage: React.FC<ProgressHomePageProps> = ({
  onNavigate,
  onSelectWorkout,
  onOpenLogWeight,
  onOpenProfile,
}) => {
  const { profile, workouts, weightLogs, progressPhotos, meals, resolvePhotoUrl } =
    useForge();
  const [weekIdx, setWeekIdx] = useState(1);
  const [selectedDate, setSelectedDate] = useState(TODAY_DATE_STR);
  const [splitFilter, setSplitFilter] = useState<'All' | 'Push' | 'Pull' | 'Legs'>(
    'All',
  );

  const currentWeek = WEEK_OPTIONS[weekIdx];
  const xpProgress = getLevelXpProgress(profile.xp);
  const tier = getTierForLevel(xpProgress.level);

  const latestWeight = weightLogs[0]?.weightKg ?? profile.currentWeightKg;
  const sevenDayDelta = useMemo(() => {
    if (weightLogs.length < 2) return -0.4;
    const compare = weightLogs[Math.min(3, weightLogs.length - 1)].weightKg;
    return Number((latestWeight - compare).toFixed(1));
  }, [latestWeight, weightLogs]);

  const sparklinePoints = useMemo(() => {
    const recent = [...weightLogs].slice(0, 7).reverse();
    if (recent.length < 2) return '2,8 22,11 42,10 62,16 82,15 102,20 118,22';
    const minW = Math.min(...recent.map((r) => r.weightKg));
    const maxW = Math.max(...recent.map((r) => r.weightKg));
    const span = Math.max(0.4, maxW - minW);
    return recent
      .map((entry, idx) => {
        const x = 4 + (idx / (recent.length - 1)) * 112;
        const norm = (entry.weightKg - minW) / span;
        const y = 22 - norm * 16;
        return `${x.toFixed(0)},${y.toFixed(0)}`;
      })
      .join(' ');
  }, [weightLogs]);

  const latestPhoto = progressPhotos[0];

  const filteredWorkout = useMemo(() => {
    if (splitFilter !== 'All') {
      return (
        workouts.find((w) => w.split === splitFilter) ??
        workouts[0] ??
        null
      );
    }
    return (
      workouts.find((w) => w.dateStr === selectedDate) ??
      workouts[0] ??
      null
    );
  }, [selectedDate, splitFilter, workouts]);

  const goalTarget = GOAL_TARGETS[profile.goalMode];
  const macroTotals = useMemo(() => {
    return meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        proteinG: acc.proteinG + m.proteinG,
        carbsG: acc.carbsG + m.carbsG,
        fatG: acc.fatG + m.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
    );
  }, [meals]);

  const kcalLeft = Math.max(0, goalTarget.calories - macroTotals.calories);
  const proteinLeft = Math.max(0, goalTarget.proteinG - macroTotals.proteinG);
  const proteinPct = Math.min(
    100,
    Math.round((macroTotals.proteinG / goalTarget.proteinG) * 100),
  );
  const carbsPct = Math.min(
    100,
    Math.round((macroTotals.carbsG / goalTarget.carbsG) * 100),
  );
  const fatPct = Math.min(
    100,
    Math.round((macroTotals.fatG / goalTarget.fatG) * 100),
  );

  return (
    <div className="flex flex-col">
      {/* Top Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface-variant">
            Hello {profile.displayName}
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-dark-on-surface text-balance">
            Track Every Kilogram
          </h1>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('milestones')}
            aria-label={`${profile.streakDays} day streak`}
            className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs tabular-nums hover:border-lime-accent transition-colors"
          >
            <MaterialIcon
              name="local_fire_department"
              filled
              className="text-label-lg text-lime-accent"
            />
            <span className="font-mono text-mono-sm text-dark-on-surface">
              {profile.streakDays}d
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`${profile.displayName} profile and sync`}
            className="w-11 h-11 rounded-full overflow-hidden border-2 border-dark-primary shrink-0"
          >
            <ResilientImage
              src={profile.photoUrl}
              alt={`${profile.displayName} profile`}
              fallbackIcon="person"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column on Desktop */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Weekly Calendar Strip */}
          <section
            aria-label="Weekly training schedule"
            className="flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous week"
                disabled={weekIdx === 0}
                onClick={() => setWeekIdx((i) => Math.max(0, i - 1))}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface disabled:opacity-40"
              >
                <MaterialIcon name="chevron_left" className="text-title-md" />
              </button>
              <span className="font-label text-label-md text-dark-on-surface">
                {currentWeek.label}
              </span>
              <button
                type="button"
                aria-label="Next week"
                disabled={weekIdx === WEEK_OPTIONS.length - 1}
                onClick={() =>
                  setWeekIdx((i) => Math.min(WEEK_OPTIONS.length - 1, i + 1))
                }
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface disabled:opacity-40"
              >
                <MaterialIcon name="chevron_right" className="text-title-md" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-gutter-xs text-center">
              {currentWeek.days.map((day) => {
                const isSelected = selectedDate === day.dateStr;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => {
                      setSelectedDate(day.dateStr);
                      setSplitFilter('All');
                    }}
                    className={`min-h-[56px] flex flex-col items-center justify-center gap-gutter-xs py-gutter-sm rounded-full transition-colors ${
                      isSelected
                        ? 'bg-dark-secondary-container border-2 border-lime-accent'
                        : 'bg-dark-surface-container-low border border-dark-outline-variant hover:bg-dark-surface-container'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        day.trained ? 'bg-lime-accent' : 'bg-transparent'
                      }`}
                    />
                    <span
                      className={`font-label text-label-sm ${
                        isSelected
                          ? 'text-dark-primary'
                          : 'text-dark-on-surface-variant'
                      }`}
                    >
                      {day.dayLetter}
                    </span>
                    <span
                      className={`font-mono text-mono-sm text-dark-on-surface tabular-nums ${
                        isSelected ? 'font-semibold' : ''
                      }`}
                    >
                      {day.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Level-Up & XP Progression Banner */}
          <section aria-label="Level progression">
            <div className="rounded-xl bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md flex-1 min-w-0">
                <div className="w-11 h-11 rounded-full bg-on-lime-accent text-lime-accent flex items-center justify-center shrink-0">
                  <MaterialIcon
                    name="emoji_events"
                    filled
                    className="text-title-lg"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-headline text-title-md text-on-lime-accent font-bold truncate">
                      Level {xpProgress.level} · {tier.name}
                    </span>
                    <span className="font-mono text-mono-sm text-on-lime-accent tabular-nums shrink-0">
                      {xpProgress.currentLevelXp.toLocaleString()} /{' '}
                      {xpProgress.levelSpanXp.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-on-lime-accent/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-on-lime-accent transition-all duration-300"
                      style={{ width: `${xpProgress.percent}%` }}
                    />
                  </div>
                  <span className="font-label text-label-sm text-on-lime-accent">
                    +50 XP per PR · {xpProgress.xpToNext.toLocaleString()} XP to
                    Level {xpProgress.level + 1}
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-label="View level milestones"
                onClick={() => onNavigate('milestones')}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface text-dark-on-surface shrink-0 transition-transform duration-state-change ease-state-change active:scale-95"
              >
                <MaterialIcon name="north_east" className="text-title-md" />
              </button>
            </div>
          </section>

          {/* Body Weight (kg) & Progress Photos Grid */}
          <section
            aria-label="Body weight and progress photos"
            className="grid grid-cols-2 gap-gutter-md items-stretch"
          >
            {/* Body Weight Card */}
            <article className="h-full rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  Body Weight
                </span>
                <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                  {sevenDayDelta > 0 ? `+${sevenDayDelta}` : sevenDayDelta} kg
                </span>
              </header>

              <div className="flex flex-col gap-gutter-xs">
                <p className="font-headline text-headline-lg-mobile text-dark-on-surface tabular-nums">
                  {latestWeight.toFixed(1)} kg
                </p>
                <svg
                  viewBox="0 0 120 28"
                  className="w-full h-7 text-dark-primary"
                  fill="none"
                  aria-label="7-day body weight trend"
                >
                  <polyline
                    points={sparklinePoints}
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <button
                type="button"
                onClick={onOpenLogWeight}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-md py-gutter-xs transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-highest"
              >
                <MaterialIcon name="add" className="text-label-lg text-lime-accent" />
                <span className="font-label text-label-md">Log kg</span>
              </button>
            </article>

            {/* Progress Photo Card */}
            <button
              type="button"
              onClick={() => onNavigate('body')}
              className="h-full text-left rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high"
            >
              <div className="relative w-full h-24 rounded-md overflow-hidden bg-dark-surface-container-low">
                <ResilientImage
                  src={
                    latestPhoto
                      ? resolvePhotoUrl(latestPhoto.imageUrl)
                      : STITCH_IMAGES.progressCheckinLatest
                  }
                  alt={`Progress check-in from ${latestPhoto?.label ?? 'Dec 04'}`}
                  fallbackIcon="photo_camera"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-dark-surface-dim/90 to-transparent px-gutter-sm py-gutter-xs flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                    {latestPhoto?.label ?? 'Dec 04'}
                  </span>
                  <MaterialIcon
                    name="photo_camera"
                    className="text-label-lg text-lime-accent"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-xs px-gutter-xs w-full">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-dark-on-surface">
                    Photos
                  </span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {progressPhotos.length} check-ins
                  </span>
                </div>
                <MaterialIcon name="chevron_right" className="text-dark-primary" />
              </div>
            </button>
          </section>
        </div>

        {/* Right Column on Desktop */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Today's Workout & Lift Logger Section */}
          <section aria-label="Today's workout" className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                Today&apos;s Lift
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('manual-workout')}
                className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-md py-gutter-xs transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-highest whitespace-nowrap shrink-0"
              >
                <MaterialIcon name="add" className="text-label-lg text-lime-accent" />
                <span className="font-label text-label-md">Manual Workout</span>
              </button>
            </div>

            {/* Split Filter Chips */}
            <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
              {(['All', 'Push', 'Pull', 'Legs'] as const).map((split) => {
                const active = splitFilter === split;
                return (
                  <button
                    key={split}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSplitFilter(split)}
                    className={`min-h-[40px] shrink-0 inline-flex items-center justify-center rounded-full px-gutter-lg py-gutter-xs font-label text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                        : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:bg-dark-surface-container-high'
                    }`}
                  >
                    {split}
                  </button>
                );
              })}
            </div>

            {/* Featured Workout Card */}
            {filteredWorkout ? (
              <article className="rounded-xl bg-dark-surface-container border border-dark-outline-variant overflow-hidden flex flex-col">
                <div className="relative h-36 lg:h-44 w-full">
                  <ResilientImage
                    src={STITCH_IMAGES.workoutUpperPower}
                    alt={`${filteredWorkout.title} workout preview`}
                    fallbackIcon="fitness_center"
                    fallbackLabel={filteredWorkout.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container via-dark-surface-dim/50 to-transparent" />
                  <div className="absolute top-gutter-md left-gutter-md right-gutter-md flex items-center justify-between gap-gutter-sm">
                    <span className="inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-dim/85 border border-dark-outline-variant px-gutter-sm py-gutter-xs">
                      <MaterialIcon
                        name="schedule"
                        className="text-label-md text-lime-accent"
                      />
                      <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                        {filteredWorkout.durationMin} min
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectWorkout(filteredWorkout.id);
                        onNavigate('lifts');
                      }}
                      className="min-h-[36px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-dim/85 border border-dark-outline-variant px-gutter-sm py-gutter-xs text-dark-primary hover:bg-dark-surface-container-high"
                    >
                      <MaterialIcon name="play_circle" className="text-label-md" />
                      <span className="font-label text-label-sm">Form Guide</span>
                    </button>
                  </div>
                  <div className="absolute bottom-gutter-sm left-gutter-lg right-gutter-lg flex items-center justify-between gap-2">
                    <h3 className="font-headline text-headline-md text-dark-on-surface">
                      {filteredWorkout.title}
                    </h3>
                    <span className="font-mono text-mono-sm text-dark-on-surface-variant">
                      {formatShortDate(filteredWorkout.dateStr)}
                    </span>
                  </div>
                </div>

                <div className="p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex flex-col gap-gutter-sm">
                    {filteredWorkout.exercises.slice(0, 2).map((ex, idx) => (
                      <div
                        key={ex.id}
                        className={`flex items-center justify-between gap-gutter-sm py-gutter-xs ${
                          idx === 0 && filteredWorkout.exercises.length > 1
                            ? 'border-b border-dark-outline-variant/60'
                            : ''
                        }`}
                      >
                        <span className="font-body text-body-md text-dark-on-surface">
                          {ex.name}
                        </span>
                        <span
                          className={`font-mono text-mono-md tabular-nums ${
                            idx === 0
                              ? 'text-dark-primary'
                              : 'text-dark-on-surface-variant'
                          }`}
                        >
                          {ex.weightKg.toFixed(1)} kg × {ex.reps} @ {ex.rir} RIR
                        </span>
                      </div>
                    ))}
                  </div>

                  <footer className="flex items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectWorkout(filteredWorkout.id);
                        onNavigate('lifts');
                      }}
                      className="min-h-[48px] w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent px-gutter-xl py-gutter-md font-label text-label-lg transition-transform duration-state-change ease-state-change active:scale-95"
                    >
                      <span>Start &amp; Log Lifts</span>
                    </button>
                  </footer>
                </div>
              </article>
            ) : null}
          </section>

          {/* Daily Macros & Idea Card */}
          <section aria-label="Daily macros">
            <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <h2 className="font-headline text-title-lg text-dark-on-surface">
                    Daily Macros
                  </h2>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {profile.goalMode} · {kcalLeft} kcal left
                  </span>
                </div>
                <span className="font-mono text-mono-md text-lime-accent tabular-nums">
                  {macroTotals.calories.toLocaleString()} /{' '}
                  {goalTarget.calories.toLocaleString()}
                </span>
              </header>

              <div className="grid grid-cols-3 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Protein
                    </span>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                      {macroTotals.proteinG}g
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-lime-accent transition-all duration-300"
                      style={{ width: `${proteinPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    of {goalTarget.proteinG}g
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Carbs
                    </span>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                      {macroTotals.carbsG}g
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-dark-primary-container transition-all duration-300"
                      style={{ width: `${carbsPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    of {goalTarget.carbsG}g
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Fat
                    </span>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                      {macroTotals.fatG}g
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-warning transition-all duration-300"
                      style={{ width: `${fatPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    of {goalTarget.fatG}g
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('macros')}
                className="text-left rounded-md bg-dark-surface-container-low border border-dark-outline-variant/70 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm hover:border-lime-accent/60 transition-colors"
              >
                <MaterialIcon
                  name="lightbulb"
                  className="text-title-md text-lime-accent shrink-0 mt-0.5"
                />
                <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                  {proteinLeft > 0
                    ? `${proteinLeft}g protein left: 200g Greek yogurt + 1 scoop whey or 120g grilled chicken hits your target.`
                    : `Protein target hit (${macroTotals.proteinG}g)! Tap to inspect meal ideas or adjust your goal mode.`}
                </p>
              </button>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
};
