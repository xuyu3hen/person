"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun, Palette } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "OpenAI Light", icon: Sun },
  { value: "dark", label: "OpenAI Dark", icon: Moon },
  { value: "anthropic-light", label: "Claude Light", icon: Palette },
  { value: "anthropic-dark", label: "Claude Dark", icon: Palette },
  { value: "monochrome", label: "Monochrome", icon: Palette },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) return <div className="h-8 w-8" />;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 px-0"
        onClick={() => setOpen(!open)}
        aria-label="Toggle theme"
      >
        <Sun className="h-[15px] w-[15px]" />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12, ease: "easeOut" }}
            className="absolute right-0 top-10 z-50 w-48 rounded-[6px] border border-[color:var(--border-strong)] bg-[color:var(--panel-strong)] p-1"
          >
            {THEMES.map((t) => (
              <button
                key={t.value}
                onClick={() => {
                  setTheme(t.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-[4px] px-3 py-1.5 text-[12.5px] transition-colors",
                  theme === t.value
                    ? "bg-[color:var(--surface)] text-[color:var(--text)]"
                    : "text-[color:var(--muted)] hover:bg-[color:var(--surface)] hover:text-[color:var(--text)]"
                )}
              >
                <t.icon size={14} />
                <span>{t.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
