"use client";

import { IconLock, IconLockOpen, IconSliders } from "./icons";

interface DimensionsCardProps {
  width: number;
  height: number;
  lockAspect: boolean;
  hasImage: boolean;
  errorField: "width" | "height" | null;
  onWidthChange: (value: number | null) => void;
  onHeightChange: (value: number | null) => void;
  onToggleAspect: (checked: boolean) => void;
  onCommit: (field: "width" | "height") => void;
}

export default function DimensionsCard({
  width,
  height,
  lockAspect,
  hasImage,
  errorField,
  onWidthChange,
  onHeightChange,
  onToggleAspect,
  onCommit,
}: DimensionsCardProps) {
  return (
    <div className="card" id="resizeCard">
      <div className="card-header">
        <IconSliders className="icon" />
        <span className="card-label">Resize Dimensions</span>
      </div>
      <div className="resize-row">
        <div className="input-group">
          <label htmlFor="inputWidth">
            <svg className="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M5 12l4-4" />
              <path d="M5 12l4 4" />
              <path d="M19 12l-4-4" />
              <path d="M19 12l-4 4" />
            </svg>
            Width (px)
          </label>
          <input
            id="inputWidth"
            type="number"
            className={`input-styled${errorField === "width" ? " input-error" : ""}`}
            value={width}
            min={1}
            max={10000}
            step={1}
            inputMode="numeric"
            disabled={!hasImage}
            onChange={(e) => onWidthChange(e.target.value === "" ? null : Number(e.target.value))}
            onBlur={() => onCommit("width")}
          />
        </div>
        <span className="input-separator">×</span>
        <div className="input-group">
          <label htmlFor="inputHeight">
            <svg className="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14" />
              <path d="M12 5l-4 4" />
              <path d="M12 5l4 4" />
              <path d="M12 19l-4-4" />
              <path d="M12 19l4-4" />
            </svg>
            Height (px)
          </label>
          <input
            id="inputHeight"
            type="number"
            className={`input-styled${errorField === "height" ? " input-error" : ""}`}
            value={height}
            min={1}
            max={10000}
            step={1}
            inputMode="numeric"
            disabled={!hasImage}
            onChange={(e) => onHeightChange(e.target.value === "" ? null : Number(e.target.value))}
            onBlur={() => onCommit("height")}
          />
        </div>
      </div>
      <div className="toggle-row" style={{ marginTop: 12 }}>
        <div className="toggle-label-group">
          {lockAspect ? (
            <IconLock className="icon-sm" style={{ color: "var(--blue)" }} />
          ) : (
            <IconLockOpen className="icon-sm" style={{ color: "var(--text-muted)" }} />
          )}
          <span>Keep aspect ratio</span>
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={lockAspect}
            onChange={(e) => onToggleAspect(e.target.checked)}
            aria-label="Lock aspect ratio"
          />
          <span className="toggle-slider" />
        </label>
      </div>
    </div>
  );
}
