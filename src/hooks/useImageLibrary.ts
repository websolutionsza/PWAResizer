"use client";

/**
 * Image library: the list of loaded source images, the active one, and
 * resource cleanup (Object URLs + ImageBitmap.close) on removal/reset.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { disposeImage, loadImages, type LoadResult } from "../lib/imageLoad";
import type { LoadedImage } from "../lib/types";

export interface ImageLibrary {
  images: LoadedImage[];
  activeIndex: number;
  active: LoadedImage | null;
  loading: boolean;
  warnings: string[];
  addFiles: (files: File[]) => Promise<void>;
  removeAt: (index: number) => void;
  replaceActive: (index: number, image: LoadedImage) => void;
  clear: () => void;
  setActiveIndex: (i: number) => void;
  dismissWarnings: () => void;
}

export function useImageLibrary(): ImageLibrary {
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const imagesRef = useRef<LoadedImage[]>([]);
  imagesRef.current = images;

  // Cleanup every image on unmount.
  useEffect(() => {
    return () => {
      for (const img of imagesRef.current) disposeImage(img);
    };
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    setLoading(true);
    try {
      const result: LoadResult = await loadImages(files);
      if (result.images.length > 0) {
        const prev = imagesRef.current;
        // Replace duplicates by name+size so re-selecting a file is idempotent.
        const seen = new Set(result.images.map((r) => `${r.name}:${r.bytes}`));
        const kept = prev.filter((p) => !seen.has(`${p.name}:${p.bytes}`));
        const merged = [...kept, ...result.images];
        setImages(merged);
        // Make the first newly added image active (or keep a valid selection).
        setActiveIndex((cur) => {
          if (merged.length === 0) return -1;
          if (prev.length === 0) return 0;
          if (kept.length > prev.length) return Math.min(kept.length, merged.length - 1);
          return Math.min(Math.max(cur, 0), merged.length - 1);
        });
        setWarnings(result.warnings);
      } else {
        setWarnings(result.warnings.length > 0 ? result.warnings : ["No valid images could be loaded."]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const removeAt = useCallback((index: number) => {
    setImages((prev) => {
      const target = prev[index];
      if (!target) return prev;
      disposeImage(target);
      const next = prev.filter((_, i) => i !== index);
      setActiveIndex((cur) => {
        if (next.length === 0) return -1;
        if (index < cur) return cur - 1;
        return Math.min(cur, next.length - 1);
      });
      return next;
    });
  }, []);

  const replaceActive = useCallback((index: number, image: LoadedImage) => {
    setImages((prev) => {
      const old = prev[index];
      if (!old) return prev;
      disposeImage(old);
      const next = [...prev];
      next[index] = { ...image, id: old.id };
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    for (const img of imagesRef.current) disposeImage(img);
    setImages([]);
    setActiveIndex(-1);
    setWarnings([]);
  }, []);

  const dismissWarnings = useCallback(() => setWarnings([]), []);

  const active = activeIndex >= 0 && activeIndex < images.length ? images[activeIndex] : null;

  return {
    images,
    activeIndex,
    active,
    loading,
    warnings,
    addFiles,
    removeAt,
    replaceActive,
    clear,
    setActiveIndex,
    dismissWarnings,
  };
}
