"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useTheme } from "@/hooks/useTheme";

function useHasHydrated() {
  return useSyncExternalStore(
    (onStoreChange) => {
      Promise.resolve().then(onStoreChange);
      return () => {};
    },
    () => true,
    () => false
  );
}

export function ThemeToggle() {
  const { isLight, toggle } = useTheme();
  const hydrated = useHasHydrated();
  const light = hydrated && isLight;

  return (
    <button
      type="button"
      onClick={hydrated ? toggle : undefined}
      className="button h-8 w-8 px-0"
      aria-label={light ? "切换到深色" : "切换到浅色"}
      title={light ? "切换到深色" : "切换到浅色"}
    >
      {light ? <Moon size={15} /> : <Sun size={15} />}
      <span className="sr-only">{light ? "Dark" : "Light"}</span>
    </button>
  );
}
