"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildHeadSnippet,
  downloadBlob,
  estimateSize,
  exportZip,
  renderSingle,
  sanitizeBaseName,
  singleFileName,
  zipFileName,
  type ZipProgress,
} from "../lib/export";
import { formatFileSize } from "../lib/imageLoad";
import { MAX_DIMENSION } from "../lib/render";
import { PRESETS, type PresetInfo } from "../lib/presets";
import type { BackgroundType, ExportMode, MaskShape, OutputFormat, ZipOptions } from "../lib/types";
import { applyTheme, useSettings } from "../hooks/useSettings";
import { useImageLibrary } from "../hooks/useImageLibrary";
import BackgroundCard from "../components/BackgroundCard";
import DimensionsCard from "../components/DimensionsCard";
import ExportCard from "../components/ExportCard";
import FormatCard from "../components/FormatCard";
import MaskCard from "../components/MaskCard";
import MetadataCard from "../components/MetadataCard";
import PresetsCard from "../components/PresetsCard";
import PreviewCard from "../components/PreviewCard";
import SizeGuideModal from "../components/SizeGuideModal";
import UploadCard from "../components/UploadCard";
import CropModal from "../components/CropModal";
import { Footer, Header } from "../components/Header";
import { ToastArea, useToast } from "../components/Toast";
import { IconCheck, IconDownload, IconPackage } from "../components/icons";

interface ResultInfo {
  width: number;
  height: number;
  format: OutputFormat;
  size: number;
}

