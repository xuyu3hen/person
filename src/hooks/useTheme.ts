"use client";

import { useTheme as useNextTheme } from "next-themes";
import { useCallback } from "react";

export type ThemeMode = "light" | "dark";

const LIGHT_THEMES = new Set(["light", "anthropic-light"]);

export function useTheme() {
  const { resolvedTheme, theme, setTheme } = useNextTheme();

  const isLight = LIGHT_THEMES.has(resolvedTheme ?? "");

  const toggle = useCallback(() => {
    setTheme(isLight ? "dark" : "light");
  }, [isLight, setTheme]);

  return {
    theme: (theme ?? "system") as ThemeMode | "system",
    resolvedTheme,
    isLight,
    setTheme,
    toggle,
  };
}
