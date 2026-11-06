import { type Transition, type Variants } from 'motion/react';

export const springSoft: Transition = {
  type: 'spring',
  stiffness: 120,
  damping: 20,
};

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 26,
};

export const easeOutQuint = [0.23, 1, 0.32, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: easeOutQuint,
    },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

