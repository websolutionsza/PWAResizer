"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconClose } from "./icons";
import type { LoadedImage } from "../lib/types";

interface CropModalProps {
  open: boolean;
  image: LoadedImage | null;
  onClose: () => void;
  onApply: (cropped: LoadedImage) => void;
}

type HandleId = "move" | "tl" | "tr" | "bl" | "br";

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DragState {
  pointerX: number;
  pointerY: number;
  start: CropRect;
  handle: HandleId;
}

const MIN_SIZE = 24;

export default function CropModal({ open, image, onClose, onApply }: CropModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgRect, setImgRect] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const dragRef = useRef<DragState | null>(null);

  // Compute the rendered image rect inside the container.
  const layout = useCallback((): { imgRect: CropRect; scale: number } | null => {
    const container = containerRef.current;
    if (!container || !image) return null;
    const contW = container.clientWidth;
    const contH = container.clientHeight;
    const scale = Math.min(contW / image.width, contH / image.height);
    const renderedW = image.width * scale;
    const renderedH = image.height * scale;
    return {
      scale,
      imgRect: {
        x: (contW - renderedW) / 2,
        y: (contH - renderedH) / 2,
        w: renderedW,
        h: renderedH,
      },
    };
  }, [image]);

  // Initialize layout when opened.
  useEffect(() => {
    if (!open || !image) return;
    let raf = 0;
    raf = requestAnimationFrame(() => {
      const l = layout();
      if (!l) return;
      setImgRect(l.imgRect);
      const w = l.imgRect.w * 0.8;
      const h = l.imgRect.h * 0.8;
      setCrop({
        x: l.imgRect.x + (l.imgRect.w - w) / 2,
        y: l.imgRect.y + (l.imgRect.h - h) / 2,
        w,
        h,
      });
    });
    const onResize = (): void => {
      const l = layout();
      if (!l) return;
      setImgRect(l.imgRect);
      setCrop((c) => ({
        x: Math.max(l.imgRect.x, Math.min(c.x, l.imgRect.x + l.imgRect.w - c.w)),
        y: Math.max(l.imgRect.y, Math.min(c.y, l.imgRect.y + l.imgRect.h - c.h)),
        w: Math.min(c.w, l.imgRect.w),
        h: Math.min(c.h, l.imgRect.h),
      }));
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [open, image, layout]);

  const onPointerDown = (e: React.PointerEvent, handle: HandleId): void => {
    // Corner handles bubble up to the box's "move" handler — stop it so the
    // resize drag state isn't overwritten by a move drag.
    e.stopPropagation();
    e.preventDefault();
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // Pointer may already be gone; dragging still works via container events.
    }
    dragRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      start: crop,
      handle,
    };
  };

  const onPointerMove = (e: React.PointerEvent): void => {
    const drag = dragRef.current;
    if (!drag) return;
    e.preventDefault();
    const dx = e.clientX - drag.pointerX;
    const dy = e.clientY - drag.pointerY;
    const r = imgRect;
    const minSize = MIN_SIZE;
    let { x, y, w, h } = drag.start;

    if (drag.handle === "move") {
      x = Math.max(r.x, Math.min(x + dx, r.x + r.w - w));
      y = Math.max(r.y, Math.min(y + dy, r.y + r.h - h));
    } else {
      if (drag.handle.includes("r")) {
        w = Math.max(minSize, Math.min(w + dx, r.x + r.w - x));
      }
      if (drag.handle.includes("b")) {
        h = Math.max(minSize, Math.min(h + dy, r.y + r.h - y));
      }
      if (drag.handle.includes("l")) {
        const nx = Math.max(r.x, Math.min(x + dx, x + w - minSize));
        w = w + (x - nx);
        x = nx;
      }
      if (drag.handle.includes("t")) {
        const ny = Math.max(r.y, Math.min(y + dy, y + h - minSize));
        h = h + (y - ny);
        y = ny;
      }
    }
    setCrop({ x, y, w, h });
  };

  const onPointerUp = (): void => {
    dragRef.current = null;
  };

  const applyCrop = (): void => {
    if (!image) return;
    const l = layout();
    if (!l) return;
    const scale = l.scale;
    const natX = (crop.x - l.imgRect.x) / scale;
    const natY = (crop.y - l.imgRect.y) / scale;
    const natW = crop.w / scale;
    const natH = crop.h / scale;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(natW));
    canvas.height = Math.max(1, Math.round(natH));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image.source as CanvasImageSource,
      natX,
      natY,
      natW,
      natH,
      0,
      0,
      canvas.width,
      canvas.height
    );
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      let source: ImageBitmap | HTMLImageElement;
      try {
        source = await createImageBitmap(blob);
      } catch {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("Crop failed."));
          img.src = url;
        });
        source = img;
      }
      const base = image.name.replace(/\.[^.]+$/, "") || "image";
      const cropped: LoadedImage = {
        id: `crop-${Date.now()}`,
        name: `${base}-cropped.png`,
        bytes: blob.size,
        width: canvas.width,
        height: canvas.height,
        aspect: canvas.width / canvas.height,
        isSvg: false,
        source,
        thumbUrl: URL.createObjectURL(blob),
      };
      onApply(cropped);
    }, "image/png");
  };

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cropTitle"
      >
        <div className="card-header">
          <span className="card-label" id="cropTitle">
            Crop Image
          </span>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close crop"
            style={{ marginLeft: "auto" }}
          >
            <IconClose />
          </button>
        </div>
        <div
          ref={containerRef}
          className="crop-container"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          <img
            ref={imgRef}
            className="crop-image"
            src={image?.thumbUrl}
            alt="Source image to crop"
            draggable={false}
          />
          <div
            ref={boxRef}
            className="crop-box"
            style={{ left: crop.x, top: crop.y, width: crop.w, height: crop.h }}
            onPointerDown={(e) => onPointerDown(e, "move")}
            data-handle="move"
          >
            <span
              className="crop-handle tl"
              onPointerDown={(e) => onPointerDown(e, "tl")}
              role="separator"
              aria-label="Resize from top left"
            />
            <span
              className="crop-handle tr"
              onPointerDown={(e) => onPointerDown(e, "tr")}
              role="separator"
              aria-label="Resize from top right"
            />
            <span
              className="crop-handle bl"
              onPointerDown={(e) => onPointerDown(e, "bl")}
              role="separator"
              aria-label="Resize from bottom left"
            />
            <span
              className="crop-handle br"
              onPointerDown={(e) => onPointerDown(e, "br")}
              role="separator"
              aria-label="Resize from bottom right"
            />
          </div>
        </div>
        <p className="safe-zone-note" style={{ marginTop: 10 }}>
          Drag the box to move it; drag a corner handle to resize. Crop size:{" "}
          {Math.max(1, Math.round(crop.w / (layout()?.scale ?? 1)))} ×{" "}
          {Math.max(1, Math.round(crop.h / (layout()?.scale ?? 1)))} px
        </p>
        <div className="crop-actions">
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={applyCrop}
          >
            Apply Crop
          </button>
        </div>
      </div>
    </div>
  );
}
