"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { pageTransition, springPremium } from "@/lib/motion";

export default function PageTransition({ children }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={reduceMotion ? false : pageTransition.initial}
        animate={reduceMotion ? { opacity: 1, y: 0, filter: "blur(0px)" } : pageTransition.animate}
        exit={reduceMotion ? undefined : pageTransition.exit}
        transition={{ ...springPremium, duration: 0.35 }}
        className="min-h-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
