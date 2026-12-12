import type { Transition, Variants } from 'motion/react';

export const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;

export const screenSlideTransition: Transition = {
  x: {
    type: 'spring',
    stiffness: 340,
    damping: 34,
    mass: 0.85,
  },
  opacity: {
    duration: 0.18,
    ease: SLIDE_EASE,
  },
};

export const screenSlideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? '26%' : '-26%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? '-20%' : '20%',
    opacity: 0,
    pointerEvents: 'none' as const,
  }),
};

export const carouselSlideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 36 : -36,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -36 : 36,
    opacity: 0,
  }),
};

export const sheetBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18, ease: SLIDE_EASE } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: 'easeIn' } },
};

export const sheetPanelVariants: Variants = {
  hidden: { y: 48, opacity: 0, scale: 0.98 },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: {
      y: { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 },
      opacity: { duration: 0.18, ease: SLIDE_EASE },
      scale: { duration: 0.2, ease: SLIDE_EASE },
    },
  },
  exit: {
    y: 36,
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};
