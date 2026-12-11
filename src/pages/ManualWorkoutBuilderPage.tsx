import React, { useMemo, useState } from 'react';
import { useForge } from '../context/ForgeContext';
import {
  EXERCISE_LIBRARY,
  formatFullDate,
  TODAY_DATE_STR,
  WORKOUT_TEMPLATES,
} from '../data/seedData';
import type { AppRoute, PrescribedExercise, SplitFocus } from '../types/forge';
import { BLUEPRINT_LIMITS } from '../types/forge';
import { MaterialIcon } from '../components/MaterialIcon';

interface ManualWorkoutBuilderPageProps {
  onNavigate: (route: AppRoute) => void;
  onWorkoutCreated: (workoutId: string) => void;
}

const INITIAL_DRAFT_EXERCISES: PrescribedExercise[] = [
  {
    id: 'draft-ohp',
    name: 'Barbell Overhead Press',
    muscleGroup: 'Shoulders',
    category: 'Compound',
    sets: 4,
    reps: 8,
    weightKg: 52.5,
    rir: 2,
  },
  {
    id: 'draft-lat-raise',
    name: 'Dumbbell Lateral Raise',
    muscleGroup: 'Side Delts',
    category: 'Isolation',
    sets: 3,
    reps: 14,
    weightKg: 12,
    rir: 1,
  },
  {
    id: 'draft-dip',
    name: 'Weighted Dip',
    muscleGroup: 'Chest & Triceps',
    category: 'Compound',
    sets: 3,
    reps: 10,
    weightKg: 15,
    rir: 2,
  },
];

export const ManualWorkoutBuilderPage: React.FC<
  ManualWorkoutBuilderPageProps
