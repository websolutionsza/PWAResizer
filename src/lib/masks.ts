/**
 * Shape path builders used by the interactive stage overlay AND the export
 * clip. One code path for both, so the overlay always matches the crop.
 */

import type { AnyCanvasRenderingContext2D, CropShape } from "./types";

/** Radius in px for the "rounded" shape at the given frame size. */
export function roundedRadius(w: number, h: number, radiusPct: number): number {
  const maxR = Math.min(w, h) / 2;
  return Math.max(0, Math.min((Math.min(w, h) * radiusPct) / 100, maxR));
}

/** iOS-style superellipse. */
export function squirclePath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  x = 0,
  y = 0
): void {
  const n = 4;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const steps = 72;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const px = cx + Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n) * (w / 2);
    const py = cy + Math.sign(st) * Math.pow(Math.abs(st), 2 / n) * (h / 2);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Leaf/teardrop: full rounded top, narrow pointed bottom. */
export function teardropPath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  x = 0,
  y = 0
): void {
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.bezierCurveTo(x + w, y + h * 0.22, x + w, y + h * 0.72, x + w / 2, y + h);
  ctx.bezierCurveTo(x + w * 0.28, y + h * 0.86, x, y + h * 0.72, x, y + h * 0.42);
  ctx.bezierCurveTo(x, y + h * 0.18, x + w * 0.18, y, x + w / 2, y);
  ctx.closePath();
}

export function hexPath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  x = 0,
  y = 0
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) / 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + r * Math.cos(a);
    const py = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function roundedRectPath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  radius: number,
  x = 0,
  y = 0
): void {
  const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/**
 * Build the clip path for a shape inside a w×h frame. `inset` shrinks the
 * path (used for inside borders). The caller clips, fills or strokes after.
 */
export function buildShapePath(
  ctx: AnyCanvasRenderingContext2D,
  shape: CropShape,
  w: number,
  h: number,
  radiusPct: number,
  inset = 0
): void {
  const iw = Math.max(1, w - inset * 2);
  const ih = Math.max(1, h - inset * 2);
  switch (shape) {
    case "circle":
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.max(1, Math.min(w, h) / 2 - inset), 0, Math.PI * 2);
      break;
    case "squircle":
      squirclePath(ctx, iw, ih, inset, inset);
      break;
    case "teardrop":
      teardropPath(ctx, iw, ih, inset, inset);
      break;
    case "hex":
      hexPath(ctx, iw, ih, inset, inset);
      break;
    case "rounded":
      roundedRectPath(ctx, iw, ih, roundedRadius(w, h, radiusPct) - inset, inset, inset);
      break;
    case "square":
    default:
      roundedRectPath(ctx, iw, ih, 0, inset, inset);
      break;
  }
}
