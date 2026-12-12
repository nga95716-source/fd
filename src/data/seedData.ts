import type {
  ExerciseLibraryItem,
  GoalMode,
  LiftSet,
  MealIdea,
  MealLog,
  ProgressPhoto,
  UserProfile,
  WeightLog,
  Workout,
  XpEvent,
} from '../types/forge';

export const STITCH_IMAGES = {
  avatarAthlete:
    'https://lh3.googleusercontent.com/aida/ALJJyrCu2dUaJJvyW1aJ_vdejAzLdu5eTgbXX1jyiz6rIgW8ew632DNDAwD028nw47DMylZhzYkvPWbAzjbCWG2QzaBimSPtBiADyWjmjNl-hG5_7AjoPuoQGpjIZBIXrK1U2BngkrWXEJ-W2oeHLzQsIhrzwrI6ftLTunlUSZOV7lJyZqvfofvCCg0J-FCzCyrsqE0_mVsQFSTHrB4ZiYAgRdBNCzcEISeyA8QzwZ245Guc5BPtSH9fj7S7JQ',
  workoutUpperPower:
    'https://lh3.googleusercontent.com/aida/ALJJyrDjU8c92GzVFDQNjcOrTWU22EN0AqNNxdTTh8hDEsxTYTXNwdpZOIAHfpjuKI9eaaeZJ8EFVn5JeinIO-mNjzMqyvmWdtkD-JiUftB4tZZyVRKyTgzDeQeAbEJNlbAlxY7QvSImhErGmcumcr2yDhQ2Od5KdL224uZLhALB-S4VYq7ko1auppZCbjLH14rf5v8cBTH09IJdNyr97qbFKUzm-d4EjiCS-ByO09AENTIGO1BXf4RoTb9IXXAlcdnE',
  exerciseBenchForm:
    'https://lh3.googleusercontent.com/aida/ALJJyrBUBrZKDXJ2dhtM60sognakIb2N24wox4Wlydk3at9vm3_CFwOKESO6IU2L_jV-EQT3UNRapzbZpBnymbz9U4eEiwwS-PDORW2a3k3hOVq6KFQlojyTRzG3ziOtKOe8CJe0E0uSJb8Amuq84UPzBM_O0TmHnPKXNG7Cdh3d-EWcvB5hehURsIoIEWgSRU8UPu2dWcBmNpkaDyMOpcZqAxHWURmYV-siEEqpSUOZXq2pbKHVtWb4AyhroDVvcio',
  progressCheckinLatest:
    'https://lh3.googleusercontent.com/aida/ALJJyrAl_3onmfWtFph1H4ap4powQGI5oHwYexGuyGFNhDA6R0vhgnlvN3DN2btPoi39XX45gNOz1uow7cBk-m8S6n1GSV9I3sXAhRZ2tIEENJAPNo9IUoXe8l-YAsZ3_Wnbgytzf6NmSNeSDoS7w-XZNUY3JYmxJjfL03f8K73impxEYgPsf5B34iXVjQnxSigpxGSmZVLG4hRbjs-eHFqTBt1OvqRa6w_rTd74gXQobY1-0jrAsdj61arKyNookIvj9W8k',
  progressCheckinOlder:
    'https://lh3.googleusercontent.com/aida/ALJJyrASV_QMetXOfMr1_LEfwG4osdkuVccPK2QXM1rQp3G_Wz6Lw5QdfMrVPjoSjxrdiubY94kE9QvbFtlIFtJkKa5by-mRZFdRbggD9V4rX0yP1tjA6dNgwPuIRMIlw9oZJVRXiceZrkz5BOkM_tMTWsmd1kwFYggMUrOfIsByqVEmsFuWpIKoxeyzjCJVZP7xKMTzf-DGo80HeB7-Bre1EAW-Cbg7mxiu5T6BEwQtGNcFtFl3svtb2jxZXwlj_HyEzf8',
};

export const GOAL_TARGETS: Record<
  GoalMode,
  { calories: number; proteinG: number; carbsG: number; fatG: number }
