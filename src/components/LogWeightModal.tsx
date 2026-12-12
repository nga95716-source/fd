import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import { MaterialIcon } from './MaterialIcon';

interface LogWeightModalProps {
  open: boolean;
  onClose: () => void;
}

export const LogWeightModal: React.FC<LogWeightModalProps> = ({
  open,
  onClose,
}) => {
  const { profile, logWeight } = useForge();
  const [weightInput, setWeightInput] = useState(
    profile.currentWeightKg > 0 ? profile.currentWeightKg.toFixed(1) : '',
  );
  const [note, setNote] = useState('Morning fasted');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setWeightInput(
        profile.currentWeightKg > 0 ? profile.currentWeightKg.toFixed(1) : '',
      );
      setNote('Morning fasted');
    }
  }, [open, profile.currentWeightKg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (Number.isNaN(parsed) || parsed < 20 || parsed > 400) return;
    setSaving(true);
    try {
      await logWeight(parsed, note);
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
          aria-label="Log body weight"
          variants={sheetBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            variants={sheetPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
          >
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-dark-primary">
              +15 XP Weigh-In
            </span>
            <h2 className="font-headline text-headline-md text-dark-on-surface">
              Log Body Weight
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close weight modal"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </header>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="log-weight-kg"
            className="font-label text-label-md text-dark-on-surface-variant"
          >
            Weight (kg)
          </label>
          <input
            id="log-weight-kg"
            type="number"
            step="0.1"
            min="20"
            max="400"
            required
            placeholder="70.0"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-headline-lg-mobile px-gutter-md py-gutter-sm tabular-nums focus:border-lime-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="log-weight-note"
            className="font-label text-label-md text-dark-on-surface-variant"
          >
            Context Note
          </label>
          <input
            id="log-weight-note"
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Morning fasted"
            className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save Weight (+15 XP)'}
        </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
