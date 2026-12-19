"use client";

/**
 * App settings with localStorage persistence: format, quality, preset, frame
 * padding and shape, theme colors, transform. Survives reloads.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, type Settings } from "../lib/types";

const STORAGE_KEY = "pwa-resizer-settings-v2";
const THEME_KEY = "pwa-theme";

function mergeSettings(stored: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!stored || typeof stored !== "object") return d;
  const s = stored as Partial<Settings>;
  return {
    ...d,
    ...s,
    transform: { ...d.transform, ...(s.transform ?? {}) },
    frame: {
      ...d.frame,
      ...(s.frame ?? {}),
      background: { ...d.frame.background, ...(s.frame?.background ?? {}) },
      border: { ...d.frame.border, ...(s.frame?.border ?? {}) },
    },
    manifest: { ...d.manifest, ...(s.manifest ?? {}) },
    zip: { ...d.zip, ...(s.zip ?? {}) },
  };
}

export function useSettings(): {
  settings: Settings;
  hydrated: boolean;
  update: (patch: Partial<Settings>) => void;
  updateFrame: (patch: Partial<Settings["frame"]>) => void;
  updateTransform: (patch: Partial<Settings["transform"]>) => void;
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

  const updateFrame = useCallback((patch: Partial<Settings["frame"]>) => {
    setSettings((prev) => ({ ...prev, frame: { ...prev.frame, ...patch } }));
  }, []);

  const updateTransform = useCallback((patch: Partial<Settings["transform"]>) => {
    setSettings((prev) => ({
      ...prev,
      transform: { ...prev.transform, ...patch },
    }));
  }, []);

  const reset = useCallback(() => {
    setSettings((prev) => ({ ...DEFAULT_SETTINGS, manifest: prev.manifest, baseName: prev.baseName }));
  }, []);

  return { settings, hydrated, update, updateFrame, updateTransform, reset };
}

export function getStoredTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
}

export function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0b0d10" : "#ffffff");
}
