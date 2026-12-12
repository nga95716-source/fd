import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import { getTodayDateStr, GOAL_TARGETS, MEAL_IDEAS } from '../data/seedData';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import type { GoalMode } from '../types/forge';
import { BLUEPRINT_LIMITS } from '../types/forge';
import { MaterialIcon } from '../components/MaterialIcon';

interface MacrosMealsPageProps {
  logMealSignal: number;
}

export const MacrosMealsPage: React.FC<MacrosMealsPageProps> = ({
  logMealSignal,
}) => {
  const { profile, meals, setGoalMode, logMeal, deleteMeal } = useForge();
  const [logModalOpen, setLogModalOpen] = useState(false);

  const [mealName, setMealName] = useState('');
  const [proteinInput, setProteinInput] = useState('35');
  const [carbsInput, setCarbsInput] = useState('40');
  const [fatInput, setFatInput] = useState('10');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (logMealSignal > 0) {
      setLogModalOpen(true);
    }
  }, [logMealSignal]);

  const todayStr = getTodayDateStr();
  const target = GOAL_TARGETS[profile.goalMode];

  const todaysMeals = useMemo(
    () => meals.filter((m) => m.dateStr === todayStr),
    [meals, todayStr],
  );

  const totals = useMemo(() => {
    return todaysMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        proteinG: acc.proteinG + m.proteinG,
        carbsG: acc.carbsG + m.carbsG,
        fatG: acc.fatG + m.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
    );
  }, [todaysMeals]);

  const kcalLeft = Math.max(0, target.calories - totals.calories);
  const proteinLeft = Math.max(0, target.proteinG - totals.proteinG);
  const carbsLeft = Math.max(0, target.carbsG - totals.carbsG);
  const fatLeft = Math.max(0, target.fatG - totals.fatG);

  const proteinPct = Math.min(
    100,
    Math.round((totals.proteinG / target.proteinG) * 100),
  );
  const carbsPct = Math.min(
    100,
    Math.round((totals.carbsG / target.carbsG) * 100),
  );
  const fatPct = Math.min(100, Math.round((totals.fatG / target.fatG) * 100));

  const recommendedIdeas = useMemo(() => {
    // Show ideas fitting remaining calories when > 0, always showing at least top 2
    const fitting = MEAL_IDEAS.filter(
      (idea) => kcalLeft === 0 || idea.calories <= Math.max(400, kcalLeft),
    );
    return (fitting.length >= 2 ? fitting : MEAL_IDEAS).slice(0, 3);
  }, [kcalLeft]);

  const computedCalories = useMemo(() => {
    const p = parseInt(proteinInput, 10) || 0;
    const c = parseInt(carbsInput, 10) || 0;
    const f = parseInt(fatInput, 10) || 0;
    return p * 4 + c * 4 + f * 9;
  }, [carbsInput, fatInput, proteinInput]);

  const handleLogCustomMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    setSaving(true);
    try {
      await logMeal({
        name: mealName,
        proteinG: parseInt(proteinInput, 10) || 0,
        carbsG: parseInt(carbsInput, 10) || 0,
        fatG: parseInt(fatInput, 10) || 0,
        calories: computedCalories,
      });
      setMealName('');
      setLogModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col">
      {/* Top Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface-variant">
            Nutrition Targets
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-dark-on-surface">
            Macros &amp; Ideas
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setLogModalOpen(true)}
          className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-lime-accent text-on-lime-accent px-gutter-md py-gutter-sm shrink-0 transition-transform duration-state-change ease-state-change active:scale-95 whitespace-nowrap"
        >
          <MaterialIcon name="add" className="text-label-lg" />
          <span className="font-label text-label-md">Log Meal</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Goal Selector + Summary + Logged Today */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Goal Mode Selector */}
          <section aria-label="Nutrition goal">
            <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
              {(['Fat Loss', 'Lean Recomp', 'Muscle Gain'] as GoalMode[]).map(
                (mode) => {
                  const active = profile.goalMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => void setGoalMode(mode)}
                      className={`min-h-[40px] shrink-0 rounded-full px-gutter-lg py-gutter-xs font-label text-label-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                          : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                },
              )}
            </div>
          </section>

          {/* Daily Macro Summary Card */}
          <section aria-label="Daily macro breakdown">
            <article className="rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-dark-on-surface-variant">
                    Remaining Today
                  </span>
                  <div className="flex items-baseline gap-gutter-sm">
                    <span className="font-headline text-display-lg-mobile text-dark-on-surface tabular-nums">
                      {kcalLeft}
                    </span>
                    <span className="font-label text-label-md text-lime-accent">
                      kcal left
                    </span>
                  </div>
                </div>
                <div className="text-right flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                    {totals.calories.toLocaleString()} /{' '}
                    {target.calories.toLocaleString()}
                  </span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {profile.currentWeightKg > 0
                      ? `${profile.currentWeightKg.toFixed(1)} kg · ${profile.goalMode}`
                      : `${profile.goalMode} target`}
                  </span>
                </div>
              </header>

              <div className="grid grid-cols-3 gap-gutter-md pt-gutter-xs border-t border-dark-outline-variant/60">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Protein
                    </span>
                    <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
                      {totals.proteinG}g
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-lime-accent transition-all duration-300"
                      style={{ width: `${proteinPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {proteinLeft}g left
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Carbs
                    </span>
                    <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                      {totals.carbsG}g
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-dark-primary-container transition-all duration-300"
                      style={{ width: `${carbsPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {carbsLeft}g left
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      Fat
                    </span>
                    <span className="font-mono text-mono-sm text-warning tabular-nums">
                      {totals.fatG}g
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-warning transition-all duration-300"
                      style={{ width: `${fatPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {fatLeft}g left
                  </span>
                </div>
              </div>
            </article>
          </section>

          {/* Today's Logged Meals */}
          <section
            aria-label="Today's logged meals"
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              Logged Today
            </h2>

            {todaysMeals.length === 0 ? (
              <article className="rounded-lg bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-lg text-center">
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  No meals logged today. Tap Log Meal or pick an idea to track today&apos;s intake.
                </p>
              </article>
            ) : (
              <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant/60">
                {todaysMeals.map((meal) => (
                  <div
                    key={meal.id}
                    className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-md text-dark-on-surface truncate">
                        {meal.name}
                      </span>
                      <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                        {meal.proteinG}g P · {meal.carbsG}g C · {meal.fatG}g F
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                        {meal.calories} kcal
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${meal.name}`}
                        onClick={() => void deleteMeal(meal.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error"
                      >
                        <MaterialIcon
                          name="delete_outline"
                          className="text-label-lg"
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </article>
            )}
          </section>
        </div>

        {/* Right Column: Smart Meal Ideas */}
        <section
          aria-label="Meal ideas to hit remaining macros"
          className="lg:col-span-6 flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <MaterialIcon
                name="lightbulb"
                className="text-title-md text-lime-accent"
              />
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                {proteinLeft > 0
                  ? `Ideas for ${proteinLeft}g Protein`
                  : 'High-Protein Meal Ideas'}
              </h2>
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Fits {kcalLeft} kcal
            </span>
          </div>

          {recommendedIdeas.map((idea) => (
            <article
              key={idea.id}
              className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  {idea.name}
                </h3>
                <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                  {idea.description}
                </p>
                <div className="flex items-center gap-gutter-sm pt-gutter-xs flex-wrap">
                  <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
                    {idea.proteinG}g P
                  </span>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {idea.carbsG}g C
                  </span>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                    {idea.fatG}g F
                  </span>
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                    · {idea.calories} kcal
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  void logMeal({
                    name: idea.name,
                    proteinG: idea.proteinG,
                    carbsG: idea.carbsG,
                    fatG: idea.fatG,
                    calories: idea.calories,
                  })
                }
                className="min-h-[40px] shrink-0 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs text-lime-accent font-label text-label-md hover:bg-dark-surface-container-highest whitespace-nowrap"
              >
                + Log
              </button>
            </article>
          ))}
        </section>
      </main>

      {/* Log Custom Meal Modal */}
      <AnimatePresence>
        {logModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Log meal"
            variants={sheetBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm"
            onClick={() => setLogModalOpen(false)}
          >
            <motion.form
              onSubmit={handleLogCustomMeal}
              variants={sheetPanelVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
            <header className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-primary">
                  Daily Nutrition
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  Log Meal
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close meal modal"
                onClick={() => setLogModalOpen(false)}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="meal-name-input"
                className="font-label text-label-md text-dark-on-surface-variant"
              >
                Meal Name
              </label>
              <input
                id="meal-name-input"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.MEAL_NAME_MAX}
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="Turkey & Sweet Potato Bowl"
                className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="meal-protein"
                  className="font-label text-label-sm text-dark-on-surface-variant"
                >
                  Protein (g)
                </label>
                <input
                  id="meal-protein"
                  type="number"
                  min="0"
                  max="500"
                  required
                  value={proteinInput}
                  onChange={(e) => setProteinInput(e.target.value)}
                  className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-lime-accent font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="meal-carbs"
                  className="font-label text-label-sm text-dark-on-surface-variant"
                >
                  Carbs (g)
                </label>
                <input
                  id="meal-carbs"
                  type="number"
                  min="0"
                  max="1000"
                  required
                  value={carbsInput}
                  onChange={(e) => setCarbsInput(e.target.value)}
                  className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-dark-primary font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="meal-fat"
                  className="font-label text-label-sm text-dark-on-surface-variant"
                >
                  Fat (g)
                </label>
                <input
                  id="meal-fat"
                  type="number"
                  min="0"
                  max="500"
                  required
                  value={fatInput}
                  onChange={(e) => setFatInput(e.target.value)}
                  className="w-full rounded-sm bg-dark-surface-container-high border border-dark-outline-variant text-warning font-mono text-mono-md px-gutter-sm py-gutter-xs text-center tabular-nums focus:border-lime-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant/60 px-gutter-md py-gutter-sm flex items-center justify-between">
              <span className="font-label text-label-md text-dark-on-surface-variant">
                Estimated Energy
              </span>
              <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                {computedCalories} kcal
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95 disabled:opacity-60"
            >
              {saving ? 'Logging…' : 'Save Meal'}
            </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
