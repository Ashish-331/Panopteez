"use client";

import { motion } from "motion/react";
import { fadeUp, springSoft, staggerContainer } from "@/lib/motion";

export function Stagger({ children, className = "", fast = false }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={fast ? { ...staggerContainer, visible: { ...staggerContainer.visible, transition: { staggerChildren: 0.04, delayChildren: 0.02 } } } : staggerContainer}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }) {
  return (
    <motion.div className={className} variants={fadeUp} transition={springSoft}>
      {children}
    </motion.div>
  );
}
