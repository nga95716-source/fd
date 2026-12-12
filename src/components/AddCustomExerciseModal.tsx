import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STITCH_IMAGES } from '../data/seedData';
import {
  getLocalVideoObjectUrl,
  parseVideoSource,
  sanitizeSafeVideoInput,
  saveLocalVideoBlob,
} from '../lib/videoStorage';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import type { ExerciseLibraryItem, PrescribedExercise } from '../types/forge';
import { BLUEPRINT_LIMITS } from '../types/forge';
import { MaterialIcon } from './MaterialIcon';

interface AddCustomExerciseModalProps {
  open: boolean;
  onClose: () => void;
  initialName?: string;
  editingExercise?: PrescribedExercise | null;
  onSaveExercise: (
    exercise: PrescribedExercise,
    saveToLibrary: boolean,
    libraryItem?: Omit<ExerciseLibraryItem, 'isCustom'>,
  ) => void | Promise<void>;
}

const MUSCLE_CHIPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Legs',
  'Arms',
  'Core',
];

const CATEGORY_OPTIONS = ['Compound', 'Isolation', 'Bodyweight', 'Cardio'];

export const AddCustomExerciseModal: React.FC<AddCustomExerciseModalProps> = ({
  open,
  onClose,
  initialName = '',
  editingExercise = null,
  onSaveExercise,
}) => {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('Chest');
  const [category, setCategory] = useState('Compound');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weightKg, setWeightKg] = useState('20');
  const [rir, setRir] = useState('2');
  const [note, setNote] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [localPreviewSrc, setLocalPreviewSrc] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingExercise) {
      setName(editingExercise.name);
      setMuscleGroup(editingExercise.muscleGroup || 'Chest');
      setCategory(editingExercise.category || 'Compound');
      setSets(String(editingExercise.sets));
      setReps(String(editingExercise.reps));
      setWeightKg(String(editingExercise.weightKg));
      setRir(String(editingExercise.rir));
      setNote(editingExercise.note ?? '');
      setVideoUrl(editingExercise.videoUrl ?? '');
      setVideoFileName(
        editingExercise.videoUrl?.startsWith('local-video://')
          ? 'Uploaded device video'
          : '',
      );
      setSaveToLibrary(false);
    } else {
      setName(initialName);
      setMuscleGroup('Chest');
      setCategory('Compound');
      setSets('3');
      setReps('10');
      setWeightKg('20');
      setRir('2');
      setNote('');
      setVideoUrl('');
      setVideoFileName('');
      setSaveToLibrary(true);
    }
  }, [editingExercise, initialName, open]);

  useEffect(() => {
    let active = true;
    if (!videoUrl.startsWith('local-video://')) {
      setLocalPreviewSrc(null);
      return;
    }
    void getLocalVideoObjectUrl(videoUrl).then((src) => {
      if (active) setLocalPreviewSrc(src);
    });
    return () => {
      active = false;
    };
  }, [videoUrl]);

  const handleVideoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const pointer = await saveLocalVideoBlob(file);
      setVideoUrl(pointer);
      setVideoFileName(file.name);
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const parsedPreview = parseVideoSource(videoUrl, localPreviewSrc);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name
      .trim()
      .slice(0, BLUEPRINT_LIMITS.EXERCISE_NAME_MAX);
    if (!cleanName) return;

    const parsedSets = Math.min(20, Math.max(1, parseInt(sets, 10) || 3));
    const parsedReps = Math.min(500, Math.max(1, parseInt(reps, 10) || 10));
    const parsedWeight = Math.min(
      1000,
      Math.max(0, parseFloat(weightKg) || 0),
    );
    const parsedRir = Math.min(10, Math.max(0, parseInt(rir, 10) || 0));
    const cleanNote = note
      .trim()
      .slice(0, BLUEPRINT_LIMITS.EXERCISE_NOTE_MAX);
    const cleanVideo = sanitizeSafeVideoInput(videoUrl).slice(
      0,
      BLUEPRINT_LIMITS.EXERCISE_VIDEO_URL_MAX,
    );

    const nextExercise: PrescribedExercise = {
      id:
        editingExercise?.id ??
        `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      muscleGroup: muscleGroup.trim().slice(0, 80) || 'Full Body',
      category: category.trim().slice(0, 60) || 'Custom',
      sets: parsedSets,
      reps: parsedReps,
      weightKg: parsedWeight,
      rir: parsedRir,
      prKg: editingExercise?.prKg ?? parsedWeight,
      cues: editingExercise?.cues?.length
        ? editingExercise.cues
        : cleanNote
          ? [cleanNote]
          : undefined,
      guideImage:
        editingExercise?.guideImage ?? STITCH_IMAGES.workoutUpperPower,
      ...(cleanNote ? { note: cleanNote } : {}),
      ...(cleanVideo ? { videoUrl: cleanVideo } : {}),
    };

    const libraryItem: Omit<ExerciseLibraryItem, 'isCustom'> = {
      name: cleanName,
      muscleGroup: nextExercise.muscleGroup,
      category: nextExercise.category,
      defaultSets: parsedSets,
      defaultReps: parsedReps,
      defaultWeightKg: parsedWeight,
      defaultRir: parsedRir,
      prKg: parsedWeight,
      cues: cleanNote
        ? [cleanNote]
        : ['Focus on full range of motion and controlled tempo.'],
      guideImage: STITCH_IMAGES.workoutUpperPower,
      ...(cleanNote ? { note: cleanNote } : {}),
      ...(cleanVideo ? { videoUrl: cleanVideo } : {}),
    };

    setSaving(true);
    try {
      await onSaveExercise(nextExercise, saveToLibrary, libraryItem);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingExercise ? 'Edit exercise note and video' : 'Add custom exercise'
          }
          variants={sheetBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/85 backdrop-blur-sm p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            variants={sheetPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
          >
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-primary">
                  {editingExercise ? 'Exercise Details' : 'Manual Exercise'}
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  {editingExercise
                    ? 'Edit Note & Video'
                    : 'Add Exercise with Note & Video'}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close exercise dialog"
                onClick={onClose}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface shrink-0"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            {/* Exercise Name */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="custom-ex-name"
                className="font-label text-label-md text-dark-on-surface-variant"
              >
                Exercise Name
              </label>
              <input
                id="custom-ex-name"
                type="text"
                required
                disabled={Boolean(editingExercise)}
                maxLength={BLUEPRINT_LIMITS.EXERCISE_NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Single-Arm Cable Row"
                className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none disabled:opacity-70"
              />
            </div>

            {!editingExercise && (
              <>
                {/* Muscle Group */}
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="custom-ex-muscle"
                    className="font-label text-label-md text-dark-on-surface-variant"
                  >
                    Muscle Group
                  </label>
                  <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
                    {MUSCLE_CHIPS.map((m) => {
                      const active = muscleGroup === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMuscleGroup(m)}
                          className={`min-h-[34px] shrink-0 rounded-full px-gutter-md py-gutter-xs font-label text-label-sm transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                              : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="custom-ex-muscle"
                    type="text"
                    maxLength={80}
                    value={muscleGroup}
                    onChange={(e) => setMuscleGroup(e.target.value)}
                    placeholder="Target muscle group"
                    className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-xs focus:border-lime-accent focus:outline-none"
                  />
                </div>

                {/* Category */}
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-dark-on-surface-variant">
                    Category
                  </span>
                  <div className="grid grid-cols-4 gap-gutter-xs">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`min-h-[36px] rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                              : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sets / Reps / kg / RIR */}
                <div className="grid grid-cols-4 gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="custom-ex-sets"
                      className="font-label text-label-sm text-dark-on-surface-variant"
                    >
                      Sets
                    </label>
                    <input
                      id="custom-ex-sets"
                      type="number"
                      min="1"
                      max="20"
                      value={sets}
                      onChange={(e) => setSets(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="custom-ex-reps"
                      className="font-label text-label-sm text-dark-on-surface-variant"
                    >
                      Reps
                    </label>
                    <input
                      id="custom-ex-reps"
                      type="number"
                      min="1"
                      max="500"
                      value={reps}
                      onChange={(e) => setReps(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="custom-ex-kg"
                      className="font-label text-label-sm text-dark-on-surface-variant"
                    >
                      kg
                    </label>
                    <input
                      id="custom-ex-kg"
                      type="number"
                      step="0.5"
                      min="0"
                      max="1000"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="custom-ex-rir"
                      className="font-label text-label-sm text-dark-on-surface-variant"
                    >
                      RIR
                    </label>
                    <input
                      id="custom-ex-rir"
                      type="number"
                      min="0"
                      max="10"
                      value={rir}
                      onChange={(e) => setRir(e.target.value)}
                      className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-primary font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Form Note */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="custom-ex-note"
                  className="font-label text-label-md text-dark-on-surface-variant"
                >
                  Exercise Note
                </label>
                <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                  {note.length}/{BLUEPRINT_LIMITS.EXERCISE_NOTE_MAX}
                </span>
              </div>
              <textarea
                id="custom-ex-note"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.EXERCISE_NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add form cues, tempo, bench angle, or setup reminders..."
                className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none resize-none"
              />
            </div>

            {/* Video Link or Device Video Upload */}
            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-dark-on-surface">
                  Form Video (Optional)
                </span>
                {videoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoUrl('');
                      setVideoFileName('');
                    }}
                    className="font-label text-label-sm text-dark-error hover:underline"
                  >
                    Clear video
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="custom-ex-video-url" className="sr-only">
                  Video URL
                </label>
                <input
                  id="custom-ex-video-url"
                  type="url"
                  maxLength={BLUEPRINT_LIMITS.EXERCISE_VIDEO_URL_MAX}
                  value={videoUrl.startsWith('local-video://') ? '' : videoUrl}
                  onChange={(e) => {
                    setVideoFileName('');
                    setVideoUrl(e.target.value);
                  }}
                  placeholder="Paste YouTube, Vimeo, or .mp4 video URL..."
                  className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-gutter-sm">
                <label
                  htmlFor="custom-ex-video-file"
                  className="min-h-[40px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-dark-on-surface cursor-pointer hover:border-lime-accent transition-colors whitespace-nowrap"
                >
                  <MaterialIcon
                    name="videocam"
                    className="text-label-lg text-lime-accent"
                  />
                  <span>
                    {uploadingVideo ? 'Attaching…' : 'Upload Device Video'}
                  </span>
                </label>
                <input
                  id="custom-ex-video-file"
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFileChange}
                  className="sr-only"
                />
                {videoFileName && (
                  <span className="font-label text-label-sm text-dark-primary truncate">
                    {videoFileName}
                  </span>
                )}
              </div>

              {parsedPreview?.kind === 'native' && (
                <div className="rounded-md overflow-hidden border border-dark-outline-variant bg-dark-surface-dim">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={parsedPreview.src}
                    className="w-full max-h-40 object-cover"
                  />
                </div>
              )}
              {(parsedPreview?.kind === 'youtube' ||
                parsedPreview?.kind === 'vimeo') && (
                <span className="font-label text-label-sm text-dark-primary">
                  Ready to play embedded {parsedPreview.kind} form video.
                </span>
              )}
            </div>

            {!editingExercise && (
              <label className="flex items-center gap-gutter-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                  className="w-4 h-4 accent-lime-accent rounded"
                />
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  Save to my custom exercise library
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={saving || uploadingVideo}
              className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95 disabled:opacity-60"
            >
              {saving
                ? 'Saving…'
                : editingExercise
                  ? 'Save Note & Video'
                  : 'Add Exercise'}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
