/**
 * Pure canvas rendering. Used by BOTH the live preview and every export
 * path (single file and ZIP), so what you see is exactly what you get.
 *
 * These functions never touch `document` directly except through the
 * canvas factory, which prefers OffscreenCanvas (works in Web Workers).
 */

import { buildShapePath, effectiveRadius } from "./masks";
import type {
  AnyCanvasRenderingContext2D,
  BackgroundSettings,
  BorderSettings,
  MaskSettings,
  RenderSettings,
} from "./types";

export const MAX_DIMENSION = 10000;

/** True when the export format is lossless and the quality slider is moot. */
export function formatIsLossless(format: string): boolean {
  return format === "png";
}

export function mimeForFormat(format: string): string {
  switch (format) {
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "png":
    default:
      return "image/png";
  }
}

export function extensionForFormat(format: string): string {
  switch (format) {
    case "jpeg":
      return "jpg";
    case "webp":
      return "webp";
    case "png":
    default:
      return "png";
  }
}

interface AnyCanvas {
  width: number;
  height: number;
}

/** Create a canvas that works on the main thread and in workers. */
export function createCanvas(w: number, h: number): AnyCanvas & { ctx: AnyCanvasRenderingContext2D; canvas: HTMLCanvasElement | OffscreenCanvas } {
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(w, h);
  } else {
    canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create a 2D canvas context.");
  ctx.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
  return { canvas, ctx, width: w, height: h } as AnyCanvas & { ctx: AnyCanvasRenderingContext2D; canvas: HTMLCanvasElement | OffscreenCanvas };
}

export function canvasToBlob(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  mime: string,
  quality?: number
): Promise<Blob> {
  if ("toBlob" in canvas && typeof canvas.toBlob === "function") {
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0) resolve(blob);
          else reject(new Error("Failed to export image."));
        },
        mime,
        quality
      );
    });
  }
  if ("convertToBlob" in canvas) {
    return canvas
      .convertToBlob({ type: mime, quality })
      .then((blob: Blob) => {
        if (blob.size <= 0) throw new Error("Failed to export image.");
        return blob;
      });
  }
  return Promise.reject(new Error("This browser cannot export from canvas."));
}

/** Fill the canvas with the configured background (if any). */
function paintBackground(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  bg: BackgroundSettings
): void {
  if (!bg.enabled || bg.type === "transparent") return;
  if (bg.type === "gradient") {
    const angle = (bg.angle * Math.PI) / 180;
    const len = Math.max(w, h);
    const x1 = w / 2 - Math.cos(angle) * len;
    const y1 = h / 2 - Math.sin(angle) * len;
    const x2 = w / 2 + Math.cos(angle) * len;
    const y2 = h / 2 + Math.sin(angle) * len;
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, bg.color1);
    grad.addColorStop(1, bg.color2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bg.color1;
  }
  ctx.fillRect(0, 0, w, h);
}

/**
 * High-quality progressive downscale: halve repeatedly before the final
 * draw. Produces noticeably cleaner results than a single big draw.
 */
function drawSource(
  ctx: AnyCanvasRenderingContext2D,
  source: ImageBitmap | HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (srcW > dw * 2 && srcH > dh * 2) {
    // Progressive halving chain on intermediate canvases.
    let curW = srcW;
    let curH = srcH;
    let current: CanvasImageSource = source;
    while (curW > dw * 2 && curH > dh * 2) {
      const nextW = Math.max(1, Math.floor(curW / 2));
      const nextH = Math.max(1, Math.floor(curH / 2));
      const step = createCanvas(nextW, nextH);
      step.ctx.drawImage(current, 0, 0, curW, curH, 0, 0, nextW, nextH);
      current = step.canvas as unknown as CanvasImageSource;
      curW = nextW;
      curH = nextH;
    }
    ctx.drawImage(current, dx, dy, dw, dh);
    return;
  }
  ctx.drawImage(source, dx, dy, dw, dh);
}

function paintBorder(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  mask: MaskSettings,
  border: BorderSettings
): void {
  if (border.width <= 0) return;
  ctx.save();
  ctx.strokeStyle = border.color;
  ctx.lineWidth = border.width;
  ctx.lineJoin = "round";
  const inset = border.outer ? 0 : border.width / 2;
  buildShapePath(
    ctx,
    mask.shape,
    w,
    h,
    mask.radiusPx,
    mask.radiusPct,
    inset
  );
  ctx.stroke();
  ctx.restore();
}

export interface RenderOptions {
  /** Overlay the maskable safe-zone circle (preview only). */
  maskableZone?: boolean;
}

/**
 * Render the source image to a context at exactly w×h using the settings.
 * This is the single rendering code path for preview and export.
 */
export function renderToContext(
  ctx: AnyCanvasRenderingContext2D,
  source: ImageBitmap | HTMLImageElement,
  w: number,
  h: number,
  settings: RenderSettings,
  options: RenderOptions = {}
): void {
  const { mask, border, background } = settings;
  ctx.clearRect(0, 0, w, h);
  paintBackground(ctx, w, h, background);

  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  const srcAspect = srcW / srcH || 1;

  let drawW = w;
  let drawH = h;
  let drawX = 0;
  let drawY = 0;
  if (background.enabled && background.padPct > 0 && background.type !== "transparent") {
    const padW = w * (background.padPct / 100);
    const padH = h * (background.padPct / 100);
    const innerW = w - padW * 2;
    const innerH = h - padH * 2;
    if (srcAspect > innerW / innerH) {
      drawW = innerW;
      drawH = innerW / srcAspect;
    } else {
      drawH = innerH;
      drawW = innerH * srcAspect;
    }
    drawX = (w - drawW) / 2;
    drawY = (h - drawH) / 2;
  }

  drawSource(ctx, source, drawX, drawY, drawW, drawH);

  // Shape mask (destination-in keeps transparency; only when enabled).
  if (mask.enabled) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    buildShapePath(ctx, mask.shape, w, h, mask.radiusPx, mask.radiusPct, 0);
    ctx.fill();
    ctx.restore();
    paintBorder(ctx, w, h, mask, border);
  }

  if (options.maskableZone) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.005);
    const safeR = Math.min(w, h) * 0.4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, safeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export { effectiveRadius };