> = {
  'Fat Loss': { calories: 2100, proteinG: 185, carbsG: 195, fatG: 65 },
  'Lean Recomp': { calories: 2450, proteinG: 175, carbsG: 260, fatG: 70 },
  'Muscle Gain': { calories: 2850, proteinG: 185, carbsG: 345, fatG: 80 },
};

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getWeekCalendar(
  weekOffset = 0,
  activeDates: Set<string> = new Set(),
): {
  label: string;
  days: Array<{
    dateStr: string;
    dayLetter: string;
    dayNum: string;
    trained: boolean;
  }>;
} {
  const todayStr = getTodayDateStr();
  const [y, m, d] = todayStr.split('-').map(Number);
  const todayUtc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = todayUtc.getUTCDay(); // 0 = Sun
  const sundayOffset = -dayOfWeek + weekOffset * 7;

  const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const monthNames = [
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

  const days = Array.from({ length: 7 }, (_, i) => {
    const dateStr = offsetDateStr(todayStr, sundayOffset + i);
    const [, , dd] = dateStr.split('-');
    return {
      dateStr,
      dayLetter: dayLetters[i],
      dayNum: dd,
      trained: activeDates.has(dateStr),
    };
  });

  const firstParts = days[0].dateStr.split('-').map(Number);
  const lastParts = days[6].dateStr.split('-').map(Number);
  const firstLabel = `${monthNames[firstParts[1] - 1]} ${firstParts[0]}`;
  const lastLabel = `${monthNames[lastParts[1] - 1]} ${lastParts[0]}`;
  const label =
    firstParts[1] === lastParts[1]
      ? firstLabel
      : firstParts[0] === lastParts[0]
        ? `${monthNames[firstParts[1] - 1]} – ${monthNames[lastParts[1] - 1]} ${lastParts[0]}`
        : `${firstLabel} – ${lastLabel}`;

  return { label, days };
}

export function computeStreakDays(
  activeDates: Iterable<string>,
  todayStr = getTodayDateStr(),
): number {
  const dateSet = new Set(activeDates);
  if (dateSet.size === 0) return 0;

  let cursor = dateSet.has(todayStr)
    ? todayStr
    : offsetDateStr(todayStr, -1);
  if (!dateSet.has(cursor)) return 0;

  let streak = 0;
  while (dateSet.has(cursor) && streak < 36500) {
    streak += 1;
    cursor = offsetDateStr(cursor, -1);
  }
  return streak;
}

export const EXERCISE_LIBRARY: ExerciseLibraryItem[] = [
  {
    name: 'Barbell Bench Press',
    muscleGroup: 'Chest',
    category: 'Compound',
    defaultSets: 4,
    defaultReps: 6,
    defaultWeightKg: 60.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.exerciseBenchForm,
    cues: [
      'Pin shoulder blades down and back; keep feet planted flat.',
      'Lower the bar to mid-chest over 2 seconds with elbows at 45°.',
      'Drive straight up and stop with 1–2 reps in reserve (RIR).',
    ],
  },
  {
    name: 'Incline Dumbbell Press',
    muscleGroup: 'Upper Chest',
    category: 'Compound',
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 20.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Set the bench to 30° and retract scapulae before pressing.',
      'Lower dumbbells outside upper chest until deep stretch.',
      'Press smoothly toward the midline without locking out hard.',
    ],
  },
  {
    name: 'Cable Tricep Pushdown',
    muscleGroup: 'Triceps',
    category: 'Isolation',
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 20.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Lock upper arms vertically against your ribcage.',
      'Extend down fully and squeeze the lateral triceps head.',
      'Control the return up to 90° elbow flexion.',
    ],
  },
  {
    name: 'Incline Cable Fly',
    muscleGroup: 'Chest',
    category: 'Isolation',
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 10.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.exerciseBenchForm,
    cues: [
      'Keep a soft 15° bend in both elbows throughout the arc.',
      'Open wide under control until pec fibers reach full stretch.',
      'Sweep hands together in front of your upper sternum.',
    ],
  },
  {
    name: 'Rope Overhead Extension',
    muscleGroup: 'Triceps',
    category: 'Isolation',
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 17.5,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Brace your core and lean forward slightly from the hips.',
      'Stretch the triceps long head behind your head each rep.',
      'Flare the rope ends slightly outward at full lockout.',
    ],
  },
  {
    name: 'Barbell Overhead Press',
    muscleGroup: 'Shoulders',
    category: 'Compound',
    defaultSets: 4,
    defaultReps: 8,
    defaultWeightKg: 40.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Squeeze glutes and brace abs before unracking.',
      'Press vertically past the nose and tuck head through.',
      'Control the eccentric back to the upper clavicle.',
    ],
  },
  {
    name: 'Dumbbell Lateral Raise',
    muscleGroup: 'Side Delts',
    category: 'Isolation',
    defaultSets: 3,
    defaultReps: 14,
    defaultWeightKg: 8.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Lead with the elbows in the scapular plane, 30° forward.',
      'Stop just below shoulder height to keep tension on side delts.',
      'Avoid swinging the torso on the final reps.',
    ],
  },
  {
    name: 'Weighted Dip',
    muscleGroup: 'Chest & Triceps',
    category: 'Compound',
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.exerciseBenchForm,
    cues: [
      'Lean torso forward ~20° for chest emphasis.',
      'Descend until upper arms are parallel to the floor.',
      'Drive upward without shrugging shoulders toward ears.',
    ],
  },
  {
    name: 'Weighted Pull-Up',
    muscleGroup: 'Lats & Upper Back',
    category: 'Compound',
    defaultSets: 4,
    defaultReps: 8,
    defaultWeightKg: 0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Initiate from a full dead hang by depressing shoulder blades.',
      'Drive elbows down toward your hips until chin clears bar.',
      'Lower cleanly over 2 seconds on every repetition.',
    ],
  },
  {
    name: 'Barbell Back Squat',
    muscleGroup: 'Quads & Glutes',
    category: 'Compound',
    defaultSets: 4,
    defaultReps: 6,
    defaultWeightKg: 80.0,
    defaultRir: 2,
    prKg: 0,
    guideImage: STITCH_IMAGES.workoutUpperPower,
    cues: [
      'Take a deep diaphragmatic brace before unlocking knees.',
      'Track knees over toes to hit parallel depth cleanly.',
      'Drive chest and hips up together out of the hole.',
    ],
  },
];

