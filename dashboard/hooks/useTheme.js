"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "panopteez-theme";

export function useTheme() {
  const [theme, setThemeState] = useState("dark");

  const applyTheme = useCallback((next) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.style.colorScheme = next;
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    applyTheme(stored === "light" ? "light" : "dark");
  }, [applyTheme]);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === "dark" ? "light" : "dark");
  }, [applyTheme, theme]);

  return { theme, toggleTheme };
}
