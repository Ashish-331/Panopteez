"use client";

import { motion } from "motion/react";
import Icon from "./Icon";
import { useTheme } from "@/hooks/useTheme";
import { tapScale } from "@/lib/motion";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      whileHover={{ scale: 1.06, rotate: 12 }}
      whileTap={tapScale}
      className={`rounded-md transition-colors hover:bg-surface-container-high ${className}`}
    >
      <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} size={20} />
    </motion.button>
  );
}