export default function Resizer() {
  const { settings, update, reset } = useSettings();
  const library = useImageLibrary();
  const { toast, showToast } = useToast();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [zipProgress, setZipProgress] = useState<ZipProgress | null>(null);
  const [result, setResult] = useState<ResultInfo | null>(null);
  const resultBlobRef = useRef<Blob | null>(null);
  const [estimates, setEstimates] = useState<Partial<Record<OutputFormat, number>>>({});
  const [estimating, setEstimating] = useState(false);
  const [errorField, setErrorField] = useState<"width" | "height" | null>(null);
  const [announce, setAnnounce] = useState("");

  const image = library.active;

  // ------------------------------------------------------------------
  // Theme (read stored value after mount to avoid hydration mismatch)
  // ------------------------------------------------------------------
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((cur) => {
      const next = cur === "dark" ? "light" : "dark";
      applyTheme(next);
      return next;
    });
  }, []);

  // ------------------------------------------------------------------
  // When the active image changes: default dimensions + base name.
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!image) return;
    update({ width: image.width, height: image.height, baseName: sanitizeBaseName(image.name.replace(/\.[^.]+$/, "")) });
    setResult(null);
    resultBlobRef.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image?.id]);

  // ------------------------------------------------------------------
  // Dimension changes with aspect lock + validation on commit.
  // ------------------------------------------------------------------
  const setDimensions = useCallback(
    (field: "width" | "height", raw: number | null) => {
      if (raw === null) {
        update(field === "width" ? { width: 0 } : { height: 0 });
        return;
      }
      const clamped = Math.max(0, Math.min(MAX_DIMENSION, Math.round(raw)));
      if (settings.lockAspect && image) {
        const other =
          field === "width"
            ? Math.max(1, Math.round(clamped / (image.aspect || 1)))
            : Math.max(1, Math.round(clamped * (image.aspect || 1)));
        update(
          field === "width"
            ? { width: clamped, height: Math.min(MAX_DIMENSION, other) }
            : { height: clamped, width: Math.min(MAX_DIMENSION, other) }
        );
      } else {
        update(field === "width" ? { width: clamped } : { height: clamped });
      }
      setResult(null);
    },
    [settings.lockAspect, image, update]
  );

  const commitDimension = useCallback(
    (field: "width" | "height") => {
      const value = field === "width" ? settings.width : settings.height;
      if (!value || value < 1) {
        const fallback = image ? (field === "width" ? image.width : image.height) : 192;
        setErrorField(field);
        update(field === "width" ? { width: fallback } : { height: fallback });
        setTimeout(() => setErrorField(null), 800);
      }
    },
    [settings.width, settings.height, image, update]
  );

  // ------------------------------------------------------------------
  // Radius px <-> % two-way sync.
  // ------------------------------------------------------------------
  const setRadiusPx = useCallback(
    (px: number) => {
      const pct = image ? Math.round((px / Math.min(settings.width, settings.height)) * 100) : 0;
      update({ mask: { ...settings.mask, radiusPx: px, radiusPct: Math.min(50, pct) } });
    },
    [settings.width, settings.height, settings.mask, image, update]
  );

  const setRadiusPct = useCallback(
    (pct: number) => {
      const px = Math.round((Math.min(settings.width, settings.height) * pct) / 100);
      update({ mask: { ...settings.mask, radiusPct: pct, radiusPx: px } });
    },
    [settings.width, settings.height, settings.mask, update]
  );

  // ------------------------------------------------------------------
  // Format & quality.
  // ------------------------------------------------------------------
  const setFormat = useCallback(
    (format: OutputFormat) => {
      update({ format });
      setResult(null);
    },
    [update]
  );

  // ------------------------------------------------------------------
  // Presets.
  // ------------------------------------------------------------------
  const applyPreset = useCallback(
    (preset: PresetInfo) => {
      setActivePreset(preset.id);
      update({
        width: preset.width,
        height: preset.height,
        maskableZone: preset.maskableZone,
      });
      setResult(null);
    },
    [update]
  );

  // ------------------------------------------------------------------
  // Size estimates per format (debounced).
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!image || settings.width > 4096 || settings.height > 4096 || settings.width < 1 || settings.height < 1) {
      setEstimates({});
      return;
    }
    setEstimating(true);
    const t = setTimeout(async () => {
      try {
        const formats: OutputFormat[] = ["png", "jpeg", "webp"];
        const out: Partial<Record<OutputFormat, number>> = {};
        for (const f of formats) {
          out[f] = await estimateSize(image, settings.width, settings.height, { ...settings, format: f });
        }
        setEstimates(out);
      } catch {
        setEstimates({});
      } finally {
        setEstimating(false);
      }
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image?.id, settings.width, settings.height, settings.format, settings.quality, JSON.stringify({ mask: settings.mask, border: settings.border, background: settings.background })]);

  // ------------------------------------------------------------------
  // Actions.
  // ------------------------------------------------------------------
  const validateDimensions = useCallback((): { w: number; h: number } | null => {
    const w = settings.width;
    const h = settings.height;
    if (!w || w < 1 || !Number.isFinite(w)) {
      showToast("Please enter a valid width.", "error");
      setErrorField("width");
      setTimeout(() => setErrorField(null), 800);
      return null;
    }
    if (!h || h < 1 || !Number.isFinite(h)) {
      showToast("Please enter a valid height.", "error");
      setErrorField("height");
      setTimeout(() => setErrorField(null), 800);
      return null;
    }
    if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
      showToast(`Dimensions too large. Maximum is ${MAX_DIMENSION}px.`, "error");
      return null;
    }
    return { w, h };
  }, [settings.width, settings.height, showToast]);

  const handleResizeAndDownload = useCallback(async () => {
    if (processing) return;
    if (!image) {
      showToast("Please upload an image first.", "warning");
      return;
    }
    const dims = validateDimensions();
    if (!dims) return;
    setProcessing(true);
    setResult(null);
    setAnnounce("Resizing in progress…");
    try {
      const blob = await renderSingle(image, dims.w, dims.h, settings);
      resultBlobRef.current = blob;
      downloadBlob(blob, singleFileName(settings.baseName, dims.w, dims.h, settings.format));
      setResult({ width: dims.w, height: dims.h, format: settings.format, size: blob.size });
      setAnnounce(`Resized image downloaded: ${dims.w} by ${dims.h} pixels, ${formatFileSize(blob.size)}.`);
      showToast("Image resized and downloaded.", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "An error occurred during resizing.", "error");
    } finally {
      setProcessing(false);
    }
  }, [processing, image, settings, validateDimensions, showToast]);

  const handleDownloadAgain = useCallback(() => {
    const blob = resultBlobRef.current;
    if (!blob || !result) {
      showToast("No resized image available. Please resize first.", "warning");
      return;
    }
    downloadBlob(blob, singleFileName(settings.baseName, result.width, result.height, result.format));
    showToast("Downloaded again.", "info");
  }, [result, settings.baseName, showToast]);

  const handleZipExport = useCallback(async () => {
    if (processing || zipProgress) return;
    if (!image) {
      showToast("Please upload at least one image first.", "warning");
      return;
    }
    setProcessing(true);
    setZipProgress({ done: 0, total: 1, current: "Starting…" });
    try {
      const blob = await exportZip(image, settings, (p) => setZipProgress(p));
      downloadBlob(blob, zipFileName(settings.baseName));
      setAnnounce("ZIP package generated and downloaded.");
      showToast("ZIP package generated successfully.", "info");
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Could not generate the ZIP: ${err.message}. Try fewer sizes or a smaller image.`
          : "Failed to generate ZIP package.",
        "error"
      );
    } finally {
      setProcessing(false);
      setZipProgress(null);
    }
  }, [processing, zipProgress, image, settings, showToast]);

  const handleUseSizeFromGuide = useCallback(
    (row: { width?: number; height?: number; maskable?: boolean }) => {
      if (row.width && row.height) {
        update({ width: row.width, height: row.height, maskableZone: row.maskable === true });
        setResult(null);
      }
      setSizeGuideOpen(false);
      if (!image) showToast("Please upload an image first to use this size.", "warning");
      else showToast("Size applied. Ready to download.", "info");
    },
    [image, update, showToast]
  );

  const handleCropApply = useCallback(
    (cropped: Parameters<typeof library.replaceActive>[1]) => {
      library.replaceActive(library.activeIndex, cropped);
      setCropOpen(false);
      showToast("Image cropped successfully.", "info");
    },
    [library, showToast]
  );

  const handleReset = useCallback(() => {
    library.clear();
    reset();
    setActivePreset(null);
    setResult(null);
    resultBlobRef.current = null;
    setEstimates({});
    showToast("Reset. Settings restored to defaults.", "info");
  }, [library, reset, showToast]);

  // ------------------------------------------------------------------
  // Keyboard: Escape closes modals.
  // ------------------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        setSizeGuideOpen(false);
        setCropOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // ------------------------------------------------------------------
  // Derived values.
  // ------------------------------------------------------------------
  const snippet = useMemo(
    () =>
      image
        ? buildHeadSnippet(settings.baseName, settings.width, settings.height, settings)
        : "<!-- Upload an image and pick a size to generate the snippet -->",
    [image, settings.baseName, settings.width, settings.height, settings]
  );

  const hasImage = image !== null;
  const isZip = settings.exportMode === "zip";

  return (
    <>
      <Header theme={theme} onToggleTheme={toggleTheme} onOpenSizeGuide={() => setSizeGuideOpen(true)} />

      <main className="main">
        <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
          <UploadCard
            images={library.images}
            activeIndex={library.activeIndex}
            loading={library.loading}
            warnings={library.warnings}
            onAddFiles={(files) => void library.addFiles(files)}
            onSelect={library.setActiveIndex}
            onRemove={library.removeAt}
            onDismissWarnings={library.dismissWarnings}
          />

          <DimensionsCard
            width={settings.width}
            height={settings.height}
            lockAspect={settings.lockAspect}
            hasImage={hasImage}
            errorField={errorField}
            onWidthChange={(v) => setDimensions("width", v)}
            onHeightChange={(v) => setDimensions("height", v)}
            onToggleAspect={(checked) => update({ lockAspect: checked })}
            onCommit={commitDimension}
          />

          <FormatCard
            format={settings.format}
            quality={settings.quality}
            estimates={estimates}
            estimating={estimating}
            onFormatChange={setFormat}
            onQualityChange={(quality) => update({ quality })}
          />

          <MaskCard
            enabled={settings.mask.enabled}
            shape={settings.mask.shape}
            radiusPx={settings.mask.radiusPx}
            radiusPct={settings.mask.radiusPct}
            maxWidth={Math.min(settings.width, settings.height) || 192}
            borderWidth={settings.border.width}
            borderColor={settings.border.color}
            borderOuter={settings.border.outer}
            onToggle={(enabled) => update({ mask: { ...settings.mask, enabled } })}
            onShapeChange={(shape: MaskShape) => update({ mask: { ...settings.mask, shape } })}
            onRadiusPx={setRadiusPx}
            onRadiusPct={setRadiusPct}
            onBorderWidth={(width) => update({ border: { ...settings.border, width } })}
            onBorderColor={(color) => update({ border: { ...settings.border, color } })}
            onBorderOuter={(outer) => update({ border: { ...settings.border, outer } })}
          />

          <BackgroundCard
            enabled={settings.background.enabled}
            type={settings.background.type}
            color1={settings.background.color1}
            color2={settings.background.color2}
            angle={settings.background.angle}
            padPct={settings.background.padPct}
            onToggle={(enabled) => update({ background: { ...settings.background, enabled } })}
            onTypeChange={(type: BackgroundType) => update({ background: { ...settings.background, type } })}
            onColor1={(color1) => update({ background: { ...settings.background, color1 } })}
            onColor2={(color2) => update({ background: { ...settings.background, color2 } })}
            onAngle={(angle) => update({ background: { ...settings.background, angle } })}
            onPad={(padPct) => update({ background: { ...settings.background, padPct } })}
          />
        </div>

        <div className="preview-pane">
          <PreviewCard
            image={image}
            settings={settings}
            width={settings.width}
            height={settings.height}
            onOpenCrop={() => {
              if (!image) {
                showToast("Please upload an image first to crop.", "warning");
                return;
              }
              setCropOpen(true);
            }}
            onToggleMaskable={(maskableZone) => update({ maskableZone })}
          />

          {result && (
            <div className="result-card" role="status" aria-live="polite">
              <IconCheck className="icon result-icon" />
              <div style={{ minWidth: 0 }}>
                <span className="card-label">Resize Complete</span>
                <div className="result-details">
                  <span>{result.width} × {result.height} px</span>
                  <span>{result.format.toUpperCase()}</span>
                  <span>{formatFileSize(result.size)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={handleDownloadAgain}
                >
                  <IconDownload className="icon-sm" /> Download Again
                </button>
              </div>
            </div>
          )}

          <PresetsCard activePreset={activePreset} onApplyPreset={applyPreset} />

          <ExportCard
            settings={settings}
            hasImage={hasImage}
            zipProgress={zipProgress}
            onModeChange={(mode: ExportMode) => update({ exportMode: mode })}
            onZipOption={(key: keyof ZipOptions, value) =>
              update({ zip: { ...settings.zip, [key]: value } })
            }
            onBaseNameChange={(baseName) => update({ baseName })}
          />

          <MetadataCard snippet={snippet} hasImage={hasImage} />
        </div>

        <div className="actions-row actions-sticky">
          <div style={{ display: isZip ? "none" : "block" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleResizeAndDownload()}
              disabled={!hasImage || processing}
            >
              <IconDownload className="icon-sm" />
              {processing ? "Processing…" : result ? "Resize and Download Again" : "Resize and Download"}
            </button>
          </div>
          {isZip && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleZipExport()}
              disabled={!hasImage || processing || zipProgress !== null}
            >
              <IconPackage className="icon-sm" />
              {zipProgress ? "Generating ZIP…" : "Download ZIP Package"}
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReset} disabled={!hasImage}>
            Reset — start over
          </button>
        </div>
      </main>

      <Footer />

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        onUseSize={handleUseSizeFromGuide}
      />

      <CropModal
        open={cropOpen}
        image={image}
        onClose={() => setCropOpen(false)}
        onApply={handleCropApply}
      />

      <ToastArea toast={toast} />

      <div aria-live="polite" className="visually-hidden">
        {announce}
      </div>
    </>
  );
}
