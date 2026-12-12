import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getTodayDateStr, GOAL_TARGETS } from '../data/seedData';
import { useForge } from '../context/ForgeContext';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import type { AppRoute } from '../types/forge';
import { MaterialIcon } from './MaterialIcon';

interface QuickLogSheetModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenAddPhoto: () => void;
  onOpenLogMeal: () => void;
}

export const QuickLogSheetModal: React.FC<QuickLogSheetModalProps> = ({
  open,
  onClose,
  onNavigate,
  onOpenAddPhoto,
  onOpenLogMeal,
}) => {
  const { profile, meals, logWeight } = useForge();
  const [kg, setKg] = useState(
    profile.currentWeightKg > 0 ? profile.currentWeightKg : 70.0,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setKg(profile.currentWeightKg > 0 ? profile.currentWeightKg : 70.0);
  }, [profile.currentWeightKg, open]);

  const todayStr = getTodayDateStr();
  const targetKcal = GOAL_TARGETS[profile.goalMode].calories;
  const loggedKcal = meals
    .filter((m) => m.dateStr === todayStr)
    .reduce((sum, m) => sum + m.calories, 0);
  const remainingKcal = Math.max(0, targetKcal - loggedKcal);

  const handleSaveWeight = async () => {
    setSaving(true);
    try {
      await logWeight(kg, 'Quick weigh-in');
      onClose();
      onNavigate('body');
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
          aria-label="Quick Log"
          variants={sheetBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.section
            aria-label="Quick log menu"
            variants={sheetPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-xl lg:rounded-xl bg-dark-surface-container border-t lg:border border-dark-outline-variant px-page-margin pt-gutter-md pb-gutter-xl flex flex-col gap-gutter-lg"
          >
        {/* Drag Handle */}
        <div className="w-12 h-1.5 rounded-full bg-dark-outline-variant mx-auto" />

        {/* Sheet Header */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-dark-primary">
              Instant Entry
            </span>
            <h2 className="font-headline text-headline-md text-dark-on-surface">
              Quick Log
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close quick log"
            onClick={onClose}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-highest"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </header>

        {/* Inline Fast Weigh-In (kg) */}
        <article className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-dark-on-surface-variant">
              Today&apos;s Weigh-In
            </span>
            <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
              +15 XP
            </span>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-label="Decrease 0.1 kg"
                onClick={() =>
                  setKg((prev) => Math.max(30, Number((prev - 0.1).toFixed(1))))
                }
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface flex items-center justify-center font-mono text-title-md hover:bg-dark-surface-container-highest"
              >
                -
              </button>
              <span className="font-headline text-headline-lg-mobile text-dark-on-surface tabular-nums min-w-[96px] text-center">
                {kg.toFixed(1)} kg
              </span>
              <button
                type="button"
                aria-label="Increase 0.1 kg"
                onClick={() =>
                  setKg((prev) => Math.min(250, Number((prev + 0.1).toFixed(1))))
                }
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface flex items-center justify-center font-mono text-title-md hover:bg-dark-surface-container-highest"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveWeight}
              className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-lime-accent text-on-lime-accent px-gutter-lg py-gutter-sm font-label text-label-md transition-transform active:scale-95 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save kg'}
            </button>
          </div>
        </article>

        {/* 4 Action Destinations */}
        <div className="grid grid-cols-2 gap-gutter-md items-stretch">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('manual-workout');
            }}
            className="h-full text-left rounded-lg bg-dark-surface-container-high border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-lime-accent transition-colors duration-state-change ease-state-change"
          >
            <div className="flex items-center justify-between w-full">
              <MaterialIcon
                name="fitness_center"
                className="text-headline-md text-lime-accent"
              />
              <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                +30 XP
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-dark-on-surface">
                Manual Workout
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Build sets, kg &amp; RIR
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('body');
              onOpenAddPhoto();
            }}
            className="h-full text-left rounded-lg bg-dark-surface-container-high border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-dark-primary transition-colors duration-state-change ease-state-change"
          >
            <div className="flex items-center justify-between w-full">
              <MaterialIcon
                name="photo_camera"
                className="text-headline-md text-dark-primary"
              />
              <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                +20 XP
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-dark-on-surface">
                Progress Photo
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Dated body check-in
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('lifts');
            }}
            className="h-full text-left rounded-lg bg-dark-surface-container-high border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-dark-primary transition-colors duration-state-change ease-state-change"
          >
            <div className="flex items-center justify-between w-full">
              <MaterialIcon
                name="play_circle"
                className="text-headline-md text-dark-primary"
              />
              <span className="font-mono text-mono-sm text-dark-primary tabular-nums">
                +15 XP/set
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-dark-on-surface">
                Log Lift Set
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Track kg, reps &amp; form
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('macros');
              onOpenLogMeal();
            }}
            className="h-full text-left rounded-lg bg-dark-surface-container-high border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-warning transition-colors duration-state-change ease-state-change"
          >
            <div className="flex items-center justify-between w-full">
              <MaterialIcon
                name="pie_chart"
                className="text-headline-md text-warning"
              />
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {remainingKcal} kcal
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-dark-on-surface">
                Log Meal
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                Track P / C / F &amp; ideas
              </span>
            </div>
          </button>
        </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