> = ({ onNavigate, onWorkoutCreated }) => {
  const { createManualWorkout, showToast } = useForge();
  const [workoutName, setWorkoutName] = useState('Push Day B — Hypertrophy');
  const [splitFocus, setSplitFocus] = useState<SplitFocus>('Push');
  const [exercises, setExercises] = useState<PrescribedExercise[]>(
    INITIAL_DRAFT_EXERCISES,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const totalSets = useMemo(
    () => exercises.reduce((sum, ex) => sum + (ex.sets || 0), 0),
    [exercises],
  );
  const estDuration = Math.max(20, Math.round(totalSets * 4.5));

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const existingNames = new Set(exercises.map((e) => e.name.toLowerCase()));
    const matches = EXERCISE_LIBRARY.filter((item) => {
      if (q && !`${item.name} ${item.muscleGroup}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    // Put Incline Cable Fly & Rope Overhead Extension first when not searching so it matches Stitch preview!
    if (!q) {
      const preferredOrder = [
        'Incline Cable Fly',
        'Rope Overhead Extension',
      ];
      return matches
        .filter((m) => !existingNames.has(m.name.toLowerCase()))
        .sort((a, b) => {
          const ia = preferredOrder.indexOf(a.name);
          const ib = preferredOrder.indexOf(b.name);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return 0;
        })
        .slice(0, 4);
    }
    return matches.slice(0, 5);
  }, [exercises, searchQuery]);

  const updateExerciseField = (
    id: string,
    field: 'sets' | 'reps' | 'weightKg' | 'rir',
    value: number,
  ) => {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex)),
    );
  };

  const removeExercise = (id: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== id));
  };

  const addLibraryExercise = (item: (typeof EXERCISE_LIBRARY)[number]) => {
    if (exercises.length >= BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX) {
      showToast(
        `Maximum ${BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX} exercises per workout`,
      );
      return;
    }
    const newEx: PrescribedExercise = {
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      muscleGroup: item.muscleGroup,
      category: item.category,
      sets: item.defaultSets,
      reps: item.defaultReps,
      weightKg: item.defaultWeightKg,
      rir: item.defaultRir,
      prKg: item.prKg,
      cues: item.cues,
      guideImage: item.guideImage,
    };
    setExercises((prev) => [...prev, newEx]);
    showToast(`Added ${item.name}`);
  };

  const applyTemplate = (tpl: (typeof WORKOUT_TEMPLATES)[number]) => {
    setWorkoutName(tpl.title);
    setSplitFocus(tpl.split);
    setExercises(
      tpl.exercises.map((ex, idx) => ({
        id: `tpl-${tpl.id}-${idx}-${Date.now()}`,
        ...ex,
      })),
    );
    setTemplatesOpen(false);
    showToast(`Loaded ${tpl.title}`);
  };

  const handleSave = async () => {
    if (exercises.length === 0) {
      showToast('Add at least one exercise to save');
      return;
    }
    setSaving(true);
    try {
      const id = await createManualWorkout({
        title: workoutName,
        split: splitFocus,
        dateStr: TODAY_DATE_STR,
        durationMin: estDuration,
        exercises,
      });
      onWorkoutCreated(id);
      onNavigate('lifts');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col pb-24">
      {/* Contextual Task Flow Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => onNavigate('lifts')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface shrink-0 transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-highest"
          >
            <MaterialIcon name="arrow_back" className="text-title-md" />
          </button>
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Custom Session
            </span>
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              Manual Workout
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTemplatesOpen((o) => !o)}
          className="min-h-[40px] rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface whitespace-nowrap"
        >
          Templates
        </button>
      </header>

      {/* Template Drawer */}
      {templatesOpen && (
        <div className="px-page-margin mb-gutter-lg">
          <div className="rounded-lg bg-dark-surface-container-high border border-dark-primary/40 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-dark-primary">
                Load Workout Template
              </span>
              <button
                type="button"
                onClick={() => setTemplatesOpen(false)}
                aria-label="Close templates"
                className="text-dark-on-surface-variant hover:text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {WORKOUT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-left rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-md hover:border-lime-accent transition-colors"
                >
                  <div className="font-headline text-label-lg text-dark-on-surface">
                    {tpl.title}
                  </div>
                  <div className="font-mono text-mono-sm text-dark-on-surface-variant mt-1">
                    {tpl.split} · {tpl.exercises.length} exercises
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Workout Details & Quick Add Picker */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Workout Details Card */}
          <section aria-label="Workout details">
            <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="workout-name"
                  className="font-label text-label-md text-dark-on-surface-variant"
                >
                  Workout Name
                </label>
                <input
                  id="workout-name"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.WORKOUT_TITLE_MAX}
                  value={workoutName}
                  onChange={(e) => setWorkoutName(e.target.value)}
                  className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-headline text-title-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  Split Focus
                </span>
                <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
                  {(
                    ['Push', 'Pull', 'Legs', 'Upper', 'Full Body'] as const
                  ).map((split) => {
                    const active = splitFocus === split;
                    return (
                      <button
                        key={split}
                        type="button"
                        onClick={() => setSplitFocus(split)}
                        className={`min-h-[36px] shrink-0 rounded-full px-gutter-md py-gutter-xs font-label text-label-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                            : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                        }`}
                      >
                        {split}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs border-t border-dark-outline-variant/60">
                <div className="flex items-center gap-gutter-sm">
                  <MaterialIcon
                    name="calendar_today"
                    className="text-title-md text-lime-accent"
                  />
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                    {formatFullDate(TODAY_DATE_STR)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-gutter-sm">
                  <MaterialIcon
                    name="schedule"
                    className="text-title-md text-dark-primary"
                  />
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                    Est. {estDuration} min
                  </span>
                </div>
              </div>
            </article>
          </section>

          {/* Quick Add Exercise Picker */}
          <section aria-label="Add exercises">
            <div className="rounded-lg bg-dark-surface-container-low border border-dashed border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <MaterialIcon
                  name="search"
                  className="text-title-md text-dark-on-surface-variant"
                />
                <label htmlFor="exercise-search" className="sr-only">
                  Search exercise library
                </label>
                <input
                  id="exercise-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exercises to add..."
                  className="w-full bg-transparent border-0 text-dark-on-surface placeholder-dark-outline font-body text-body-md p-0 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-dark-outline-variant/60">
                {filteredLibrary.length === 0 ? (
                  <p className="font-body text-body-md text-dark-on-surface-variant">
                    No matching exercises found.
                  </p>
                ) : (
                  filteredLibrary.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-label text-label-lg text-dark-on-surface truncate">
                          {item.name}
                        </span>
                        <span className="font-label text-label-sm text-dark-on-surface-variant">
                          {item.muscleGroup} · {item.category}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => addLibraryExercise(item)}
                        className="min-h-[38px] shrink-0 inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs text-lime-accent font-label text-label-md hover:bg-dark-surface-container-highest whitespace-nowrap"
                      >
                        <MaterialIcon name="add" className="text-label-lg" />
                        <span>Add</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Planned Exercises List */}
        <section
          aria-label="Exercises in workout"
          className="lg:col-span-7 flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              Exercises ({exercises.length})
            </h2>
            <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
              {totalSets} total sets
            </span>
          </div>

          {exercises.map((ex, idx) => (
            <article
              key={ex.id}
              className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
            >
              <header className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-title-md text-dark-on-surface">
                    {ex.name}
                  </h3>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {ex.muscleGroup} · {ex.category}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${ex.name}`}
                  onClick={() => removeExercise(ex.id)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error"
                >
                  <MaterialIcon name="delete_outline" className="text-title-md" />
                </button>
              </header>

              <div className="grid grid-cols-4 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ex-${idx}-sets`}
                    className="font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Sets
                  </label>
                  <input
                    id={`ex-${idx}-sets`}
                    type="number"
                    min="1"
                    max="20"
                    value={ex.sets}
                    onChange={(e) =>
                      updateExerciseField(
                        ex.id,
                        'sets',
                        Math.max(1, parseInt(e.target.value, 10) || 1),
                      )
                    }
                    className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ex-${idx}-reps`}
                    className="font-label text-label-sm text-dark-on-surface-variant"
                  >
                    Reps
                  </label>
                  <input
                    id={`ex-${idx}-reps`}
                    type="number"
                    min="1"
                    max="100"
                    value={ex.reps}
                    onChange={(e) =>
                      updateExerciseField(
                        ex.id,
                        'reps',
                        Math.max(1, parseInt(e.target.value, 10) || 1),
                      )
                    }
                    className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ex-${idx}-kg`}
                    className="font-label text-label-sm text-dark-on-surface-variant"
                  >
                    kg
                  </label>
                  <input
                    id={`ex-${idx}-kg`}
                    type="number"
                    step="0.5"
                    min="0"
                    max="500"
                    value={ex.weightKg}
                    onChange={(e) =>
                      updateExerciseField(
                        ex.id,
                        'weightKg',
                        Math.max(0, parseFloat(e.target.value) || 0),
                      )
                    }
                    className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ex-${idx}-rir`}
                    className="font-label text-label-sm text-dark-on-surface-variant"
                  >
                    RIR
                  </label>
                  <input
                    id={`ex-${idx}-rir`}
                    type="number"
                    min="0"
                    max="10"
                    value={ex.rir}
                    onChange={(e) =>
                      updateExerciseField(
                        ex.id,
                        'rir',
                        Math.max(0, parseInt(e.target.value, 10) || 0),
                      )
                    }
                    className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-primary font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                  />
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      {/* Sticky Bottom Save CTA */}
      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-8 w-full max-w-[430px] lg:max-w-sm z-30 px-page-margin pb-gutter-lg pt-gutter-md bg-gradient-to-t from-dark-surface via-dark-surface to-transparent flex flex-col gap-gutter-xs">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="min-h-[48px] w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent px-gutter-xl py-gutter-md font-label text-label-lg transition-transform duration-state-change ease-state-change active:scale-95 disabled:opacity-60"
        >
          <span>{saving ? 'Saving…' : 'Save Workout (+30 XP)'}</span>
        </button>
      </footer>
    </div>
  );
};
