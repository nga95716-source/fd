import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import { EXERCISE_LIBRARY, STITCH_IMAGES } from '../data/seedData';
import { SLIDE_EASE } from '../lib/motion';
import { getLocalVideoObjectUrl, parseVideoSource } from '../lib/videoStorage';
import type { AppRoute } from '../types/forge';
import { AddCustomExerciseModal } from '../components/AddCustomExerciseModal';
import { MaterialIcon } from '../components/MaterialIcon';
import { ResilientImage } from '../components/ResilientImage';

interface LiftTrackingPageProps {
  activeWorkoutId: string;
  onNavigate: (route: AppRoute) => void;
}

export const LiftTrackingPage: React.FC<LiftTrackingPageProps> = ({
  activeWorkoutId,
  onNavigate,
}) => {
  const {
    workouts,
    liftSets,
    logLiftSet,
    deleteLiftSet,
    completeWorkout,
    addExerciseToWorkout,
    updateWorkoutExercise,
    saveCustomExercise,
    showToast,
  } = useForge();

  const activeWorkout = useMemo(
    () => workouts.find((w) => w.id === activeWorkoutId) ?? workouts[0],
    [activeWorkoutId, workouts],
  );

  const [selectedExIdx, setSelectedExIdx] = useState(0);
  const [cuesOpen, setCuesOpen] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSeconds, setPlaySeconds] = useState(42);
  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string | null>(null);
  const [exerciseModalMode, setExerciseModalMode] = useState<
    'closed' | 'add' | 'edit'
  >('closed');
  const totalSeconds = 75;

  const activeExercise =
    activeWorkout?.exercises[selectedExIdx] ?? activeWorkout?.exercises[0];

  const [weightInput, setWeightInput] = useState(
    String(activeExercise?.weightKg ?? 82.5),
  );
  const [repsInput, setRepsInput] = useState(
    String(activeExercise?.reps ?? 6),
  );
  const [selectedRir, setSelectedRir] = useState<number>(1);
  const [extraDraftRows, setExtraDraftRows] = useState(0);
  const [savingSet, setSavingSet] = useState(false);

  useEffect(() => {
    setSelectedExIdx(0);
    setExtraDraftRows(0);
  }, [activeWorkout?.id]);

  useEffect(() => {
    if (activeExercise) {
      setWeightInput(String(activeExercise.weightKg));
      setRepsInput(String(activeExercise.reps));
      setSelectedRir(activeExercise.rir === 2 ? 1 : activeExercise.rir);
      setExtraDraftRows(0);
    }
  }, [activeExercise]);

  useEffect(() => {
    setIsPlaying(false);
    let active = true;
    if (!activeExercise?.videoUrl) {
      setResolvedVideoSrc(null);
      return;
    }
    void getLocalVideoObjectUrl(activeExercise.videoUrl).then((src) => {
      if (active) setResolvedVideoSrc(src);
    });
    return () => {
      active = false;
    };
  }, [activeExercise?.id, activeExercise?.videoUrl]);

  const parsedVideo = useMemo(
    () => parseVideoSource(activeExercise?.videoUrl, resolvedVideoSrc),
    [activeExercise?.videoUrl, resolvedVideoSrc],
  );

  useEffect(() => {
    if (!isPlaying || parsedVideo) return;
    const timer = window.setInterval(() => {
      setPlaySeconds((prev) => (prev >= totalSeconds ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, parsedVideo]);

  const libraryMeta = useMemo(() => {
    if (!activeExercise) return EXERCISE_LIBRARY[0];
    return (
      EXERCISE_LIBRARY.find(
        (e) =>
          e.name.toLowerCase() === activeExercise.name.toLowerCase() ||
          (activeExercise.name === 'Incline DB Press' &&
            e.name === 'Incline Dumbbell Press'),
      ) ?? EXERCISE_LIBRARY[0]
    );
  }, [activeExercise]);

  const exerciseSets = useMemo(() => {
    if (!activeExercise || !activeWorkout) return [];
    return liftSets.filter(
      (s) =>
        s.workoutId === activeWorkout.id &&
        s.exerciseName === activeExercise.name,
    );
  }, [activeExercise, activeWorkout, liftSets]);

  const currentPrKg = useMemo(() => {
    if (!activeExercise) return 0;
    const basePr = activeExercise.prKg ?? libraryMeta.prKg ?? 0;
    const allSetsForExercise = liftSets.filter(
      (s) => s.exerciseName.toLowerCase() === activeExercise.name.toLowerCase(),
    );
    const loggedMax = allSetsForExercise.reduce(
      (max, s) => Math.max(max, s.weightKg),
      0,
    );
    return Math.max(basePr, loggedMax);
  }, [activeExercise, liftSets, libraryMeta.prKg]);

  const cuesList = activeExercise?.cues ?? libraryMeta.cues;
  const guideImage =
    activeExercise?.guideImage ??
    libraryMeta.guideImage ??
    STITCH_IMAGES.exerciseBenchForm;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLogSet = async () => {
    if (!activeWorkout || !activeExercise) return;
    const w = parseFloat(weightInput);
    const r = parseInt(repsInput, 10);
    if (Number.isNaN(w) || w < 0 || Number.isNaN(r) || r < 1) {
      showToast('Enter valid kg and reps');
      return;
    }
    setSavingSet(true);
    try {
      await logLiftSet({
        workoutId: activeWorkout.id,
        exerciseName: activeExercise.name,
        weightKg: w,
        reps: r,
        rir: selectedRir,
        prKg: currentPrKg,
      });
      if (extraDraftRows > 0) {
        setExtraDraftRows((prev) => Math.max(0, prev - 1));
      }
    } finally {
      setSavingSet(false);
    }
  };

  const handleFinishExercise = async () => {
    if (!activeWorkout) return;
    if (selectedExIdx < activeWorkout.exercises.length - 1) {
      setSelectedExIdx((i) => i + 1);
      showToast(`Moving to ${activeWorkout.exercises[selectedExIdx + 1].name}`);
    } else {
      await completeWorkout(activeWorkout.id);
    }
  };

  if (!activeWorkout || !activeExercise) {
    return (
      <div className="p-page-margin flex flex-col gap-4">
        <h1 className="font-headline text-headline-lg-mobile text-dark-on-surface">
          Lifts &amp; Form
        </h1>
        <p className="font-body text-body-md text-dark-on-surface-variant">
          No workout selected. Build a custom session to start tracking sets.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('manual-workout')}
          className="min-h-[48px] rounded-full bg-lime-accent text-on-lime-accent px-6 py-3 font-label text-label-lg"
        >
          Build Manual Workout
        </button>
      </div>
    );
  }

  const upNextExercises = activeWorkout.exercises
    .map((ex, idx) => ({ ex, idx }))
    .filter((item) => item.idx !== selectedExIdx);

  return (
    <div className="flex flex-col">
      {/* Top Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span className="font-label text-label-md text-dark-on-surface-variant truncate">
            {activeWorkout.title}
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-dark-on-surface">
            Lifts &amp; Form
          </h1>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          {!activeWorkout.completed && (
            <button
              type="button"
              onClick={() => setExerciseModalMode('add')}
              className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-lime-accent text-on-lime-accent px-gutter-md py-gutter-sm shrink-0 transition-transform duration-state-change ease-state-change active:scale-95 whitespace-nowrap"
            >
              <MaterialIcon name="add" className="text-label-lg" />
              <span className="font-label text-label-md">Exercise</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('manual-workout')}
            className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-md py-gutter-sm shrink-0 transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-highest whitespace-nowrap"
          >
            <MaterialIcon name="playlist_add" className="text-label-lg text-lime-accent" />
            <span className="font-label text-label-md">New Plan</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Exercise Video & Form Guide Card */}
        <section
          aria-label="Exercise form guide"
          className="lg:col-span-6 flex flex-col gap-gutter-md"
        >
          <AnimatePresence mode="wait">
            <motion.article
              key={activeExercise.id}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.2, ease: SLIDE_EASE }}
              className="rounded-xl bg-dark-surface-container border border-dark-outline-variant overflow-hidden flex flex-col"
            >
              {/* Video / Form Player */}
              <div className="relative h-52 lg:h-64 w-full bg-dark-surface-dim">
                {parsedVideo?.kind === 'native' ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster={guideImage}
                    src={parsedVideo.src}
                    className="w-full h-full object-cover"
                  />
                ) : (parsedVideo?.kind === 'youtube' ||
                    parsedVideo?.kind === 'vimeo') &&
                  isPlaying ? (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={`${activeExercise.name} form video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <>
                    <ResilientImage
                      src={guideImage}
                      alt={`${activeExercise.name} form demonstration`}
                      fallbackIcon="fitness_center"
                      fallbackLabel={activeExercise.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container via-dark-surface-dim/35 to-dark-surface-dim/40" />

                    {/* Top Controls */}
                    <div className="absolute top-gutter-md left-gutter-md right-gutter-md flex items-center justify-between gap-gutter-sm">
                      <span className="inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-dim/85 border border-dark-outline-variant px-gutter-sm py-gutter-xs">
                        <MaterialIcon
                          name="emoji_events"
                          className="text-label-md text-lime-accent"
                        />
                        <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                          {currentPrKg > 0
                            ? `PR ${currentPrKg.toFixed(1)} kg`
                            : 'No PR yet'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs rounded-full bg-dark-secondary-container border border-dark-primary px-gutter-sm py-gutter-xs">
                        <span className="font-label text-label-sm text-dark-primary">
                          {parsedVideo ? 'Custom Video' : 'Form Guide'}
                        </span>
                      </span>
                    </div>

                    {parsedVideo?.kind === 'external' ? (
                      <a
                        href={parsedVideo.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-h-[44px] inline-flex items-center gap-2 rounded-full bg-lime-accent text-on-lime-accent px-5 py-2.5 font-label text-label-md transition-transform hover:scale-105"
                      >
                        <MaterialIcon name="play_arrow" filled className="text-title-lg" />
                        <span>Watch Video</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        aria-label={
                          isPlaying
                            ? 'Pause exercise form video'
                            : 'Play exercise form video'
                        }
                        onClick={() => setIsPlaying((p) => !p)}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-dark-surface-dim/80 border border-dark-outline-variant text-dark-on-surface flex items-center justify-center transition-transform duration-state-change ease-state-change hover:scale-105"
                      >
                        <MaterialIcon
                          name={isPlaying ? 'pause' : 'play_arrow'}
                          filled
                          className="text-headline-md"
                        />
                      </button>
                    )}

                    {/* Scrubber Bar (shown for guide preview) */}
                    {!parsedVideo && (
                      <div className="absolute bottom-gutter-sm left-gutter-md right-gutter-md flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                          {formatTimer(playSeconds)}
                        </span>
                        <button
                          type="button"
                          aria-label="Scrub form video timeline"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const pct = Math.min(
                              1,
                              Math.max(0, (e.clientX - rect.left) / rect.width),
                            );
                            setPlaySeconds(Math.round(pct * totalSeconds));
                          }}
                          className="flex-1 h-2 py-0.5 flex items-center cursor-pointer"
                        >
                          <div className="w-full h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                            <div
                              className="h-full rounded-full bg-lime-accent transition-all duration-150"
                              style={{
                                width: `${Math.round((playSeconds / totalSeconds) * 100)}%`,
                              }}
                            />
                          </div>
                        </button>
                        <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                          {formatTimer(totalSeconds)}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Exercise Title, Note & Form Cues */}
              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <h2 className="font-headline text-headline-md text-dark-on-surface">
                      {activeExercise.name}
                    </h2>
                    <span className="font-label text-label-md text-dark-on-surface-variant">
                      {activeExercise.muscleGroup} · {activeExercise.category} ·
                      Target {activeExercise.rir} RIR
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => setExerciseModalMode('edit')}
                      className="min-h-[36px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-sm py-gutter-xs text-lime-accent hover:border-lime-accent whitespace-nowrap shrink-0"
                    >
                      <MaterialIcon name="edit_note" className="text-label-lg" />
                      <span className="font-label text-label-sm">
                        Note / Video
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCuesOpen((o) => !o)}
                      aria-expanded={cuesOpen}
                      className="min-h-[36px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs text-dark-primary whitespace-nowrap shrink-0"
                    >
                      <span className="font-label text-label-sm">Cues</span>
                      <MaterialIcon
                        name={cuesOpen ? 'expand_less' : 'expand_more'}
                        className="text-label-lg"
                      />
                    </button>
                  </div>
                </div>

                {activeExercise.note && (
                  <div className="rounded-md bg-dark-secondary-container/35 border border-dark-primary/35 p-gutter-md flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-dark-primary">
                      Your Note
                    </span>
                    <p className="font-body text-body-md text-dark-on-surface text-pretty">
                      {activeExercise.note}
                    </p>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {cuesOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: SLIDE_EASE }}
                      className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant/70 p-gutter-md flex flex-col gap-gutter-sm"
                    >
                      {cuesList.map((cue, idx) => (
                        <div key={cue} className="flex items-start gap-gutter-sm">
                          <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                            {cue}
                          </p>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.article>
          </AnimatePresence>
        </section>

        {/* Right Column: Active Set Logger + Up Next */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Active Set Logger (kg, Reps, RIR) */}
          <section aria-label="Log sets" className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                Log Sets
              </h2>
              <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                +15 XP per set
              </span>
            </div>

            <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              {/* Column Headers */}
              <div className="grid grid-cols-12 gap-gutter-sm items-center text-dark-on-surface-variant pb-gutter-xs border-b border-dark-outline-variant/60">
                <span className="col-span-2 font-label text-label-sm">Set</span>
                <span className="col-span-3 font-label text-label-sm">
                  Weight
                </span>
                <span className="col-span-3 font-label text-label-sm">Reps</span>
                <span className="col-span-2 font-label text-label-sm">RIR</span>
                <span className="col-span-2 font-label text-label-sm text-right">
                  Done
                </span>
              </div>

              {/* Completed Sets */}
              {exerciseSets.map((s, idx) => (
                <div
                  key={s.id}
                  className="grid grid-cols-12 gap-gutter-sm items-center"
                >
                  <span className="col-span-2 font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="col-span-3 font-mono text-mono-md text-dark-on-surface tabular-nums">
                    {s.weightKg.toFixed(1)} kg
                  </span>
                  <span className="col-span-3 font-mono text-mono-md text-dark-on-surface tabular-nums">
                    {s.reps}
                  </span>
                  <span className="col-span-2 inline-flex justify-start">
                    <span className="font-mono text-mono-sm rounded-full bg-dark-secondary-container text-dark-primary px-gutter-sm py-gutter-xs tabular-nums">
                      {s.rir}
                    </span>
                  </span>
                  <div className="col-span-2 flex items-center justify-end gap-1">
                    <span
                      aria-label={`Set ${idx + 1} completed`}
                      className="w-8 h-8 rounded-full bg-lime-accent text-on-lime-accent flex items-center justify-center shrink-0"
                    >
                      <MaterialIcon name="check" className="text-label-lg" />
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove set ${idx + 1}`}
                      onClick={() => void deleteLiftSet(s.id)}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error"
                    >
                      <MaterialIcon name="close" className="text-label-md" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Active Editable Set */}
              <div className="rounded-md bg-dark-surface-container-low border border-dark-primary/50 p-gutter-sm flex flex-col gap-gutter-sm">
                <div className="grid grid-cols-12 gap-gutter-sm items-center">
                  <span className="col-span-2 font-mono text-mono-md text-lime-accent tabular-nums">
                    {String(exerciseSets.length + 1).padStart(2, '0')}
                  </span>
                  <div className="col-span-4">
                    <label htmlFor="set-weight" className="sr-only">
                      Weight in kg
                    </label>
                    <input
                      id="set-weight"
                      type="number"
                      step="2.5"
                      min="0"
                      max="1000"
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                  <div className="col-span-3">
                    <label htmlFor="set-reps" className="sr-only">
                      Reps
                    </label>
                    <input
                      id="set-reps"
                      type="number"
                      min="1"
                      max="500"
                      value={repsInput}
                      onChange={(e) => setRepsInput(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                  <div className="col-span-3 flex justify-end">
                    <button
                      type="button"
                      disabled={savingSet}
                      onClick={handleLogSet}
                      className="min-h-[38px] w-full rounded-full bg-lime-accent text-on-lime-accent py-gutter-xs font-label text-label-md transition-transform duration-state-change ease-state-change active:scale-95 disabled:opacity-60"
                    >
                      {savingSet ? '…' : 'Log'}
                    </button>
                  </div>
                </div>

                {/* RIR Quick Picker */}
                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    Select RIR (Reps in Reserve)
                  </span>
                  <div
                    className="flex items-center gap-gutter-xs"
                    role="group"
                    aria-label="RIR selector"
                  >
                    {[
                      { val: 0, label: '0' },
                      { val: 1, label: '1' },
                      { val: 2, label: '2' },
                      { val: 3, label: '3+' },
                    ].map((opt) => {
                      const active = selectedRir === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setSelectedRir(opt.val)}
                          className={`min-w-[36px] min-h-[32px] rounded-full px-gutter-sm py-gutter-xs font-mono text-mono-sm transition-colors ${
                            active
                              ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                              : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {Array.from({ length: extraDraftRows }).map((_, idx) => (
                <div
                  key={`pending-${idx}`}
                  className="grid grid-cols-12 gap-gutter-sm items-center opacity-70"
                >
                  <span className="col-span-2 font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                    {String(exerciseSets.length + 2 + idx).padStart(2, '0')}
                  </span>
                  <span className="col-span-3 font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                    {weightInput || '0'} kg
                  </span>
                  <span className="col-span-3 font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
                    {repsInput || '0'}
                  </span>
                  <span className="col-span-4 font-label text-label-sm text-right text-dark-on-surface-variant">
                    Queued
                  </span>
                </div>
              ))}

              <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    setExtraDraftRows((r) => Math.min(5, r + 1));
                    showToast('Added another target set');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-surface-container-highest whitespace-nowrap"
                >
                  <MaterialIcon
                    name="add"
                    className="text-label-lg text-lime-accent"
                  />
                  <span>Add Set</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinishExercise}
                  className="min-h-[44px] inline-flex items-center justify-center gap-gutter-xs rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent px-gutter-xl py-gutter-sm font-label text-label-lg transition-transform duration-state-change ease-state-change active:scale-95 whitespace-nowrap"
                >
                  <span>
                    {selectedExIdx < activeWorkout.exercises.length - 1
                      ? 'Finish Exercise'
                      : activeWorkout.completed
                        ? 'Workout Saved'
                        : 'Complete Workout (+30 XP)'}
                  </span>
                </button>
              </footer>
            </article>
          </section>

          {/* Up Next in Session */}
          {upNextExercises.length > 0 && (
            <section
              aria-label="Up next exercises"
              className="flex flex-col gap-gutter-sm"
            >
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                Up Next
              </h2>

              {upNextExercises.map(({ ex, idx }) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExIdx(idx)}
                  className="w-full text-left rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md transition-colors duration-state-change ease-state-change hover:bg-dark-surface-container-high"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-dark-on-surface">
                      {ex.name}
                    </h3>
                    <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                      {ex.sets} sets · {ex.weightKg.toFixed(1)} kg × {ex.reps} @{' '}
                      {ex.rir} RIR
                      {ex.note ? ' · Note' : ''}
                      {ex.videoUrl ? ' · Video' : ''}
                    </span>
                  </div>
                  <MaterialIcon
                    name="play_circle"
                    className="text-dark-primary text-2xl shrink-0"
                  />
                </button>
              ))}
            </section>
          )}
        </div>
      </main>

      <AddCustomExerciseModal
        open={exerciseModalMode !== 'closed'}
        onClose={() => setExerciseModalMode('closed')}
        editingExercise={exerciseModalMode === 'edit' ? activeExercise : null}
        onSaveExercise={async (savedEx, shouldSaveToLib, libraryItem) => {
          if (exerciseModalMode === 'edit') {
            await updateWorkoutExercise(activeWorkout.id, activeExercise.id, {
              note: savedEx.note ?? '',
              videoUrl: savedEx.videoUrl ?? '',
            });
            return;
          }
          const nextIdx = activeWorkout.exercises.length;
          await addExerciseToWorkout(activeWorkout.id, savedEx);
          if (shouldSaveToLib && libraryItem) {
            saveCustomExercise(libraryItem);
          }
          if (nextIdx < 15) {
            setSelectedExIdx(nextIdx);
          }
        }}
      />
    </div>
  );
};
