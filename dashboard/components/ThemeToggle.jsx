"use client";

import Icon from "./Icon";
import { useTheme } from "@/hooks/useTheme";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={`rounded-md transition-colors hover:bg-surface-container-high ${className}`}
    >
      <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} size={20} />
    </button>
  );
}
