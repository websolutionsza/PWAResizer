"use client";

import { zipFileCount, zipFileName } from "../lib/export";
import type { ExportMode, Settings, ZipOptions } from "../lib/types";

interface ExportCardProps {
  settings: Settings;
  hasImage: boolean;
  zipProgress: { done: number; total: number; current: string } | null;
  onModeChange: (mode: ExportMode) => void;
  onZipOption: (key: keyof ZipOptions, value: boolean) => void;
  onBaseNameChange: (value: string) => void;
}

export default function ExportCard({
  settings,
  hasImage,
  zipProgress,
  onModeChange,
  onZipOption,
  onBaseNameChange,
}: ExportCardProps) {
  const isZip = settings.exportMode === "zip";
  return (
    <div className="card" id="batchCard">
      <div className="card-header">
        <span className="card-label">Batch and Package</span>
      </div>

      <div className="sub-section">
        <fieldset style={{ border: "none" }}>
          <legend className="sub-label">Export Options</legend>
          <div className="chip-row" role="radiogroup" aria-label="Export mode">
            <label className="chip">
              <input
                type="radio"
                name="export-mode"
                value="single"
                checked={!isZip}
                onChange={() => onModeChange("single")}
              />
              <span>Single File</span>
            </label>
            <label className="chip">
              <input
                type="radio"
                name="export-mode"
                value="zip"
                checked={isZip}
                onChange={() => onModeChange("zip")}
              />
              <span>ZIP Package</span>
            </label>
          </div>
        </fieldset>
        <p className="safe-zone-note" style={{ marginTop: 8 }}>
          {isZip
            ? "Generates a full PWA icon package (manifest.json, favicons, splash screens and tiles) in one ZIP."
            : "Exports the current image at the dimensions above."}
        </p>
      </div>

      <div className="sub-section">
        <label className="sub-label" htmlFor="baseName">
          Base file name
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            id="baseName"
            type="text"
            className="input-styled"
            value={settings.baseName}
            disabled={!hasImage}
            onChange={(e) => onBaseNameChange(e.target.value)}
            aria-describedby="baseNameHint"
          />
        </div>
        <p className="safe-zone-note" id="baseNameHint" style={{ marginTop: 5 }}>
          {isZip
            ? `Output: ${zipFileName(settings.baseName)}`
            : `Output: ${settings.baseName || "icon"}-192x192.png (width×height is added automatically)`}
        </p>
      </div>

      {isZip && (
        <div className="sub-section">
          <span className="sub-label">ZIP Bundle Contents</span>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label className="zip-option">
              <input
                type="checkbox"
                checked={settings.zip.android}
                onChange={(e) => onZipOption("android", e.target.checked)}
              />
              Android icons (192 & 512 maskable, with padding)
            </label>
            <label className="zip-option">
              <input
                type="checkbox"
                checked={settings.zip.ios}
                onChange={(e) => onZipOption("ios", e.target.checked)}
              />
              iOS icons (180 touch icon + 7 splash ratios)
            </label>
            <label className="zip-option">
              <input
                type="checkbox"
                checked={settings.zip.favicon}
                onChange={(e) => onZipOption("favicon", e.target.checked)}
              />
              Favicon package (.ico 16/32/48 + PNGs)
            </label>
            <label className="zip-option">
              <input
                type="checkbox"
                checked={settings.zip.manifest}
                onChange={(e) => onZipOption("manifest", e.target.checked)}
              />
              manifest.json
            </label>
          </div>
          <p className="safe-zone-note" style={{ marginTop: 8 }}>
            ≈ {zipFileCount(settings)} files will be generated, all rendered in your
            browser.
          </p>
        </div>
      )}

      {zipProgress && (
        <div role="status" aria-live="polite">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.round((zipProgress.done / zipProgress.total) * 100)}%` }}
            />
          </div>
          <div className="progress-text">
            <span>{zipProgress.current}</span>
            <span>
              {zipProgress.done}/{zipProgress.total}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
