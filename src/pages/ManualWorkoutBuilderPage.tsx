import React, { useMemo, useState } from 'react';
import { useForge } from '../context/ForgeContext';
import {
  EXERCISE_LIBRARY,
  getTodayDateStr,
  WORKOUT_TEMPLATES,
} from '../data/seedData';
import type { AppRoute, PrescribedExercise, SplitFocus } from '../types/forge';
import { BLUEPRINT_LIMITS } from '../types/forge';
import { AddCustomExerciseModal } from '../components/AddCustomExerciseModal';
import { MaterialIcon } from '../components/MaterialIcon';

interface ManualWorkoutBuilderPageProps {
  onNavigate: (route: AppRoute) => void;
  onWorkoutCreated: (workoutId: string) => void;
}

export const ManualWorkoutBuilderPage: React.FC<
  ManualWorkoutBuilderPageProps
> = ({ onNavigate, onWorkoutCreated }) => {
  const { createManualWorkout, customExercises, saveCustomExercise, showToast } =
    useForge();
  const [workoutName, setWorkoutName] = useState('');
  const [splitFocus, setSplitFocus] = useState<SplitFocus>('Push');
  const [workoutDate, setWorkoutDate] = useState(getTodayDateStr);
  const [exercises, setExercises] = useState<PrescribedExercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] =
    useState<PrescribedExercise | null>(null);
  const [saving, setSaving] = useState(false);

  const totalSets = useMemo(
    () => exercises.reduce((sum, ex) => sum + (ex.sets || 0), 0),
    [exercises],
  );
  const estDuration = Math.max(20, Math.round(totalSets * 4.5));

  const combinedLibrary = useMemo(() => {
    const customNames = new Set(
      customExercises.map((e) => e.name.toLowerCase()),
    );
    return [
      ...customExercises,
      ...EXERCISE_LIBRARY.filter(
        (e) => !customNames.has(e.name.toLowerCase()),
      ),
    ];
  }, [customExercises]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const existingNames = new Set(exercises.map((e) => e.name.toLowerCase()));
    const matches = combinedLibrary.filter((item) => {
      if (q && !`${item.name} ${item.muscleGroup}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    // Put custom exercises + Incline Cable Fly & Rope Overhead Extension first when not searching
    if (!q) {
      const preferredOrder = [
        'Incline Cable Fly',
        'Rope Overhead Extension',
      ];
      return matches
        .filter((m) => !existingNames.has(m.name.toLowerCase()))
        .sort((a, b) => {
          if (a.isCustom && !b.isCustom) return -1;
          if (!a.isCustom && b.isCustom) return 1;
          const ia = preferredOrder.indexOf(a.name);
          const ib = preferredOrder.indexOf(b.name);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return 0;
        })
        .slice(0, 5);
    }
    return matches.slice(0, 6);
  }, [combinedLibrary, exercises, searchQuery]);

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

  const addLibraryExercise = (item: (typeof combinedLibrary)[number]) => {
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
      ...(item.note ? { note: item.note } : {}),
      ...(item.videoUrl ? { videoUrl: item.videoUrl } : {}),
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
        title: workoutName || `${splitFocus} Session`,
        split: splitFocus,
        dateStr: workoutDate || getTodayDateStr(),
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
                  placeholder={`e.g. ${splitFocus} Strength`}
                  value={workoutName}
                  onChange={(e) => setWorkoutName(e.target.value)}
                  className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface placeholder-dark-outline font-headline text-title-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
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
                <div className="flex items-center gap-gutter-xs">
                  <MaterialIcon
                    name="calendar_today"
                    className="text-title-md text-lime-accent shrink-0"
                  />
                  <label htmlFor="workout-date" className="sr-only">
                    Workout date
                  </label>
                  <input
                    id="workout-date"
                    type="date"
                    value={workoutDate}
                    onChange={(e) => setWorkoutDate(e.target.value)}
                    className="bg-transparent border-0 text-dark-on-surface font-mono text-mono-sm tabular-nums p-0 focus:outline-none"
                  />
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
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-headline text-title-md text-dark-on-surface">
                  Add Exercises
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExercise(null);
                    setCustomModalOpen(true);
                  }}
                  className="min-h-[38px] inline-flex items-center gap-gutter-xs rounded-full bg-lime-accent text-on-lime-accent px-gutter-md py-gutter-xs font-label text-label-md transition-transform active:scale-95 whitespace-nowrap shrink-0"
                >
                  <MaterialIcon name="add" className="text-label-lg" />
                  <span>Custom Exercise</span>
                </button>
              </div>

              <div className="flex items-center gap-gutter-sm rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-gutter-sm">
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
                  placeholder="Search exercises or create your own..."
                  className="w-full bg-transparent border-0 text-dark-on-surface placeholder-dark-outline font-body text-body-md p-0 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-dark-outline-variant/60">
                {filteredLibrary.length === 0 ? (
                  <div className="flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-md text-dark-on-surface-variant">
                      No matching exercises found in library.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExercise(null);
                        setCustomModalOpen(true);
                      }}
                      className="min-h-[40px] w-full inline-flex items-center justify-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-primary/50 px-gutter-md py-gutter-xs text-lime-accent font-label text-label-md hover:bg-dark-surface-container-highest"
                    >
                      <MaterialIcon name="add" className="text-label-lg" />
                      <span>
                        {searchQuery.trim()
                          ? `Create "${searchQuery.trim()}" with note & video`
                          : 'Create custom exercise with note & video'}
                      </span>
                    </button>
                  </div>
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
                          {item.isCustom ? ' · Custom' : ''}
                          {item.videoUrl ? ' · Video' : ''}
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

          {exercises.length === 0 ? (
            <article className="rounded-lg bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <MaterialIcon
                name="fitness_center"
                className="text-headline-md text-dark-primary"
              />
              <h3 className="font-headline text-title-md text-dark-on-surface">
                No Exercises Added Yet
              </h3>
              <p className="font-body text-body-md text-dark-on-surface-variant text-pretty max-w-sm">
                Pick from the exercise library, load a quick template, or create a custom exercise with your own notes and video.
              </p>
            </article>
          ) : (
            exercises.map((ex, idx) => (
            <article
              key={ex.id}
              className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
            >
              <header className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h3 className="font-headline text-title-md text-dark-on-surface">
                    {ex.name}
                  </h3>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {ex.muscleGroup} · {ex.category}
                    {ex.note ? ' · Has note' : ''}
                    {ex.videoUrl ? ' · Has video' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-gutter-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExercise(ex);
                      setCustomModalOpen(true);
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-sm py-gutter-xs text-dark-primary font-label text-label-sm hover:border-lime-accent whitespace-nowrap"
                  >
                    <MaterialIcon name="edit_note" className="text-label-lg" />
                    <span>Note / Video</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${ex.name}`}
                    onClick={() => removeExercise(ex.id)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error"
                  >
                    <MaterialIcon name="delete_outline" className="text-title-md" />
                  </button>
                </div>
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

              {(ex.note || ex.videoUrl) && (
                <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant/60 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
                  {ex.note && (
                    <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                      {ex.note}
                    </p>
                  )}
                  {ex.videoUrl && (
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-dark-primary">
                      <MaterialIcon name="videocam" className="text-label-md" />
                      <span>
                        {ex.videoUrl.startsWith('local-video://')
                          ? 'Device video attached'
                          : 'Form video link attached'}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </article>
          ))
          )}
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

      <AddCustomExerciseModal
        open={customModalOpen}
        onClose={() => {
          setCustomModalOpen(false);
          setEditingExercise(null);
        }}
        initialName={editingExercise ? '' : searchQuery.trim()}
        editingExercise={editingExercise}
        onSaveExercise={(savedEx, shouldSaveToLib, libraryItem) => {
          if (editingExercise) {
            setExercises((prev) =>
              prev.map((item) =>
                item.id === editingExercise.id ? savedEx : item,
              ),
            );
            showToast(`Updated ${savedEx.name}`);
            return;
          }
          if (exercises.length >= BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX) {
            showToast(
              `Maximum ${BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX} exercises per workout`,
            );
            return;
          }
          setExercises((prev) => [...prev, savedEx]);
          if (shouldSaveToLib && libraryItem) {
            saveCustomExercise(libraryItem);
          }
          setSearchQuery('');
          showToast(`Added ${savedEx.name}`);
        }}
      />
    </div>
  );
};
