"use client";

/**
 * The interactive crop stage. Shows the frame with a semi-transparent mask
 * overlay exactly matching the export clip, and lets the user pan (pointer
 * events, mouse and touch) and zoom (wheel plus slider). Pan/zoom are stored
 * as relative fractions so they transfer 1:1 to any export size.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { renderToContext } from "../lib/render";
import { MAX_SCALE, MIN_SCALE, type CropShape, type LoadedImage, type Settings } from "../lib/types";
import { IconCrop, IconImage, IconReset, IconZoomIn, IconZoomOut } from "./icons";

interface CropStageProps {
  image: LoadedImage | null;
  settings: Settings;
  onTransform: (patch: Partial<Settings["transform"]>) => void;
  onShapeChange: (shape: CropShape) => void;
  onTrim: () => void;
  onUploadClick: () => void;
  zipBusy: boolean;
}

const STAGE_MAX = 520;
const SHAPES: { id: CropShape; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded square" },
  { id: "circle", label: "Circle" },
  { id: "squircle", label: "Squircle" },
  { id: "teardrop", label: "Teardrop" },
  { id: "hex", label: "Hexagon" },
];

export default function CropStage({
  image,
  settings,
  onTransform,
  onShapeChange,
  onTrim,
  onUploadClick,
  zipBusy,
}: CropStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const aspect = settings.width / settings.height || 1;

  // Stage canvas display size: fit the stage area, capped.
  const [stageSize, setStageSize] = useState({ w: 360, h: 360 });
  useEffect(() => {
    const compute = (): void => {
      const area = areaRef.current;
      if (!area) return;
      const availW = area.clientWidth - 56;
      const availH = Math.min(STAGE_MAX, Math.max(240, window.innerHeight - 260));
      let w = availW;
      let h = w / aspect;
      if (h > availH) {
        h = availH;
        w = h * aspect;
      }
      setStageSize({ w: Math.max(80, Math.round(w)), h: Math.max(80, Math.round(h)) });
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [aspect]);

  // Draw the frame + overlay whenever anything relevant changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageSize.w * dpr);
    canvas.height = Math.round(stageSize.h * dpr);
    canvas.style.width = `${stageSize.w}px`;
    canvas.style.height = `${stageSize.h}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderToContext(ctx, image.source, stageSize.w, stageSize.h, {
      transform: settings.transform,
      frame: settings.frame,
    }, {
      overlay: true,
      maskableZone: settings.maskableZone,
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, [image, stageSize, settings.transform, settings.frame, settings.maskableZone]);

  // ---------------- Pan (pointer events) ----------------
  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>): void => {
      if (!image) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        x: e.clientX,
        y: e.clientY,
        ox: settings.transform.offsetX,
        oy: settings.transform.offsetY,
      };
      setDragging(true);
    },
    [image, settings.transform.offsetX, settings.transform.offsetY]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>): void => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.x) / stageSize.w;
      const dy = (e.clientY - drag.y) / stageSize.h;
      onTransform({
        offsetX: clamp(drag.ox + dx, -0.5, 0.5),
        offsetY: clamp(drag.oy + dy, -0.5, 0.5),
      });
    },
    [onTransform, stageSize]
  );

  const endDrag = useCallback((): void => {
    dragRef.current = null;
    setDragging(false);
  }, []);

  // ---------------- Zoom (wheel + buttons + slider) ----------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0015);
      onTransform({ scale: clamp(settings.transform.scale * factor, MIN_SCALE, MAX_SCALE) });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [image, onTransform, settings.transform.scale]);

  const zoomBy = useCallback(
    (factor: number): void => {
      onTransform({ scale: clamp(settings.transform.scale * factor, MIN_SCALE, MAX_SCALE) });
    },
    [onTransform, settings.transform.scale]
  );

  const zoomPct = Math.round(settings.transform.scale * 100);

  return (
    <div className="panel stage-panel">
      <div className="panel-header">
        <IconCrop size={14} />
        Crop stage
        <span style={{ marginLeft: "auto", fontWeight: 400, fontSize: 12, color: "var(--text-3)" }}>
          {image ? `${settings.width} x ${settings.height} px` : "No image"}
        </span>
      </div>

      <div
        ref={areaRef}
        className={`stage-area${dragOver ? " drag-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
        }}
      >
        {!image ? (
          <div className="stage-empty">
            <IconImage size={40} />
            <div className="stage-drop-hint">Drop an image here, paste with <span className="stage-kbd">Ctrl V</span>, or upload</div>
            <div className="stage-drop-sub">PNG, JPEG, WebP, SVG. Processing stays on your device.</div>
            <button type="button" className="btn btn-primary" onClick={onUploadClick} style={{ marginTop: 4 }}>
              Upload image
            </button>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className={`stage-canvas${dragging ? " dragging" : ""}`}
            role="img"
            aria-label={`Crop stage: ${settings.width} by ${settings.height} pixels, ${SHAPES.find((s) => s.id === settings.frame.shape)?.label ?? "square"} shape, ${zoomPct}% zoom`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          />
        )}
        {image && (
          <div className="stage-badge">
            <span className="dot" />
            {image.isSvg ? "SVG" : (image.name.split(".").pop() ?? "").toUpperCase()} · {image.width} x {image.height}
          </div>
        )}
      </div>

      <div className="stage-controls">
        <div className="shape-group" role="radiogroup" aria-label="Crop shape">
          {SHAPES.map((s) => (
            <label
              key={s.id}
              className="shape-btn"
              title={s.label}
            >
              <input
                type="radio"
                name="crop-shape"
                value={s.id}
                checked={settings.frame.shape === s.id}
                onChange={() => onShapeChange(s.id)}
                aria-label={s.label}
              />
              <span className={`shape-glyph ${s.id}`} aria-hidden="true" />
            </label>
          ))}
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom out"
          onClick={() => zoomBy(1 / 1.25)}
          disabled={!image}
        >
          <IconZoomOut />
        </button>
        <input
          type="range"
          className="zoom-slider"
          min={MIN_SCALE * 100}
          max={MAX_SCALE * 100}
          step={1}
          value={zoomPct}
          aria-label="Zoom level"
          disabled={!image}
          onChange={(e) => onTransform({ scale: Number(e.target.value) / 100 })}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom in"
          onClick={() => zoomBy(1.25)}
          disabled={!image}
        >
          <IconZoomIn />
        </button>
        <span className="meta">{zoomPct}%</span>

        <span style={{ width: 1, height: 22, background: "var(--border)" }} aria-hidden="true" />

        <button type="button" className="btn btn-ghost btn-sm" onClick={onTrim} disabled={!image || zipBusy}>
          <IconCrop size={14} />
          Trim empty space
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onTransform({ offsetX: 0, offsetY: 0, scale: 1 })}
          disabled={!image}
        >
          <IconReset size={14} />
          Reset view
        </button>
      </div>
    </div>
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
