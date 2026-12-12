import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  computeStreakDays,
  formatShortDate,
  getLevelXpProgress,
  getTodayDateStr,
  INITIAL_LIFT_SETS,
  INITIAL_MEALS,
  INITIAL_PROFILE,
  INITIAL_PROGRESS_PHOTOS,
  INITIAL_WEIGHT_LOGS,
  INITIAL_WORKOUTS,
  INITIAL_XP_EVENTS,
  STITCH_IMAGES,
} from '../data/seedData';
import { sanitizeSafeVideoInput } from '../lib/videoStorage';
import type {
  ExerciseLibraryItem,
  GoalMode,
  LiftSet,
  MealLog,
  PrescribedExercise,
  ProgressPhoto,
  SplitFocus,
  UserProfile,
  WeightLog,
  Workout,
  XpCategory,
  XpEvent,
} from '../types/forge';
import { BLUEPRINT_LIMITS } from '../types/forge';

const LEGACY_STORAGE_KEY = 'forge_tracker_state_v1';
const LOCAL_STORAGE_KEY = 'forge_tracker_state_v2';
const LOCAL_PHOTO_CACHE_KEY = 'forge_local_photo_blobs_v1';
const LOCAL_CUSTOM_EXERCISES_KEY = 'forge_custom_exercises_v1';

interface ForgePersistedState {
  profile: UserProfile;
  workouts: Workout[];
  liftSets: LiftSet[];
  weightLogs: WeightLog[];
  progressPhotos: ProgressPhoto[];
  meals: MealLog[];
  xpEvents: XpEvent[];
}

interface ForgeContextValue extends ForgePersistedState {
  authReady: boolean;
  firebaseUser: User | null;
  syncing: boolean;
  toastMessage: string | null;
  customExercises: ExerciseLibraryItem[];
  activeDates: Set<string>;
  dismissToast: () => void;
  showToast: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  setGoalMode: (mode: GoalMode) => Promise<void>;
  logWeight: (weightKg: number, note?: string) => Promise<void>;
  deleteWeightLog: (logId: string) => Promise<void>;
  addProgressPhoto: (params: {
    weightKg: number;
    note: string;
    imageUrl: string;
    dateStr?: string;
  }) => Promise<void>;
  deleteProgressPhoto: (photoId: string) => Promise<void>;
  logLiftSet: (params: {
    workoutId: string;
    exerciseName: string;
    weightKg: number;
    reps: number;
    rir: number;
    prKg?: number;
  }) => Promise<{ isPr: boolean; xpEarned: number }>;
  deleteLiftSet: (setId: string) => Promise<void>;
  completeWorkout: (workoutId: string) => Promise<void>;
  deleteWorkout: (workoutId: string) => Promise<void>;
  createManualWorkout: (params: {
    title: string;
    split: SplitFocus;
    dateStr: string;
    durationMin: number;
    exercises: PrescribedExercise[];
  }) => Promise<string>;
  saveCustomExercise: (
    item: Omit<ExerciseLibraryItem, 'isCustom'>,
  ) => ExerciseLibraryItem;
  addExerciseToWorkout: (
    workoutId: string,
    exercise: PrescribedExercise,
  ) => Promise<void>;
  updateWorkoutExercise: (
    workoutId: string,
    exerciseId: string,
    patch: Partial<
      Pick<
        PrescribedExercise,
        'note' | 'videoUrl' | 'sets' | 'reps' | 'weightKg' | 'rir'
      >
    >,
  ) => Promise<void>;
  logMeal: (params: {
    name: string;
    proteinG: number;
    carbsG: number;
    fatG: number;
    calories: number;
  }) => Promise<void>;
  deleteMeal: (mealId: string) => Promise<void>;
  resetAllProgress: () => Promise<void>;
  resolvePhotoUrl: (imageUrl: string) => string;
}

const ForgeContext = createContext<ForgeContextValue | null>(null);

function loadLocalState(): ForgePersistedState {
  try {
    // Clear legacy demo-seeded storage key so all numbers start fresh
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ForgePersistedState>;
      if (parsed.profile && Array.isArray(parsed.workouts)) {
        return {
          profile: parsed.profile,
          workouts: parsed.workouts,
          liftSets: parsed.liftSets ?? INITIAL_LIFT_SETS,
          weightLogs: parsed.weightLogs ?? INITIAL_WEIGHT_LOGS,
          progressPhotos: parsed.progressPhotos ?? INITIAL_PROGRESS_PHOTOS,
          meals: parsed.meals ?? INITIAL_MEALS,
          xpEvents: parsed.xpEvents ?? INITIAL_XP_EVENTS,
        };
      }
    }
  } catch {
    // Fallback to clean initial state
  }
  return {
    profile: INITIAL_PROFILE,
    workouts: INITIAL_WORKOUTS,
    liftSets: INITIAL_LIFT_SETS,
    weightLogs: INITIAL_WEIGHT_LOGS,
    progressPhotos: INITIAL_PROGRESS_PHOTOS,
    meals: INITIAL_MEALS,
    xpEvents: INITIAL_XP_EVENTS,
  };
}

