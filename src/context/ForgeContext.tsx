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
  getLevelXpProgress,
  INITIAL_LIFT_SETS,
  INITIAL_MEALS,
  INITIAL_PROFILE,
  INITIAL_PROGRESS_PHOTOS,
  INITIAL_WEIGHT_LOGS,
  INITIAL_WORKOUTS,
  INITIAL_XP_EVENTS,
  STITCH_IMAGES,
  TODAY_DATE_STR,
} from '../data/seedData';
import type {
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

const LOCAL_STORAGE_KEY = 'forge_tracker_state_v1';
const LOCAL_PHOTO_CACHE_KEY = 'forge_local_photo_blobs_v1';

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
  dismissToast: () => void;
  showToast: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  setGoalMode: (mode: GoalMode) => Promise<void>;
  logWeight: (weightKg: number, note?: string) => Promise<void>;
  addProgressPhoto: (params: {
    weightKg: number;
    note: string;
    imageUrl: string;
    dateStr?: string;
  }) => Promise<void>;
  logLiftSet: (params: {
    workoutId: string;
    exerciseName: string;
    weightKg: number;
    reps: number;
    rir: number;
    prKg?: number;
  }) => Promise<{ isPr: boolean; xpEarned: number }>;
  completeWorkout: (workoutId: string) => Promise<void>;
  createManualWorkout: (params: {
    title: string;
    split: SplitFocus;
    dateStr: string;
    durationMin: number;
    exercises: PrescribedExercise[];
  }) => Promise<string>;
  logMeal: (params: {
    name: string;
    proteinG: number;
    carbsG: number;
    fatG: number;
    calories: number;
  }) => Promise<void>;
  resolvePhotoUrl: (imageUrl: string) => string;
}

const ForgeContext = createContext<ForgeContextValue | null>(null);

