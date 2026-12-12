export type AppRoute =
  | 'home'
  | 'lifts'
  | 'body'
  | 'macros'
  | 'manual-workout'
  | 'milestones';

export type GoalMode = 'Fat Loss' | 'Lean Recomp' | 'Muscle Gain';
export type SplitFocus = 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Full Body';
export type XpCategory = 'pr' | 'workout' | 'checkin' | 'set' | 'weighin';

export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  DISPLAY_NAME_MAX: 80,
  PHOTO_URL_MAX: 512,
  WORKOUT_TITLE_MAX: 100,
  WORKOUT_EXERCISES_MAX: 15,
  EXERCISE_NAME_MAX: 100,
  EXERCISE_NOTE_MAX: 500,
  EXERCISE_VIDEO_URL_MAX: 1024,
  WEIGHT_NOTE_MAX: 120,
  TIME_STR_MAX: 40,
  PHOTO_LABEL_MAX: 40,
  PHOTO_IMAGE_URL_MAX: 1024,
  PHOTO_NOTE_MAX: 140,
  MEAL_NAME_MAX: 100,
  XP_TITLE_MAX: 120,
  XP_SUBTITLE_MAX: 120,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl: string;
  goalMode: GoalMode;
  xp: number;
  level: number;
  streakDays: number;
  currentWeightKg: number;
  seeded: boolean;
}

export interface PrescribedExercise {
  id: string;
  name: string;
  muscleGroup: string;
  category: string;
  sets: number;
  reps: number;
  weightKg: number;
  rir: number;
  prKg?: number;
  cues?: string[];
  guideImage?: string;
  note?: string;
  videoUrl?: string;
}

export interface Workout {
  id: string;
  ownerId: string;
  title: string;
  split: SplitFocus;
  dateStr: string;
  durationMin: number;
  completed: boolean;
  exercises: PrescribedExercise[];
}

export interface LiftSet {
  id: string;
  ownerId: string;
  workoutId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  rir: number;
  isPr: boolean;
  dateStr: string;
}

export interface WeightLog {
  id: string;
  ownerId: string;
  weightKg: number;
  deltaKg: number;
  dateStr: string;
  timeStr: string;
  note: string;
}

export interface ProgressPhoto {
  id: string;
  ownerId: string;
  dateStr: string;
  label: string;
  weightKg: number;
  imageUrl: string;
  note: string;
}

export interface MealLog {
  id: string;
  ownerId: string;
  name: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
  calories: number;
  dateStr: string;
}

export interface XpEvent {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  xpAmount: number;
  category: XpCategory;
}

export interface ExerciseLibraryItem {
  name: string;
  muscleGroup: string;
  category: string;
  defaultSets: number;
  defaultReps: number;
  defaultWeightKg: number;
  defaultRir: number;
  prKg: number;
  cues: string[];
  guideImage: string;
  note?: string;
  videoUrl?: string;
  isCustom?: boolean;
}

export interface MealIdea {
  id: string;
  name: string;
  description: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
  calories: number;
}