function saveLocalState(state: ForgePersistedState) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalPhotoBlobs(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LOCAL_PHOTO_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveLocalPhotoBlob(photoId: string, dataUrl: string) {
  try {
    const map = loadLocalPhotoBlobs();
    map[photoId] = dataUrl;
    localStorage.setItem(LOCAL_PHOTO_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function loadCustomExercises(): ExerciseLibraryItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_CUSTOM_EXERCISES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ExerciseLibraryItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function saveCustomExercisesStorage(items: ExerciseLibraryItem[]) {
  try {
    localStorage.setItem(LOCAL_CUSTOM_EXERCISES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeExercise(ex: PrescribedExercise): PrescribedExercise {
  const safe: PrescribedExercise = {
    id: ex.id || `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name:
      ex.name.trim().slice(0, BLUEPRINT_LIMITS.EXERCISE_NAME_MAX) ||
      'Custom Exercise',
    muscleGroup: ex.muscleGroup.trim().slice(0, 80) || 'Full Body',
    category: ex.category.trim().slice(0, 60) || 'Custom',
    sets: Math.min(20, Math.max(1, Math.round(ex.sets || 3))),
    reps: Math.min(500, Math.max(1, Math.round(ex.reps || 10))),
    weightKg: Math.min(1000, Math.max(0, Number((ex.weightKg || 0).toFixed(1)))),
    rir: Math.min(10, Math.max(0, Math.round(ex.rir ?? 2))),
  };
  if (typeof ex.prKg === 'number' && !Number.isNaN(ex.prKg)) {
    safe.prKg = Math.min(1000, Math.max(0, Number(ex.prKg.toFixed(1))));
  }
  if (Array.isArray(ex.cues) && ex.cues.length > 0) {
    safe.cues = ex.cues
      .map((c) => c.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 6);
  }
  if (ex.guideImage && ex.guideImage.trim()) {
    safe.guideImage = ex.guideImage.trim().slice(0, BLUEPRINT_LIMITS.PHOTO_IMAGE_URL_MAX);
  }
  const cleanNote = ex.note?.trim().slice(0, BLUEPRINT_LIMITS.EXERCISE_NOTE_MAX);
  if (cleanNote) {
    safe.note = cleanNote;
  }
  const cleanVideo = ex.videoUrl
    ? sanitizeSafeVideoInput(ex.videoUrl).slice(
        0,
        BLUEPRINT_LIMITS.EXERCISE_VIDEO_URL_MAX,
      )
    : '';
  if (cleanVideo) {
    safe.videoUrl = cleanVideo;
  }
  return safe;
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatMonthDay(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[Number(m) - 1] ?? 'Dec'} ${d ?? '11'}`;
}

export const ForgeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<ForgePersistedState>(() => loadLocalState());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [localPhotoBlobs, setLocalPhotoBlobs] = useState<Record<string, string>>(
    () => loadLocalPhotoBlobs(),
  );
  const [customExercises, setCustomExercises] = useState<ExerciseLibraryItem[]>(
    () => loadCustomExercises(),
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!firebaseUser) {
      saveLocalState(state);
    }
  }, [state, firebaseUser]);

  const seedFirestoreAccount = useCallback(async (user: User) => {
    const uid = user.uid;
    const userRef = doc(db, 'users', uid);

    const displayName = (user.displayName || 'Athlete').slice(
      0,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
    );
    const photoUrl = (user.photoURL || STITCH_IMAGES.avatarAthlete).slice(
      0,
      BLUEPRINT_LIMITS.PHOTO_URL_MAX,
    );

    try {
      await setDoc(userRef, {
        uid,
        displayName,
        photoUrl,
        goalMode: INITIAL_PROFILE.goalMode,
        xp: 0,
        level: 1,
        streakDays: 0,
        currentWeightKg: 0,
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  const loadFirestoreAccount = useCallback(
    async (user: User) => {
      const uid = user.uid;
      setSyncing(true);
      try {
        const userRef = doc(db, 'users', uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }

        if (!userSnap.exists()) {
          await seedFirestoreAccount(user);
        }

        const freshProfileSnap = await getDoc(userRef).catch((error) =>
          handleFirestoreError(error, OperationType.GET, `users/${uid}`),
        );

        const [
          workoutsSnap,
          setsSnap,
          weightsSnap,
          photosSnap,
          mealsSnap,
          xpSnap,
        ] = await Promise.all([
          getDocs(
            query(
              collection(db, 'users', uid, 'workouts'),
              orderBy('createdAt', 'desc'),
              limit(30),
            ),
          ).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${uid}/workouts`,
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'liftSets'),
              orderBy('createdAt', 'desc'),
              limit(50),
            ),
          ).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${uid}/liftSets`,
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'weightLogs'),
              orderBy('dateStr', 'desc'),
              limit(50),
            ),
          ).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${uid}/weightLogs`,
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'progressPhotos'),
              orderBy('dateStr', 'desc'),
              limit(25),
            ),
          ).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${uid}/progressPhotos`,
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'meals'),
              orderBy('createdAt', 'desc'),
              limit(40),
            ),
          ).catch((err) =>
            handleFirestoreError(err, OperationType.LIST, `users/${uid}/meals`),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'xpEvents'),
              orderBy('createdAt', 'desc'),
              limit(30),
            ),
          ).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${uid}/xpEvents`,
            ),
          ),
        ]);

        const pData = freshProfileSnap.data() as Partial<UserProfile> | undefined;

        setState({
          profile: {
            uid,
            displayName: pData?.displayName || user.displayName || 'Alex',
            photoUrl:
              pData?.photoUrl || user.photoURL || STITCH_IMAGES.avatarAthlete,
            goalMode: (pData?.goalMode as GoalMode) || 'Lean Recomp',
            xp: typeof pData?.xp === 'number' ? pData.xp : INITIAL_PROFILE.xp,
            level:
              typeof pData?.level === 'number'
                ? pData.level
                : INITIAL_PROFILE.level,
            streakDays:
              typeof pData?.streakDays === 'number'
                ? pData.streakDays
                : INITIAL_PROFILE.streakDays,
            currentWeightKg:
              typeof pData?.currentWeightKg === 'number'
                ? pData.currentWeightKg
                : INITIAL_PROFILE.currentWeightKg,
            seeded: Boolean(pData?.seeded ?? true),
          },
          workouts: workoutsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Workout, 'id'>),
          })),
          liftSets: setsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LiftSet, 'id'>),
          })),
          weightLogs: weightsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<WeightLog, 'id'>),
          })),
          progressPhotos: photosSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProgressPhoto, 'id'>),
          })),
          meals: mealsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MealLog, 'id'>),
          })),
          xpEvents: xpSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<XpEvent, 'id'>),
          })),
        });
      } finally {
        setSyncing(false);
      }
    },
    [seedFirestoreAccount],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void loadFirestoreAccount(user);
      }
    });
    return unsubscribe;
  }, [loadFirestoreAccount]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in and synced with Forge Cloud');
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to sign in with Google.';
      showToast(msg);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setState(loadLocalState());
    showToast('Signed out · local preview active');
  }, [showToast]);

  const activeDates = useMemo(() => {
    const dates = new Set<string>();
    for (const w of state.workouts) dates.add(w.dateStr);
    for (const s of state.liftSets) dates.add(s.dateStr);
    for (const wl of state.weightLogs) dates.add(wl.dateStr);
    for (const ph of state.progressPhotos) dates.add(ph.dateStr);
    for (const m of state.meals) dates.add(m.dateStr);
    return dates;
  }, [
    state.liftSets,
    state.meals,
    state.progressPhotos,
    state.weightLogs,
    state.workouts,
  ]);

  const appendXp = useCallback(
    async (
      xpGain: number,
      title: string,
      subtitle: string,
      category: XpCategory,
      extraProfileUpdate?: Partial<Pick<UserProfile, 'currentWeightKg'>>,
      activityDateStr = getTodayDateStr(),
    ) => {
      const nextXp = state.profile.xp + xpGain;
      const { level: nextLevel } = getLevelXpProgress(nextXp);
      const nextStreakDays = computeStreakDays([
        ...activeDates,
        activityDateStr,
      ]);
      const eventId = makeDocId('xp');
      const newEvent: XpEvent = {
        id: eventId,
        ownerId: state.profile.uid,
        title: title.slice(0, BLUEPRINT_LIMITS.XP_TITLE_MAX),
        subtitle: subtitle.slice(0, BLUEPRINT_LIMITS.XP_SUBTITLE_MAX),
        xpAmount: Math.max(1, Math.round(xpGain)),
        category,
      };

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          xp: nextXp,
          level: nextLevel,
          streakDays: nextStreakDays,
          ...(extraProfileUpdate ?? {}),
        },
        xpEvents: [newEvent, ...prev.xpEvents],
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'xpEvents', eventId), {
            ownerId: uid,
            title: newEvent.title,
            subtitle: newEvent.subtitle,
            xpAmount: newEvent.xpAmount,
            category: newEvent.category,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', uid), {
            xp: nextXp,
            level: nextLevel,
            streakDays: nextStreakDays,
            ...(extraProfileUpdate ?? {}),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        }
      }
    },
    [activeDates, firebaseUser, state.profile.uid, state.profile.xp],
  );

  const setGoalMode = useCallback(
    async (mode: GoalMode) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, goalMode: mode },
      }));
      showToast(`Goal switched to ${mode}`);
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid), {
            goalMode: mode,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }
    },
    [firebaseUser, showToast],
  );

  const logWeight = useCallback(
    async (weightKg: number, note = 'Morning fasted') => {
      const todayStr = getTodayDateStr();
      const clampedWeight = Math.min(400, Math.max(20, Number(weightKg.toFixed(1))));
      const latestPrev = state.weightLogs[0]?.weightKg ?? state.profile.currentWeightKg;
      const deltaKg =
        latestPrev > 0
          ? Number((clampedWeight - latestPrev).toFixed(1))
          : 0;
      const logId = makeDocId('wl');
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`;

      const newLog: WeightLog = {
        id: logId,
        ownerId: state.profile.uid,
        weightKg: clampedWeight,
        deltaKg,
        dateStr: todayStr,
        timeStr,
        note: note.slice(0, BLUEPRINT_LIMITS.WEIGHT_NOTE_MAX),
      };

      setState((prev) => ({
        ...prev,
        weightLogs: [newLog, ...prev.weightLogs],
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'weightLogs', logId), {
            ownerId: uid,
            weightKg: newLog.weightKg,
            deltaKg: newLog.deltaKg,
            dateStr: newLog.dateStr,
            timeStr: newLog.timeStr,
            note: newLog.note,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `users/${uid}/weightLogs/${logId}`,
          );
        }
      }

      const nextStreak = computeStreakDays([...activeDates, todayStr]);
      await appendXp(
        15,
        `Weigh-In · ${clampedWeight.toFixed(1)} kg`,
        `${formatShortDate(todayStr)} · ${nextStreak}d Streak`,
        'weighin',
        { currentWeightKg: clampedWeight },
        todayStr,
      );

      showToast(`Logged ${clampedWeight.toFixed(1)} kg (+15 XP)`);
    },
    [
      activeDates,
      appendXp,
      firebaseUser,
      showToast,
      state.profile.currentWeightKg,
      state.profile.uid,
      state.weightLogs,
    ],
  );

  const deleteWeightLog = useCallback(
    async (logId: string) => {
      const remaining = state.weightLogs.filter((w) => w.id !== logId);
      const nextWeight = remaining[0]?.weightKg ?? 0;

      setState((prev) => ({
        ...prev,
        weightLogs: remaining,
        profile: { ...prev.profile, currentWeightKg: nextWeight },
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await deleteDoc(doc(db, 'users', uid, 'weightLogs', logId));
          await updateDoc(doc(db, 'users', uid), {
            currentWeightKg: nextWeight,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `users/${uid}/weightLogs/${logId}`,
          );
        }
      }
      showToast('Weight entry deleted');
    },
    [firebaseUser, showToast, state.weightLogs],
  );

  const addProgressPhoto = useCallback(
    async ({
      weightKg,
      note,
      imageUrl,
      dateStr = getTodayDateStr(),
    }: {
      weightKg: number;
      note: string;
      imageUrl: string;
      dateStr?: string;
    }) => {
      const photoId = makeDocId('ph');
      let storedUrl = imageUrl;

      if (imageUrl.startsWith('data:')) {
        saveLocalPhotoBlob(photoId, imageUrl);
        setLocalPhotoBlobs((prev) => ({ ...prev, [photoId]: imageUrl }));
        storedUrl = `local://${photoId}`;
      }

      const clampedWeight = Math.min(400, Math.max(20, Number(weightKg.toFixed(1))));
      const label = formatShortDate(dateStr).slice(
        0,
        BLUEPRINT_LIMITS.PHOTO_LABEL_MAX,
      );

      const newPhoto: ProgressPhoto = {
        id: photoId,
        ownerId: state.profile.uid,
        dateStr,
        label,
        weightKg: clampedWeight,
        imageUrl: storedUrl.slice(0, BLUEPRINT_LIMITS.PHOTO_IMAGE_URL_MAX),
        note: (note || 'Physique check-in').slice(
          0,
          BLUEPRINT_LIMITS.PHOTO_NOTE_MAX,
        ),
      };

      setState((prev) => ({
        ...prev,
        progressPhotos: [newPhoto, ...prev.progressPhotos],
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'progressPhotos', photoId), {
            ownerId: uid,
            dateStr: newPhoto.dateStr,
            label: newPhoto.label,
            weightKg: newPhoto.weightKg,
            imageUrl: newPhoto.imageUrl,
            note: newPhoto.note,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `users/${uid}/progressPhotos/${photoId}`,
          );
        }
      }

      await appendXp(
        20,
        `Progress Check-In · ${label}`,
        `${clampedWeight.toFixed(1)} kg · Photo saved`,
        'checkin',
        state.profile.currentWeightKg <= 0
          ? { currentWeightKg: clampedWeight }
          : undefined,
        dateStr,
      );
      showToast('Progress check-in saved (+20 XP)');
    },
    [appendXp, firebaseUser, showToast, state.profile.currentWeightKg, state.profile.uid],
  );

  const deleteProgressPhoto = useCallback(
    async (photoId: string) => {
      setState((prev) => ({
        ...prev,
        progressPhotos: prev.progressPhotos.filter((p) => p.id !== photoId),
      }));
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await deleteDoc(doc(db, 'users', uid, 'progressPhotos', photoId));
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `users/${uid}/progressPhotos/${photoId}`,
          );
        }
      }
      showToast('Progress photo deleted');
    },
    [firebaseUser, showToast],
  );

  const logLiftSet = useCallback(
    async ({
      workoutId,
      exerciseName,
      weightKg,
      reps,
      rir,
      prKg = 0,
    }: {
      workoutId: string;
      exerciseName: string;
      weightKg: number;
      reps: number;
      rir: number;
      prKg?: number;
    }) => {
      const todayStr = getTodayDateStr();
      const priorSets = state.liftSets.filter(
        (s) => s.exerciseName.toLowerCase() === exerciseName.toLowerCase(),
      );
      const existingBest = Math.max(
        prKg,
        ...priorSets.map((s) => s.weightKg),
        0,
      );
      const isPr =
        weightKg > 0 &&
        (priorSets.length === 0 ? weightKg > existingBest : weightKg > existingBest);
      const xpEarned = isPr ? 50 : 15;
      const setId = makeDocId('set');

      const newSet: LiftSet = {
        id: setId,
        ownerId: state.profile.uid,
        workoutId,
        exerciseName: exerciseName.slice(0, BLUEPRINT_LIMITS.EXERCISE_NAME_MAX),
        weightKg: Math.min(1000, Math.max(0, Number(weightKg.toFixed(1)))),
        reps: Math.min(500, Math.max(1, Math.round(reps))),
        rir: Math.min(10, Math.max(0, Math.round(rir))),
        isPr,
        dateStr: todayStr,
      };

      setState((prev) => ({
        ...prev,
        liftSets: [...prev.liftSets, newSet],
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'liftSets', setId), {
            ownerId: uid,
            workoutId: newSet.workoutId,
            exerciseName: newSet.exerciseName,
            weightKg: newSet.weightKg,
            reps: newSet.reps,
            rir: newSet.rir,
            isPr: newSet.isPr,
            dateStr: newSet.dateStr,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `users/${uid}/liftSets/${setId}`,
          );
        }
      }

      await appendXp(
        xpEarned,
        isPr
          ? `${exerciseName} PR · ${newSet.weightKg.toFixed(1)} kg`
          : `${exerciseName} Set · ${newSet.weightKg.toFixed(1)} kg`,
        `${formatShortDate(todayStr)} · ${newSet.reps} reps @ ${newSet.rir} RIR`,
        isPr ? 'pr' : 'set',
        undefined,
        todayStr,
      );

      showToast(
        isPr
          ? `New PR! ${newSet.weightKg.toFixed(1)} kg (+50 XP)`
          : `Set logged (+15 XP)`,
      );
      return { isPr, xpEarned };
    },
    [appendXp, firebaseUser, showToast, state.liftSets, state.profile.uid],
  );

  const deleteLiftSet = useCallback(
    async (setId: string) => {
      setState((prev) => ({
        ...prev,
        liftSets: prev.liftSets.filter((s) => s.id !== setId),
      }));
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await deleteDoc(doc(db, 'users', uid, 'liftSets', setId));
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `users/${uid}/liftSets/${setId}`,
          );
        }
      }
      showToast('Set removed');
    },
    [firebaseUser, showToast],
  );

  const completeWorkout = useCallback(
    async (workoutId: string) => {
      const todayStr = getTodayDateStr();
      const workout = state.workouts.find((w) => w.id === workoutId);
      if (!workout || workout.completed) return;

      setState((prev) => ({
        ...prev,
        workouts: prev.workouts.map((w) =>
          w.id === workoutId ? { ...w, completed: true } : w,
        ),
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid, 'workouts', workoutId), {
            completed: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `users/${uid}/workouts/${workoutId}`,
          );
        }
      }

      await appendXp(
        30,
        `${workout.title} Complete`,
        `${formatShortDate(todayStr)} · ${workout.split} Session`,
        'workout',
        undefined,
        todayStr,
      );
      showToast(`${workout.title} completed (+30 XP)`);
    },
    [appendXp, firebaseUser, showToast, state.workouts],
  );

  const deleteWorkout = useCallback(
    async (workoutId: string) => {
      setState((prev) => ({
        ...prev,
        workouts: prev.workouts.filter((w) => w.id !== workoutId),
      }));
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `users/${uid}/workouts/${workoutId}`,
          );
        }
      }
      showToast('Workout deleted');
    },
    [firebaseUser, showToast],
  );

  const createManualWorkout = useCallback(
    async ({
      title,
      split,
      dateStr,
      durationMin,
      exercises,
    }: {
      title: string;
      split: SplitFocus;
      dateStr: string;
      durationMin: number;
      exercises: PrescribedExercise[];
    }) => {
      const workoutId = makeDocId('wk');
      const boundedExercises = exercises
        .slice(0, BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX)
        .map(sanitizeExercise);
      const safeTitle =
        title.trim().slice(0, BLUEPRINT_LIMITS.WORKOUT_TITLE_MAX) ||
        `${split} Session`;

      const newWorkout: Workout = {
        id: workoutId,
        ownerId: state.profile.uid,
        title: safeTitle,
        split,
        dateStr,
        durationMin: Math.min(600, Math.max(10, Math.round(durationMin))),
        completed: false,
        exercises: boundedExercises,
      };

      setState((prev) => ({
        ...prev,
        workouts: [newWorkout, ...prev.workouts],
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'workouts', workoutId), {
            ownerId: uid,
            title: newWorkout.title,
            split: newWorkout.split,
            dateStr: newWorkout.dateStr,
            durationMin: newWorkout.durationMin,
            completed: newWorkout.completed,
            exercises: newWorkout.exercises,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `users/${uid}/workouts/${workoutId}`,
          );
        }
      }

      await appendXp(
        30,
        `Built ${newWorkout.title}`,
        `${formatShortDate(dateStr)} · ${boundedExercises.length} exercises`,
        'workout',
        undefined,
        dateStr,
      );
      showToast(`Workout saved (+30 XP)`);
      return workoutId;
    },
    [appendXp, firebaseUser, showToast, state.profile.uid],
  );

  const saveCustomExercise = useCallback(
    (item: Omit<ExerciseLibraryItem, 'isCustom'>): ExerciseLibraryItem => {
      const cleanNote = item.note
        ?.trim()
        .slice(0, BLUEPRINT_LIMITS.EXERCISE_NOTE_MAX);
      const cleanVideo = item.videoUrl
        ? sanitizeSafeVideoInput(item.videoUrl).slice(
            0,
            BLUEPRINT_LIMITS.EXERCISE_VIDEO_URL_MAX,
          )
        : '';

      const customItem: ExerciseLibraryItem = {
        name:
          item.name.trim().slice(0, BLUEPRINT_LIMITS.EXERCISE_NAME_MAX) ||
          'Custom Exercise',
        muscleGroup: item.muscleGroup.trim().slice(0, 80) || 'Full Body',
        category: item.category.trim().slice(0, 60) || 'Custom',
        defaultSets: Math.min(20, Math.max(1, Math.round(item.defaultSets || 3))),
        defaultReps: Math.min(500, Math.max(1, Math.round(item.defaultReps || 10))),
        defaultWeightKg: Math.min(
          1000,
          Math.max(0, Number((item.defaultWeightKg || 0).toFixed(1))),
        ),
        defaultRir: Math.min(10, Math.max(0, Math.round(item.defaultRir ?? 2))),
        prKg: Math.min(1000, Math.max(0, Number((item.prKg || 0).toFixed(1)))),
        cues:
          item.cues && item.cues.length > 0
            ? item.cues
            : cleanNote
              ? [cleanNote]
              : ['Control the eccentric and keep steady tension.'],
        guideImage: item.guideImage || STITCH_IMAGES.workoutUpperPower,
        ...(cleanNote ? { note: cleanNote } : {}),
        ...(cleanVideo ? { videoUrl: cleanVideo } : {}),
        isCustom: true,
      };

      setCustomExercises((prev) => {
        const filtered = prev.filter(
          (e) => e.name.toLowerCase() !== customItem.name.toLowerCase(),
        );
        const next = [customItem, ...filtered];
        saveCustomExercisesStorage(next);
        return next;
      });
      return customItem;
    },
    [],
  );

  const addExerciseToWorkout = useCallback(
    async (workoutId: string, exercise: PrescribedExercise) => {
      const target = state.workouts.find((w) => w.id === workoutId);
      if (!target) return;
      if (target.exercises.length >= BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX) {
        showToast(
          `Maximum ${BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX} exercises per workout`,
        );
        return;
      }

      const cleanEx = sanitizeExercise(exercise);
      const nextExercises = [...target.exercises, cleanEx].slice(
        0,
        BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX,
      );
      const totalSets = nextExercises.reduce((sum, e) => sum + e.sets, 0);
      const nextDuration = Math.min(
        600,
        Math.max(20, Math.round(totalSets * 4.5)),
      );

      setState((prev) => ({
        ...prev,
        workouts: prev.workouts.map((w) =>
          w.id === workoutId
            ? { ...w, exercises: nextExercises, durationMin: nextDuration }
            : w,
        ),
      }));

      if (firebaseUser && !target.completed) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid, 'workouts', workoutId), {
            exercises: nextExercises,
            durationMin: nextDuration,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `users/${uid}/workouts/${workoutId}`,
          );
        }
      }

      showToast(`Added ${cleanEx.name} to workout`);
    },
    [firebaseUser, showToast, state.workouts],
  );

  const updateWorkoutExercise = useCallback(
    async (
      workoutId: string,
      exerciseId: string,
      patch: Partial<
        Pick<
          PrescribedExercise,
          'note' | 'videoUrl' | 'sets' | 'reps' | 'weightKg' | 'rir'
        >
      >,
    ) => {
      const target = state.workouts.find((w) => w.id === workoutId);
      if (!target) return;

      const nextExercises = target.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const merged: PrescribedExercise = { ...ex, ...patch };
        if (patch.note !== undefined && !patch.note.trim()) {
          delete merged.note;
        }
        if (patch.videoUrl !== undefined && !patch.videoUrl.trim()) {
          delete merged.videoUrl;
        }
        return sanitizeExercise(merged);
      });

      const totalSets = nextExercises.reduce((sum, e) => sum + e.sets, 0);
      const nextDuration = Math.min(
        600,
        Math.max(20, Math.round(totalSets * 4.5)),
      );

      setState((prev) => ({
        ...prev,
        workouts: prev.workouts.map((w) =>
          w.id === workoutId
            ? { ...w, exercises: nextExercises, durationMin: nextDuration }
            : w,
        ),
      }));

      if (firebaseUser && !target.completed) {
        const uid = firebaseUser.uid;
        try {
          await updateDoc(doc(db, 'users', uid, 'workouts', workoutId), {
            exercises: nextExercises,
            durationMin: nextDuration,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `users/${uid}/workouts/${workoutId}`,
          );
        }
      }

      showToast('Exercise note & video updated');
    },
    [firebaseUser, showToast, state.workouts],
  );

  const logMeal = useCallback(
    async ({
      name,
      proteinG,
      carbsG,
      fatG,
      calories,
    }: {
      name: string;
      proteinG: number;
      carbsG: number;
      fatG: number;
      calories: number;
    }) => {
      const todayStr = getTodayDateStr();
      const mealId = makeDocId('meal');
      const newMeal: MealLog = {
        id: mealId,
        ownerId: state.profile.uid,
        name: name.trim().slice(0, BLUEPRINT_LIMITS.MEAL_NAME_MAX) || 'Meal',
        proteinG: Math.min(500, Math.max(0, Math.round(proteinG))),
        carbsG: Math.min(1000, Math.max(0, Math.round(carbsG))),
        fatG: Math.min(500, Math.max(0, Math.round(fatG))),
        calories: Math.min(10000, Math.max(0, Math.round(calories))),
        dateStr: todayStr,
      };

      const nextStreak = computeStreakDays([...activeDates, todayStr]);

      setState((prev) => ({
        ...prev,
        meals: [newMeal, ...prev.meals],
        profile: { ...prev.profile, streakDays: nextStreak },
      }));

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'meals', mealId), {
            ownerId: uid,
            name: newMeal.name,
            proteinG: newMeal.proteinG,
            carbsG: newMeal.carbsG,
            fatG: newMeal.fatG,
            calories: newMeal.calories,
            dateStr: newMeal.dateStr,
            createdAt: serverTimestamp(),
          });
          if (nextStreak !== state.profile.streakDays) {
            await updateDoc(doc(db, 'users', uid), {
              xp: state.profile.xp,
              level: state.profile.level,
              streakDays: nextStreak,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `users/${uid}/meals/${mealId}`,
          );
        }
      }

      showToast(`Logged ${newMeal.name} (${newMeal.proteinG}g P)`);
    },
    [
      activeDates,
      firebaseUser,
      showToast,
      state.profile.level,
      state.profile.streakDays,
      state.profile.uid,
      state.profile.xp,
    ],
  );

  const deleteMeal = useCallback(
    async (mealId: string) => {
      setState((prev) => ({
        ...prev,
        meals: prev.meals.filter((m) => m.id !== mealId),
      }));
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await deleteDoc(doc(db, 'users', uid, 'meals', mealId));
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `users/${uid}/meals/${mealId}`,
          );
        }
      }
      showToast('Meal removed');
    },
    [firebaseUser, showToast],
  );

  const resetAllProgress = useCallback(async () => {
    setSyncing(true);
    try {
      const freshProfile: UserProfile = {
        uid: firebaseUser?.uid ?? INITIAL_PROFILE.uid,
        displayName:
          firebaseUser?.displayName ||
          state.profile.displayName ||
          INITIAL_PROFILE.displayName,
        photoUrl:
          firebaseUser?.photoURL ||
          state.profile.photoUrl ||
          INITIAL_PROFILE.photoUrl,
        goalMode: state.profile.goalMode,
        xp: 0,
        level: 1,
        streakDays: 0,
        currentWeightKg: 0,
        seeded: Boolean(firebaseUser),
      };

      setState({
        profile: freshProfile,
        workouts: [],
        liftSets: [],
        weightLogs: [],
        progressPhotos: [],
        meals: [],
        xpEvents: [],
      });

      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        localStorage.removeItem(LOCAL_PHOTO_CACHE_KEY);
      } catch {
        // Ignore storage errors
      }
      setLocalPhotoBlobs({});

      // Zero out any cached PR numbers on custom exercises while preserving notes/videos
      setCustomExercises((prev) => {
        const next = prev.map((ex) => ({ ...ex, prKg: 0 }));
        saveCustomExercisesStorage(next);
        return next;
      });

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const subcollections = [
          'workouts',
          'liftSets',
          'weightLogs',
          'progressPhotos',
          'meals',
          'xpEvents',
        ] as const;

        for (const sub of subcollections) {
          try {
            const snap = await getDocs(collection(db, 'users', uid, sub));
            const docs = snap.docs;
            for (let i = 0; i < docs.length; i += 400) {
              const batch = writeBatch(db);
              for (const d of docs.slice(i, i + 400)) {
                batch.delete(d.ref);
              }
              await batch.commit();
            }
          } catch (error) {
            handleFirestoreError(
              error,
              OperationType.DELETE,
              `users/${uid}/${sub}`,
            );
          }
        }

        try {
          await updateDoc(doc(db, 'users', uid), {
            xp: 0,
            level: 1,
            streakDays: 0,
            currentWeightKg: 0,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      showToast('All progress reset to zero');
    } finally {
      setSyncing(false);
    }
  }, [
    firebaseUser,
    showToast,
    state.profile.displayName,
    state.profile.goalMode,
    state.profile.photoUrl,
  ]);

  const resolvePhotoUrl = useCallback(
    (imageUrl: string) => {
      if (imageUrl.startsWith('local://')) {
        const id = imageUrl.replace('local://', '');
        return localPhotoBlobs[id] || STITCH_IMAGES.progressCheckinLatest;
      }
      return imageUrl;
    },
    [localPhotoBlobs],
  );

  const value = useMemo<ForgeContextValue>(
    () => ({
      ...state,
      authReady,
      firebaseUser,
      syncing,
      toastMessage,
      customExercises,
      activeDates,
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      setGoalMode,
      logWeight,
      deleteWeightLog,
      addProgressPhoto,
      deleteProgressPhoto,
      logLiftSet,
      deleteLiftSet,
      completeWorkout,
      deleteWorkout,
      createManualWorkout,
      saveCustomExercise,
      addExerciseToWorkout,
      updateWorkoutExercise,
      logMeal,
      deleteMeal,
      resetAllProgress,
      resolvePhotoUrl,
    }),
    [
      state,
      authReady,
      firebaseUser,
      syncing,
      toastMessage,
      customExercises,
      activeDates,
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      setGoalMode,
      logWeight,
      deleteWeightLog,
      addProgressPhoto,
      deleteProgressPhoto,
      logLiftSet,
      deleteLiftSet,
      completeWorkout,
      deleteWorkout,
      createManualWorkout,
      saveCustomExercise,
      addExerciseToWorkout,
      updateWorkoutExercise,
      logMeal,
      deleteMeal,
      resetAllProgress,
      resolvePhotoUrl,
    ],
  );

  return <ForgeContext.Provider value={value}>{children}</ForgeContext.Provider>;
};

export function useForge(): ForgeContextValue {
  const ctx = useContext(ForgeContext);
  if (!ctx) {
    throw new Error('useForge must be used within ForgeProvider');
  }
  return ctx;
}
