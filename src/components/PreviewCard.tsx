"use client";

import { useEffect, useRef } from "react";
import { formatFileSize, truncateFileName } from "../lib/imageLoad";
import { renderToContext } from "../lib/render";
import type { LoadedImage, Settings } from "../lib/types";
import { IconCrop, IconImage, IconRotate, IconFile, IconSliders } from "./icons";

interface PreviewCardProps {
  image: LoadedImage | null;
  settings: Settings;
  width: number;
  height: number;
  onOpenCrop: () => void;
  onToggleMaskable: (checked: boolean) => void;
}

export default function PreviewCard({
  image,
  settings,
  width,
  height,
  onOpenCrop,
  onToggleMaskable,
}: PreviewCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Live preview: re-render on every relevant setting or image change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderToContext(
      ctx,
      image.source,
      width,
      height,
      { mask: settings.mask, border: settings.border, background: settings.background },
      { maskableZone: settings.maskableZone }
    );
  }, [image, settings, width, height]);

  const upscaled = image !== null && (width > image.width || height > image.height);

  return (
    <div className="card" id="previewCard">
      <div className="card-header">
        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenCrop}
          aria-label="Crop image"
          title="Crop image"
          disabled={!image}
          style={{ marginRight: 4, opacity: image ? 1 : 0.4 }}
        >
          <IconCrop />
        </button>
        <IconImage className="icon" />
        <span className="card-label">Preview</span>
      </div>

      <div className="preview-container" id="previewContainer">
        {!image ? (
          <div className="preview-placeholder">
            <IconImage className="icon" />
            <span>Your icons will appear here once you upload an image.</span>
            <div className="example-grid" aria-hidden="true">
              <div className="example-tile rounded">
                <IconImage className="icon-sm" />
              </div>
              <div className="example-tile circle">
                <IconImage className="icon-sm" />
              </div>
              <div className="example-tile">
                <IconImage className="icon-sm" />
              </div>
            </div>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="preview-image"
            role="img"
            aria-label={`Preview: ${width}×${height} pixels ${image.isSvg ? "from SVG source" : ""}`}
          />
        )}
        {image && (
          <div className="preview-badge">
            <span className="dot" />
            <span>{image.isSvg ? "SVG" : (image.name.split(".").pop() ?? "").toUpperCase()}</span>
          </div>
        )}
      </div>

      {image && (
        <>
          <div className="image-info-row">
            <span>
              <IconRotate className="icon-sm" /> {image.width} × {image.height} px source
            </span>
            <span>
              <IconFile className="icon-sm" /> {formatFileSize(image.bytes)}
            </span>
            <span className="file-name-chip" title={image.name}>
              {truncateFileName(image.name, 28)}
            </span>
          </div>
          {upscaled && (
            <p className="warning-note" role="status">
              <IconSliders className="icon-sm" />
              Output is larger than the source ({image.width} × {image.height} px) —
              upscaling may look soft or blurry.
            </p>
          )}
          <div className="toggle-row" style={{ marginTop: 10 }}>
            <div className="toggle-label-group">
              <IconSliders className="icon-sm" />
              <span>Show maskable safe-zone</span>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.maskableZone}
                onChange={(e) => onToggleMaskable(e.target.checked)}
                aria-label="Show maskable safe-zone overlay on the preview"
              />
              <span className="toggle-slider" />
            </label>
          </div>
        </>
      )}
    </div>
  );
}
