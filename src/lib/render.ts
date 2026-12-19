/**
 * Pure canvas rendering. The interactive stage, the real-world previews and
 * every export path all call the same functions, so what you see is exactly
 * what you download.
 *
 * The canvas factory prefers OffscreenCanvas so the same code runs inside
 * the Web Worker.
 */

import { buildShapePath } from "./masks";
import type {
  AnyCanvasRenderingContext2D,
  FrameSettings,
  RenderOptions,
  RenderSettings,
  Transform,
} from "./types";

export const MAX_DIMENSION = 10000;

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

export function extensionFor(format: string): string {
  return format === "jpeg" ? "jpg" : format === "webp" ? "webp" : "png";
}

export interface AnyCanvas {
  width: number;
  height: number;
}

interface CreatedCanvas extends AnyCanvas {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: AnyCanvasRenderingContext2D;
}

export function createCanvas(w: number, h: number): CreatedCanvas {
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(Math.max(1, w), Math.max(1, h));
  } else {
    canvas = document.createElement("canvas");
    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create a 2D canvas context.");
  ctx.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
  return { canvas, ctx, width: canvas.width, height: canvas.height };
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
    return canvas.convertToBlob({ type: mime, quality }).then((blob: Blob) => {
      if (blob.size <= 0) throw new Error("Failed to export image.");
      return blob;
    });
  }
  return Promise.reject(new Error("This browser cannot export from canvas."));
}

/** Inner content area of the frame after padding is applied. */
function paddedBox(
  w: number,
  h: number,
  paddingPct: number
): { x: number; y: number; iw: number; ih: number } {
  const pad = (Math.min(w, h) * paddingPct) / 100;
  return {
    x: pad,
    y: pad,
    iw: Math.max(1, w - pad * 2),
    ih: Math.max(1, h - pad * 2),
  };
}

/**
 * Draw a source image into the padded content box using cover-fit plus the
 * user's relative pan and zoom. Pure math, shared by stage and export.
 */
export function computeImageRect(
  imgW: number,
  imgH: number,
  w: number,
  h: number,
  transform: Transform,
  paddingPct: number
): { dx: number; dy: number; dw: number; dh: number } {
  const box = paddedBox(w, h, paddingPct);
  const boxAspect = box.iw / box.ih;
  const imgAspect = imgW / imgH || 1;
  let dw: number;
  let dh: number;
  if (imgAspect > boxAspect) {
    dh = box.ih;
    dw = dh * imgAspect;
  } else {
    dw = box.iw;
    dh = dw / imgAspect;
  }
  dw *= transform.scale;
  dh *= transform.scale;
  const dx = box.x + (box.iw - dw) / 2 + transform.offsetX * w;
  const dy = box.y + (box.ih - dh) / 2 + transform.offsetY * h;
  return { dx, dy, dw, dh };
}

function paintBackground(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  frame: FrameSettings
): void {
  const bg = frame.background;
  if (!bg.enabled || bg.type === "transparent") return;
  if (bg.type === "gradient") {
    const angle = (bg.angle * Math.PI) / 180;
    const len = Math.max(w, h);
    const grad = ctx.createLinearGradient(
      w / 2 - Math.cos(angle) * len,
      h / 2 - Math.sin(angle) * len,
      w / 2 + Math.cos(angle) * len,
      h / 2 + Math.sin(angle) * len
    );
    grad.addColorStop(0, bg.color1);
    grad.addColorStop(1, bg.color2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bg.color1;
  }
  ctx.fillRect(0, 0, w, h);
}

function drawSource(
  ctx: AnyCanvasRenderingContext2D,
  source: ImageBitmap | HTMLImageElement,
  rect: { dx: number; dy: number; dw: number; dh: number }
): void {
  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  // Progressive halving chain for clean big-to-small downscales.
  if (srcW > rect.dw * 2 && srcH > rect.dh * 2) {
    let curW = srcW;
    let curH = srcH;
    let current: CanvasImageSource = source as CanvasImageSource;
    while (curW > rect.dw * 2 && curH > rect.dh * 2) {
      const nextW = Math.max(1, Math.floor(curW / 2));
      const nextH = Math.max(1, Math.floor(curH / 2));
      const step = createCanvas(nextW, nextH);
      step.ctx.drawImage(current, 0, 0, curW, curH, 0, 0, nextW, nextH);
      current = step.canvas as unknown as CanvasImageSource;
      curW = nextW;
      curH = nextH;
    }
    ctx.drawImage(current, rect.dx, rect.dy, rect.dw, rect.dh);
    return;
  }
  ctx.drawImage(source as CanvasImageSource, rect.dx, rect.dy, rect.dw, rect.dh);
}

/**
 * Render a frame at exactly w×h. Preview-only extras (safe-zone circle,
 * darkened overlay outside the shape) are opt-in via `options`; exports
 * never use them.
 */
export function renderToContext(
  ctx: AnyCanvasRenderingContext2D,
  source: ImageBitmap | HTMLImageElement,
  w: number,
  h: number,
  settings: RenderSettings,
  options: RenderOptions = {}
): void {
  let frame: FrameSettings = settings.frame;
  let paddingPct = frame.paddingPct;
  if (options.maskablePadding) {
    paddingPct = Math.max(paddingPct, 10);
    if (!frame.background.enabled || frame.background.type === "transparent") {
      frame = {
        ...frame,
        background: { ...frame.background, enabled: true, type: "solid" },
      };
    }
  }
  ctx.clearRect(0, 0, w, h);
  paintBackground(ctx, w, h, frame);

  ctx.save();
  buildShapePath(ctx, frame.shape, w, h, frame.radiusPct, 0);
  ctx.clip();

  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  const rect = computeImageRect(srcW, srcH, w, h, settings.transform, paddingPct);
  drawSource(ctx, source, rect);
  ctx.restore();

  // Inside border stroke, drawn over the clipped content edge.
  if (frame.border.width > 0) {
    const px = (frame.border.width / 100) * Math.min(w, h);
    ctx.save();
    ctx.strokeStyle = frame.border.color;
    ctx.lineWidth = px;
    buildShapePath(ctx, frame.shape, w, h, frame.radiusPct, px / 2);
    ctx.stroke();
    ctx.restore();
  }

  if (options.overlay) {
    ctx.save();
    buildShapePath(ctx, frame.shape, w, h, frame.radiusPct, 0);
    // evenodd: fill everything outside the shape.
    ctx.rect(0, 0, w, h);
    ctx.fillStyle = "rgba(10, 12, 16, 0.55)";
    ctx.fill("evenodd");
    ctx.restore();
  }

  if (options.maskableZone) {
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.9)";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.004);
    const r = Math.min(w, h) * 0.4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
