export const springSnappy = { type: "spring", stiffness: 420, damping: 32, mass: 0.75 };
export const springSoft = { type: "spring", stiffness: 280, damping: 30, mass: 0.85 };
export const springPremium = { type: "spring", stiffness: 320, damping: 34, mass: 0.9 };
export const springLayout = { type: "spring", stiffness: 380, damping: 36, mass: 0.85 };

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.97, y: 6 },
  visible: { opacity: 1, scale: 1, y: 0 },
};

export const slideInLeft = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 },
};

export const slideInRight = {
  hidden: { opacity: 0, x: 10 },
  visible: { opacity: 1, x: 0 },
};

export const staggerContainer = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.055, delayChildren: 0.03 },
  },
};

export const staggerFast = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.02 },
  },
};

export const pageTransition = {
  initial: { opacity: 0, y: 10, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -6, filter: "blur(4px)" },
};

export const cardHover = {
  rest: { scale: 1, y: 0 },
  hover: { scale: 1.008, y: -2 },
};

export const tapScale = { scale: 0.985 };
