"use client";

/**
 * App settings with localStorage persistence. Settings survive reloads so
 * the user's mask, background, quality, aspect lock etc. are remembered.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, type Settings } from "../lib/types";

const STORAGE_KEY = "pwa-resizer-settings-v1";
const THEME_KEY = "pwa-theme";

function mergeSettings(stored: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!stored || typeof stored !== "object") return d;
  const s = stored as Partial<Settings>;
  return {
    ...d,
    ...s,
    mask: { ...d.mask, ...(s.mask ?? {}) },
    border: { ...d.border, ...(s.border ?? {}) },
    background: { ...d.background, ...(s.background ?? {}) },
    zip: { ...d.zip, ...(s.zip ?? {}) },
  };
}

export function useSettings(): {
  settings: Settings;
  hydrated: boolean;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
} {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    let stored: unknown = null;
    try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    } catch {
      stored = null;
    }
    setSettings(mergeSettings(stored));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage may be unavailable (private mode); settings just won't persist.
    }
  }, [settings, hydrated]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, hydrated, update, reset };
}

export function getStoredTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

export function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0a0a0a" : "#ffffff");
}
