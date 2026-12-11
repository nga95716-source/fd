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

export const TODAY_DATE_STR = '2026-12-11';

export const CALENDAR_WEEK_DAYS = [
  { dateStr: '2026-12-06', dayLetter: 'S', dayNum: '06', trained: false },
  { dateStr: '2026-12-07', dayLetter: 'M', dayNum: '07', trained: true },
  { dateStr: '2026-12-08', dayLetter: 'T', dayNum: '08', trained: true },
  { dateStr: '2026-12-09', dayLetter: 'W', dayNum: '09', trained: false },
  { dateStr: '2026-12-10', dayLetter: 'T', dayNum: '10', trained: true },
  { dateStr: '2026-12-11', dayLetter: 'F', dayNum: '11', trained: true },
  { dateStr: '2026-12-12', dayLetter: 'S', dayNum: '12', trained: false },
];

export const EXERCISE_LIBRARY: ExerciseLibraryItem[] = [
  {
    name: 'Barbell Bench Press',
    muscleGroup: 'Chest',
    category: 'Compound',
    defaultSets: 4,
    defaultReps: 6,
    defaultWeightKg: 82.5,
    defaultRir: 2,
    prKg: 85.0,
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
    defaultWeightKg: 30.0,
    defaultRir: 1,
    prKg: 32.5,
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
    defaultWeightKg: 27.5,
    defaultRir: 2,
    prKg: 32.0,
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
    defaultWeightKg: 14.0,
    defaultRir: 1,
    prKg: 17.5,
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
    defaultWeightKg: 22.5,
    defaultRir: 2,
    prKg: 27.5,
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
    defaultWeightKg: 52.5,
    defaultRir: 2,
    prKg: 57.5,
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
    defaultWeightKg: 12.0,
    defaultRir: 1,
    prKg: 15.0,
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
    defaultWeightKg: 15.0,
    defaultRir: 2,
    prKg: 25.0,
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
    defaultWeightKg: 12.5,
    defaultRir: 2,
    prKg: 20.0,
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
    defaultWeightKg: 115.0,
    defaultRir: 2,
    prKg: 125.0,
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
  uid: 'demo-athlete',
  displayName: 'Alex',
  photoUrl: STITCH_IMAGES.avatarAthlete,
  goalMode: 'Lean Recomp',
  xp: 1420,
  level: 12,
  streakDays: 14,
  currentWeightKg: 74.8,
  seeded: true,
};

export const INITIAL_WORKOUTS: Workout[] = [
  {
    id: 'wk-upper-power',
    ownerId: 'demo-athlete',
    title: 'Upper Body Power',
    split: 'Push',
    dateStr: TODAY_DATE_STR,
    durationMin: 45,
    completed: false,
    exercises: [
      {
        id: 'ex-bench',
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        category: 'Compound',
        sets: 3,
        reps: 6,
        weightKg: 82.5,
        rir: 2,
        prKg: 85.0,
        guideImage: STITCH_IMAGES.exerciseBenchForm,
        cues: [
          'Pin shoulder blades down and back; keep feet planted flat.',
          'Lower the bar to mid-chest over 2 seconds with elbows at 45°.',
          'Drive straight up and stop with 1–2 reps in reserve (RIR).',
        ],
      },
      {
        id: 'ex-incline-db',
        name: 'Incline DB Press',
        muscleGroup: 'Upper Chest',
        category: 'Compound',
        sets: 3,
        reps: 10,
        weightKg: 30.0,
        rir: 1,
        prKg: 32.5,
        guideImage: STITCH_IMAGES.workoutUpperPower,
        cues: [
          'Set the bench to 30° and retract scapulae before pressing.',
          'Lower dumbbells outside upper chest until deep stretch.',
          'Press smoothly toward the midline without locking out hard.',
        ],
      },
      {
        id: 'ex-cable-pushdown',
        name: 'Cable Tricep Pushdown',
        muscleGroup: 'Triceps',
        category: 'Isolation',
        sets: 3,
        reps: 12,
        weightKg: 27.5,
        rir: 2,
        prKg: 32.0,
        guideImage: STITCH_IMAGES.workoutUpperPower,
        cues: [
          'Lock upper arms vertically against your ribcage.',
          'Extend down fully and squeeze the lateral triceps head.',
          'Control the return up to 90° elbow flexion.',
        ],
      },
    ],
  },
  {
    id: 'wk-pull-strength',
    ownerId: 'demo-athlete',
    title: 'Posterior Chain & Pull',
    split: 'Pull',
    dateStr: '2026-12-10',
    durationMin: 50,
    completed: true,
    exercises: [
      {
        id: 'ex-pullup',
        name: 'Weighted Pull-Up',
        muscleGroup: 'Lats & Upper Back',
        category: 'Compound',
        sets: 4,
        reps: 8,
        weightKg: 12.5,
        rir: 2,
        prKg: 20.0,
      },
    ],
  },
  {
    id: 'wk-legs-hypertrophy',
    ownerId: 'demo-athlete',
    title: 'Lower Body Power',
    split: 'Legs',
    dateStr: '2026-12-08',
    durationMin: 55,
    completed: true,
    exercises: [
      {
        id: 'ex-squat',
        name: 'Barbell Back Squat',
        muscleGroup: 'Quads & Glutes',
        category: 'Compound',
        sets: 4,
        reps: 6,
        weightKg: 115.0,
        rir: 2,
        prKg: 125.0,
      },
    ],
  },
];

export const INITIAL_LIFT_SETS: LiftSet[] = [
  {
    id: 'set-bench-1',
    ownerId: 'demo-athlete',
    workoutId: 'wk-upper-power',
    exerciseName: 'Barbell Bench Press',
    weightKg: 80.0,
    reps: 8,
    rir: 2,
    isPr: false,
    dateStr: TODAY_DATE_STR,
  },
  {
    id: 'set-bench-2',
    ownerId: 'demo-athlete',
    workoutId: 'wk-upper-power',
    exerciseName: 'Barbell Bench Press',
    weightKg: 82.5,
    reps: 6,
    rir: 2,
    isPr: false,
    dateStr: TODAY_DATE_STR,
  },
];

export const INITIAL_WEIGHT_LOGS: WeightLog[] = [
  {
    id: 'wl-2026-12-11',
    ownerId: 'demo-athlete',
    weightKg: 74.8,
    deltaKg: -0.2,
    dateStr: '2026-12-11',
    timeStr: '07:20',
    note: 'Morning fasted',
  },
  {
    id: 'wl-2026-12-09',
    ownerId: 'demo-athlete',
    weightKg: 75.0,
    deltaKg: -0.1,
    dateStr: '2026-12-09',
    timeStr: '07:15',
    note: 'Morning fasted',
  },
  {
    id: 'wl-2026-12-04',
    ownerId: 'demo-athlete',
    weightKg: 75.1,
    deltaKg: -0.3,
    dateStr: '2026-12-04',
    timeStr: 'Photo check-in',
    note: 'Front & side check-in',
  },
  {
    id: 'wl-2026-11-29',
    ownerId: 'demo-athlete',
    weightKg: 75.4,
    deltaKg: 0.0,
    dateStr: '2026-11-29',
    timeStr: '07:35',
    note: 'Morning fasted',
  },
  {
    id: 'wl-2026-11-10',
    ownerId: 'demo-athlete',
    weightKg: 76.0,
    deltaKg: -0.4,
    dateStr: '2026-11-10',
    timeStr: '07:25',
    note: 'Mid-block check',
  },
  {
    id: 'wl-2026-10-15',
    ownerId: 'demo-athlete',
    weightKg: 76.8,
    deltaKg: -0.4,
    dateStr: '2026-10-15',
    timeStr: 'Photo check-in',
    note: 'Baseline check-in',
  },
  {
    id: 'wl-2026-10-01',
    ownerId: 'demo-athlete',
    weightKg: 77.2,
    deltaKg: 0.0,
    dateStr: '2026-10-01',
    timeStr: '07:30',
    note: 'Start of block',
  },
];

export const INITIAL_PROGRESS_PHOTOS: ProgressPhoto[] = [
  {
    id: 'ph-2026-12-04',
    ownerId: 'demo-athlete',
    dateStr: '2026-12-04',
    label: 'Dec 04',
    weightKg: 75.1,
    imageUrl: STITCH_IMAGES.progressCheckinLatest,
    note: 'Leaner waist, upper chest fullness holding steady',
  },
  {
    id: 'ph-2026-10-15',
    ownerId: 'demo-athlete',
    dateStr: '2026-10-15',
    label: 'Oct 15',
    weightKg: 77.2,
    imageUrl: STITCH_IMAGES.progressCheckinOlder,
    note: 'Baseline start of recomp phase',
  },
];

export const INITIAL_MEALS: MealLog[] = [
  {
    id: 'meal-1',
    ownerId: 'demo-athlete',
    name: 'Egg Whites & Oats',
    proteinG: 42,
    carbsG: 68,
    fatG: 14,
    calories: 565,
    dateStr: TODAY_DATE_STR,
  },
  {
    id: 'meal-2',
    ownerId: 'demo-athlete',
    name: 'Salmon Poke Bowl',
    proteinG: 52,
    carbsG: 82,
    fatG: 24,
    calories: 750,
    dateStr: TODAY_DATE_STR,
  },
  {
    id: 'meal-3',
    ownerId: 'demo-athlete',
    name: 'Post-Lift Shake & Banana',
    proteinG: 54,
    carbsG: 60,
    fatG: 16,
    calories: 625,
    dateStr: TODAY_DATE_STR,
  },
];

export const INITIAL_XP_EVENTS: XpEvent[] = [
  {
    id: 'xp-1',
    ownerId: 'demo-athlete',
    title: 'Bench Press PR · 85.0 kg',
    subtitle: 'Dec 10 · Upper Body Power',
    xpAmount: 50,
    category: 'pr',
  },
  {
    id: 'xp-2',
    ownerId: 'demo-athlete',
    title: 'Morning Weigh-In · 74.8 kg',
    subtitle: 'Dec 11 · 14d Streak Bonus',
    xpAmount: 15,
    category: 'weighin',
  },
];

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
  return `${months[m] ?? 'Dec'} ${parts[2]}`;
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
  return `${months[m] ?? 'Dec'} ${parts[2]}, ${parts[0]}`;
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
  // Level 12 spans 1,000 -> 2,000? Notice in Stitch:
  // "Level 12 · Iron Tier" and "1,420 / 2,000 XP", "580 XP to Level 13", bar width 71% (1420/2000 = 0.71!)
  // Let's keep XP bar directly showing xp within the 2,000 XP threshold per tier/level milestone so 1420 / 2000 = 71% and 580 to Level 13!
  const levelSpanXp = 2000;
  const level = Math.max(12, 12 + Math.floor((xp - 1420 + 1420) / levelSpanXp) - 0);
  // Wait: if xp < 2000 -> level 12; if xp >= 2000 -> level 13 + floor((xp - 2000)/2000)
  const computedLevel = xp < 2000 ? 12 : 13 + Math.floor((xp - 2000) / levelSpanXp);
  const currentLevelXp = xp < 2000 ? xp : ((xp - 2000) % levelSpanXp);
  const percent = Math.min(100, Math.round((currentLevelXp / levelSpanXp) * 100));
  const xpToNext = Math.max(0, levelSpanXp - currentLevelXp);
  void level;
  return {
    level: computedLevel,
    currentLevelXp,
    levelSpanXp,
    percent,
    xpToNext,
  };
}