export const MEAL_IDEAS: MealIdea[] = [
  {
    id: 'idea-yogurt-bowl',
    name: 'Greek Yogurt & Whey Bowl',
    description: '200g 0% yogurt + 1 scoop whey + berries',
    proteinG: 34,
    carbsG: 22,
    fatG: 3,
    calories: 250,
  },
  {
    id: 'idea-chicken-rice',
    name: 'Chicken & Jasmine Rice',
    description: '130g grilled breast + 150g rice + greens',
    proteinG: 40,
    carbsG: 44,
    fatG: 6,
    calories: 390,
  },
  {
    id: 'idea-cottage-berry',
    name: 'Cottage Cheese & Almond Crunch',
    description: '220g low-fat cottage cheese + 15g almonds + honey',
    proteinG: 28,
    carbsG: 16,
    fatG: 9,
    calories: 260,
  },
  {
    id: 'idea-tuna-rice-cakes',
    name: 'Seared Tuna & Rice Cakes',
    description: '140g yellowfin tuna + 3 rice cakes + avocado',
    proteinG: 33,
    carbsG: 26,
    fatG: 5,
    calories: 285,
  },
];

export const WORKOUT_TEMPLATES: Array<{
  id: string;
  title: string;
  split: 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Full Body';
  durationMin: number;
  exercises: Array<{
    name: string;
    muscleGroup: string;
    category: string;
    sets: number;
    reps: number;
    weightKg: number;
    rir: number;
  }>;
}> = [
  {
    id: 'tpl-push-b',
    title: 'Push Day B — Hypertrophy',
    split: 'Push',
    durationMin: 45,
    exercises: [
      {
        name: 'Barbell Overhead Press',
        muscleGroup: 'Shoulders',
        category: 'Compound',
        sets: 4,
        reps: 8,
        weightKg: 52.5,
        rir: 2,
      },
      {
        name: 'Dumbbell Lateral Raise',
        muscleGroup: 'Side Delts',
        category: 'Isolation',
        sets: 3,
        reps: 14,
        weightKg: 12,
        rir: 1,
      },
      {
        name: 'Weighted Dip',
        muscleGroup: 'Chest & Triceps',
        category: 'Compound',
        sets: 3,
        reps: 10,
        weightKg: 15,
        rir: 2,
      },
    ],
  },
  {
    id: 'tpl-pull-a',
    title: 'Pull Day A — Back & Biceps',
    split: 'Pull',
    durationMin: 50,
    exercises: [
      {
        name: 'Weighted Pull-Up',
        muscleGroup: 'Lats & Upper Back',
        category: 'Compound',
        sets: 4,
        reps: 8,
        weightKg: 12.5,
        rir: 2,
      },
      {
        name: 'Incline Cable Fly',
        muscleGroup: 'Rear Delts / Upper Back',
        category: 'Isolation',
        sets: 3,
        reps: 14,
        weightKg: 12,
        rir: 1,
      },
    ],
  },
  {
    id: 'tpl-legs-power',
    title: 'Lower Body Strength',
    split: 'Legs',
    durationMin: 55,
    exercises: [
      {
        name: 'Barbell Back Squat',
        muscleGroup: 'Quads & Glutes',
        category: 'Compound',
        sets: 4,
        reps: 6,
        weightKg: 115,
        rir: 2,
      },
    ],
  },
];

