"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  downloadBlob,
  estimateSize,
  exportZip,
  renderSingle,
  singleFileName,
  zipFileName,
  type ZipProgress,
} from "../lib/export";
import { formatFileSize } from "../lib/imageLoad";
import { applyTrim, extractDominantColor, filesFromPaste, findTrimBounds } from "../lib/features";
import { SIZE_PRESETS } from "../lib/presets";
import type { LoadedImage, Settings } from "../lib/types";
import { applyTheme, useSettings } from "../hooks/useSettings";
import { useImageLibrary } from "../hooks/useImageLibrary";
import CropStage from "../components/CropStage";
import PreviewStrip from "../components/PreviewStrip";
import Sidebar from "../components/Sidebar";
import { Footer, TopBar } from "../components/Header";
import { ToastArea, useToast } from "../components/Toast";
import { IconClose, IconDownload, IconPackage, IconReset, IconUpload } from "../components/icons";

export default function ResizerPage() {
  const { settings, hydrated, update, updateFrame, updateTransform, reset } = useSettings();
  const library = useImageLibrary();
  const { toast, showToast } = useToast();

  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [zipProgress, setZipProgress] = useState<ZipProgress | null>(null);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [dominantColor, setDominantColor] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const image = library.active;
  const hasImage = image !== null;
  const zipBusy = processing || zipProgress !== null;

  // ---------------- Theme ----------------
  useEffect(() => {
    const stored = localStorage.getItem("pwa-theme");
    const initial: "light" | "dark" = stored === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", initial);
    setTheme(initial);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((cur) => {
      const next = cur === "dark" ? "light" : "dark";
      applyTheme(next);
      return next;
    });
  }, []);

  // ---------------- New image: defaults + dominant color ----------------
  useEffect(() => {
    if (!image) {
      setDominantColor(null);
      return;
    }
    let cancelled = false;
    update({ baseName: image.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9-_]/g, "-") || "icon" });
    try {
      const color = extractDominantColor(image.source);
      if (!cancelled) setDominantColor(color);
    } catch {
      if (!cancelled) setDominantColor(null);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image?.id]);

  // ---------------- Clipboard paste ----------------
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      const target = e.target as HTMLElement | null;
      // Don't hijack pastes into text fields.
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const files = filesFromPaste(e);
      if (files.length === 0) return;
      e.preventDefault();
      void library.addFiles(files);
      showToast("Pasted image from clipboard.", "success");
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [library, showToast]);

  // ---------------- Size estimate (debounced) ----------------
  useEffect(() => {
    if (!image || !hydrated || settings.width < 1 || settings.height < 1 || settings.width > 4096 || settings.height > 4096) {
      setEstimate(null);
      return;
    }
    setEstimating(true);
    const t = setTimeout(async () => {
      try {
        const size = await estimateSize(image, settings.width, settings.height, settings);
        setEstimate(size);
      } catch {
        setEstimate(null);
      } finally {
        setEstimating(false);
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    image?.id,
    hydrated,
    settings.width,
    settings.height,
    settings.format,
    settings.quality,
    settings.transform.offsetX,
    settings.transform.offsetY,
    settings.transform.scale,
    settings.frame.shape,
    settings.frame.radiusPct,
    settings.frame.paddingPct,
    settings.frame.background.enabled,
    settings.frame.background.type,
    settings.frame.background.color1,
    settings.frame.background.color2,
  ]);

  // ---------------- Actions ----------------
  const handleUploadClick = useCallback((): void => {
    fileInputRef.current?.click();
  }, []);

  const handleFiles = useCallback(
    (files: File[]): void => {
      if (files.length === 0) return;
      void library.addFiles(files);
    },
    [library]
  );

  const applyPreset = useCallback(
    (id: string): void => {
      const preset = SIZE_PRESETS.find((p) => p.id === id);
      if (!preset) return;
      setActivePreset(id);
      update({
        width: preset.width,
        height: preset.height,
        maskableZone: preset.maskableZone,
        frame: {
          ...settings.frame,
          shape: preset.shape,
          radiusPct: preset.radiusPct,
          paddingPct: preset.paddingPct,
        },
      });
    },
    [settings.frame, update]
  );

  const useSize = useCallback(
    (w: number, h: number, maskable: boolean): void => {
      update({ width: w, height: h, maskableZone: maskable });
      showToast(`Frame set to ${w} x ${h}.`, "success");
    },
    [update, showToast]
  );

  const handleTrim = useCallback(async (): Promise<void> => {
    if (!image) return;
    const bounds = findTrimBounds(image.source);
    if (!bounds) {
      showToast("No transparent space found around the image.", "warn");
      return;
    }
    try {
      const trimmed = await applyTrim(image, bounds);
      library.replaceActive(library.activeIndex, trimmed);
      updateTransform({ offsetX: 0, offsetY: 0, scale: 1 });
      showToast(`Trimmed to ${bounds.w} x ${bounds.h} px.`, "success");
    } catch {
      showToast("Trimming failed for this image.", "error");
    }
  }, [image, library, updateTransform, showToast]);

  const handleDownload = useCallback(async (): Promise<void> => {
    if (zipBusy || !image) return;
    if (settings.width < 1 || settings.height < 1 || settings.width > 10000 || settings.height > 10000) {
      showToast("Dimensions must be between 1 and 10000 px.", "error");
      return;
    }
    setProcessing(true);
    try {
      if (settings.exportMode === "zip") {
        setZipProgress({ done: 0, total: 1, current: "Starting" });
        const blob = await exportZip(image, settings, (p) => setZipProgress(p));
        downloadBlob(blob, zipFileName(settings.baseName));
        showToast("ZIP package downloaded.", "success");
      } else {
        const blob = await renderSingle(image, settings.width, settings.height, settings);
        downloadBlob(blob, singleFileName(settings.baseName, settings.width, settings.height, settings.format));
        setEstimate(blob.size);
        showToast(`Downloaded ${settings.width} x ${settings.height} ${settings.format.toUpperCase()}.`, "success");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Export failed.", "error");
    } finally {
      setProcessing(false);
      setZipProgress(null);
    }
  }, [zipBusy, image, settings, showToast]);

  const handleReset = useCallback((): void => {
    library.clear();
    reset();
    setActivePreset(null);
    setEstimate(null);
    setDominantColor(null);
    showToast("Workspace reset.", "success");
  }, [library, reset, showToast]);

  const removeImage = useCallback(
    (index: number): void => {
      library.removeAt(index);
    },
    [library]
  );

  // ---------------- Derived ----------------
  const estimateLabel = !hasImage
    ? null
    : estimating
      ? "estimating size"
      : estimate !== null
        ? `~${formatFileSize(estimate)}`
        : null;
  const estimateOnlyZip = hasImage && settings.exportMode === "zip" && !estimating && estimate === null;

  const downloadLabel = settings.exportMode === "zip" ? "Download ZIP" : "Download";

  return (
    <>
      <TopBar theme={theme} onToggleTheme={toggleTheme} />

      <main className="workspace">
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          {/* Upload strip */}
          <div className="panel" style={{ padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleUploadClick}>
              <IconUpload size={14} />
              Upload
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="visually-hidden"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              multiple
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                handleFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <span className="note">
              {hasImage
                ? `${library.images.length} image${library.images.length === 1 ? "" : "s"} loaded. Drop files on the stage or paste with Ctrl V.`
                : "Drop a file on the stage, paste with Ctrl V, or upload. PNG, JPEG, WebP, SVG."}
            </span>
            {library.images.length > 0 && (
              <div className="thumb-strip" style={{ marginLeft: "auto" }}>
                {library.images.map((img, i) => (
                  <div
                    key={img.id}
                    className={`thumb${i === library.activeIndex ? " active" : ""}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${img.name}`}
                    onClick={() => library.setActiveIndex(i)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        library.setActiveIndex(i);
                      }
                    }}
                  >
                    <img src={img.thumbUrl} alt="" />
                    <button
                      type="button"
                      className="remove"
                      aria-label={`Remove ${img.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage(i);
                      }}
                    >
                      <IconClose size={9} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {library.warnings.length > 0 && (
            <div className="note-row warn" role="alert">
              <div style={{ flex: 1 }}>
                {library.warnings.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={library.dismissWarnings}>
                <IconClose size={12} />
                Dismiss
              </button>
            </div>
          )}

          <CropStage
            image={image}
            settings={settings}
            onTransform={updateTransform}
            onShapeChange={(shape) => updateFrame({ shape })}
            onTrim={() => void handleTrim()}
            onUploadClick={handleUploadClick}
            zipBusy={zipBusy}
          />

          <PreviewStrip image={image} settings={settings} />

          {/* Download bar */}
          <div className="download-bar">
            <span className="size-estimate">
              {estimateLabel ? (
                <>
                  Output: <strong>{estimateLabel}</strong>
                </>
              ) : estimateOnlyZip ? (
                <span>ZIP package: full icon kit</span>
              ) : (
                <span>{hasImage ? "Size appears here" : "Load an image to export"}</span>
              )}
            </span>
            <span className="grow" />
            {zipProgress ? (
              <div style={{ flex: 1, minWidth: 140 }} role="status" aria-live="polite">
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round((zipProgress.done / zipProgress.total) * 100)}%` }}
                  />
                </div>
                <div className="progress-meta">
                  <span>{zipProgress.current}</span>
                  <span>
                    {zipProgress.done}/{zipProgress.total}
                  </span>
                </div>
              </div>
            ) : null}
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset} disabled={!hasImage}>
              <IconReset size={14} />
              Reset
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleDownload()}
              disabled={!hasImage || zipBusy}
            >
              {settings.exportMode === "zip" ? <IconPackage size={14} /> : <IconDownload size={14} />}
              {processing ? "Working" : downloadLabel}
            </button>
          </div>
        </div>

        <Sidebar
          settings={settings}
          hasImage={hasImage}
          dominantColor={dominantColor}
          onSettings={update}
          onUseSize={useSize}
          onApplyPreset={applyPreset}
          activePreset={activePreset}
        />
      </main>

      <Footer />
      <ToastArea toast={toast} />
    </>
  );
}