function loadLocalState(): ForgePersistedState {
  try {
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
    // Fallback to initial seed state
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
    const batch = writeBatch(db);

    const displayName = (user.displayName || 'Alex').slice(
      0,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
    );
    const photoUrl = (user.photoURL || STITCH_IMAGES.avatarAthlete).slice(
      0,
      BLUEPRINT_LIMITS.PHOTO_URL_MAX,
    );

    batch.set(userRef, {
      uid,
      displayName,
      photoUrl,
      goalMode: INITIAL_PROFILE.goalMode,
      xp: INITIAL_PROFILE.xp,
      level: INITIAL_PROFILE.level,
      streakDays: INITIAL_PROFILE.streakDays,
      currentWeightKg: INITIAL_PROFILE.currentWeightKg,
      seeded: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const starterWorkout = INITIAL_WORKOUTS[0];
    batch.set(doc(db, 'users', uid, 'workouts', starterWorkout.id), {
      ownerId: uid,
      title: starterWorkout.title,
      split: starterWorkout.split,
      dateStr: starterWorkout.dateStr,
      durationMin: starterWorkout.durationMin,
      completed: starterWorkout.completed,
      exercises: starterWorkout.exercises.slice(
        0,
        BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX,
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const liftSet of INITIAL_LIFT_SETS) {
      batch.set(doc(db, 'users', uid, 'liftSets', liftSet.id), {
        ownerId: uid,
        workoutId: liftSet.workoutId,
        exerciseName: liftSet.exerciseName,
        weightKg: liftSet.weightKg,
        reps: liftSet.reps,
        rir: liftSet.rir,
        isPr: liftSet.isPr,
        dateStr: liftSet.dateStr,
        createdAt: serverTimestamp(),
      });
    }

    for (const wl of INITIAL_WEIGHT_LOGS.slice(0, 3)) {
      batch.set(doc(db, 'users', uid, 'weightLogs', wl.id), {
        ownerId: uid,
        weightKg: wl.weightKg,
        deltaKg: wl.deltaKg,
        dateStr: wl.dateStr,
        timeStr: wl.timeStr,
        note: wl.note,
        createdAt: serverTimestamp(),
      });
    }

    for (const ph of INITIAL_PROGRESS_PHOTOS) {
      batch.set(doc(db, 'users', uid, 'progressPhotos', ph.id), {
        ownerId: uid,
        dateStr: ph.dateStr,
        label: ph.label,
        weightKg: ph.weightKg,
        imageUrl: ph.imageUrl,
        note: ph.note,
        createdAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'users', uid, 'meals', INITIAL_MEALS[0].id), {
      ownerId: uid,
      name: INITIAL_MEALS[0].name,
      proteinG: INITIAL_MEALS[0].proteinG,
      carbsG: INITIAL_MEALS[0].carbsG,
      fatG: INITIAL_MEALS[0].fatG,
      calories: INITIAL_MEALS[0].calories,
      dateStr: INITIAL_MEALS[0].dateStr,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'xpEvents', INITIAL_XP_EVENTS[0].id), {
      ownerId: uid,
      title: INITIAL_XP_EVENTS[0].title,
      subtitle: INITIAL_XP_EVENTS[0].subtitle,
      xpAmount: INITIAL_XP_EVENTS[0].xpAmount,
      category: INITIAL_XP_EVENTS[0].category,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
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

  const appendXp = useCallback(
    async (
      xpGain: number,
      title: string,
      subtitle: string,
      category: XpCategory,
      extraProfileUpdate?: Partial<Pick<UserProfile, 'currentWeightKg'>>,
    ) => {
      const nextXp = state.profile.xp + xpGain;
      const { level: nextLevel } = getLevelXpProgress(nextXp);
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
            ...(extraProfileUpdate ?? {}),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        }
      }
    },
    [firebaseUser, state.profile.uid, state.profile.xp],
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
      const clampedWeight = Math.min(400, Math.max(20, Number(weightKg.toFixed(1))));
      const latestPrev = state.weightLogs[0]?.weightKg ?? state.profile.currentWeightKg;
      const deltaKg = Number((clampedWeight - latestPrev).toFixed(1));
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
        dateStr: TODAY_DATE_STR,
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

      await appendXp(
        15,
        `Weigh-In · ${clampedWeight.toFixed(1)} kg`,
        `${formatMonthDay(TODAY_DATE_STR)} · ${state.profile.streakDays}d Streak`,
        'weighin',
        { currentWeightKg: clampedWeight },
      );

      showToast(`Logged ${clampedWeight.toFixed(1)} kg (+15 XP)`);
    },
    [
      appendXp,
      firebaseUser,
      showToast,
      state.profile.currentWeightKg,
      state.profile.streakDays,
      state.profile.uid,
      state.weightLogs,
    ],
  );

  const addProgressPhoto = useCallback(
    async ({
      weightKg,
      note,
      imageUrl,
      dateStr = TODAY_DATE_STR,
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
      const label = formatMonthDay(dateStr).slice(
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
      );
      showToast('Progress check-in saved (+20 XP)');
    },
    [appendXp, firebaseUser, showToast, state.profile.uid],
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
      const existingBest = Math.max(
        prKg,
        ...state.liftSets
          .filter((s) => s.exerciseName === exerciseName)
          .map((s) => s.weightKg),
      );
      const isPr = weightKg > existingBest;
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
        dateStr: TODAY_DATE_STR,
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
        `${formatMonthDay(TODAY_DATE_STR)} · ${newSet.reps} reps @ ${newSet.rir} RIR`,
        isPr ? 'pr' : 'set',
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

  const completeWorkout = useCallback(
    async (workoutId: string) => {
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
        `${formatMonthDay(TODAY_DATE_STR)} · ${workout.split} Session`,
        'workout',
      );
      showToast(`${workout.title} completed (+30 XP)`);
    },
    [appendXp, firebaseUser, showToast, state.workouts],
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
      const boundedExercises = exercises.slice(
        0,
        BLUEPRINT_LIMITS.WORKOUT_EXERCISES_MAX,
      );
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
        `${formatMonthDay(dateStr)} · ${boundedExercises.length} exercises`,
        'workout',
      );
      showToast(`Workout saved (+30 XP)`);
      return workoutId;
    },
    [appendXp, firebaseUser, showToast, state.profile.uid],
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
      const mealId = makeDocId('meal');
      const newMeal: MealLog = {
        id: mealId,
        ownerId: state.profile.uid,
        name: name.trim().slice(0, BLUEPRINT_LIMITS.MEAL_NAME_MAX) || 'Meal',
        proteinG: Math.min(500, Math.max(0, Math.round(proteinG))),
        carbsG: Math.min(1000, Math.max(0, Math.round(carbsG))),
        fatG: Math.min(500, Math.max(0, Math.round(fatG))),
        calories: Math.min(10000, Math.max(0, Math.round(calories))),
        dateStr: TODAY_DATE_STR,
      };

      setState((prev) => ({
        ...prev,
        meals: [newMeal, ...prev.meals],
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
    [firebaseUser, showToast, state.profile.uid],
  );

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
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      setGoalMode,
      logWeight,
      addProgressPhoto,
      logLiftSet,
      completeWorkout,
      createManualWorkout,
      logMeal,
      resolvePhotoUrl,
    }),
    [
      state,
      authReady,
      firebaseUser,
      syncing,
      toastMessage,
      dismissToast,
      showToast,
      signInWithGoogle,
      signOutUser,
      setGoalMode,
      logWeight,
      addProgressPhoto,
      logLiftSet,
      completeWorkout,
      createManualWorkout,
      logMeal,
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