export const INITIAL_PROFILE: UserProfile = {
  uid: 'local-athlete',
  displayName: 'Athlete',
  photoUrl: STITCH_IMAGES.avatarAthlete,
  goalMode: 'Lean Recomp',
  xp: 0,
  level: 1,
  streakDays: 0,
  currentWeightKg: 0,
  seeded: false,
};

export const INITIAL_WORKOUTS: Workout[] = [];

export const INITIAL_LIFT_SETS: LiftSet[] = [];

export const INITIAL_WEIGHT_LOGS: WeightLog[] = [];

export const INITIAL_PROGRESS_PHOTOS: ProgressPhoto[] = [];

export const INITIAL_MEALS: MealLog[] = [];

export const INITIAL_XP_EVENTS: XpEvent[] = [];

export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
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
  const m = Number(parts[1]) - 1;
  return `${months[m] ?? 'Jan'} ${parts[2]}`;
}

export function formatFullDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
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
  const m = Number(parts[1]) - 1;
  return `${months[m] ?? 'Jan'} ${parts[2]}, ${parts[0]}`;
}

export function getTierForLevel(level: number): {
  name: string;
  range: string;
} {
  if (level <= 5) return { name: 'Bronze Tier', range: 'Levels 1–5' };
  if (level <= 15) return { name: 'Iron Tier', range: 'Levels 6–15' };
  return { name: 'Steel Tier', range: 'Levels 16–30' };
}

export function getLevelXpProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  levelSpanXp: number;
  percent: number;
  xpToNext: number;
} {
  const levelSpanXp = 250;
  const safeXp = Math.max(0, Math.round(xp));
  const level = Math.floor(safeXp / levelSpanXp) + 1;
  const currentLevelXp = safeXp % levelSpanXp;
  const percent = Math.min(100, Math.round((currentLevelXp / levelSpanXp) * 100));
  const xpToNext = levelSpanXp - currentLevelXp;
  return {
    level,
    currentLevelXp,
    levelSpanXp,
    percent,
    xpToNext,
  };
}
