/**
 * Mask shape path generators. Pure functions: they only draw a path on the
 * supplied context and never touch state outside it. Shared by the live
 * preview and the export pipeline (identical code path).
 */

import type { AnyCanvasRenderingContext2D, MaskShape } from "./types";

/** Effective corner radius in px for a canvas of the given size. */
export function effectiveRadius(
  w: number,
  h: number,
  radiusPx: number,
  radiusPct: number
): number {
  const maxR = Math.floor(Math.min(w, h) / 2);
  let r = radiusPx;
  if (r === 0 && radiusPct > 0) {
    r = Math.floor(Math.min(w, h) * (radiusPct / 100));
  }
  return Math.min(r, maxR);
}

/** Square-ish superellipse (iOS-style squircle). */
export function drawSquirclePath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  ox = 0,
  oy = 0
): void {
  const n = 4;
  const cx = ox + w / 2;
  const cy = oy + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const steps = 64;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const x = cx + Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n) * rx;
    const y = cy + Math.sign(st) * Math.pow(Math.abs(st), 2 / n) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Teardrop shape (round with one sharp corner), as in the original tool. */
export function drawTeardropPath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  ox = 0,
  oy = 0
): void {
  const r = Math.min(w, h) / 2;
  ctx.beginPath();
  ctx.moveTo(ox + r, oy);
  ctx.bezierCurveTo(ox + w * 0.75, oy, ox + w, oy + h * 0.25, ox + w, oy + r);
  ctx.bezierCurveTo(ox + w, oy + h * 0.85, ox + w * 0.55, oy + h, ox + r, oy + h);
  ctx.bezierCurveTo(ox + w * 0.45, oy + h, ox, oy + h * 0.85, ox, oy + r);
  ctx.bezierCurveTo(ox, oy + h * 0.25, ox + w * 0.25, oy, ox + r, oy);
  ctx.closePath();
}

/** Hexagon outline (corner radius accepted for API parity, used for inset). */
export function drawRoundedHexPath(
  ctx: AnyCanvasRenderingContext2D,
  w: number,
  h: number,
  _radius: number,
  ox = 0,
  oy = 0
): void {
  const cx = ox + w / 2;
  const cy = oy + h / 2;
  const r = Math.min(w, h) / 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRoundedRectPath(
  ctx: AnyCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, Math.floor(Math.min(w, h) / 2)));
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
 * Builds the outline path for a mask shape, optionally inset for a border
 * stroke. Callers fill or stroke the current path afterwards.
 */
export function buildShapePath(
  ctx: AnyCanvasRenderingContext2D,
  shape: MaskShape,
  w: number,
  h: number,
  radiusPx: number,
  radiusPct: number,
  inset = 0
): void {
  const iw = w - inset * 2;
  const ih = h - inset * 2;
  switch (shape) {
    case "circle":
      ctx.beginPath();
      ctx.arc(
        w / 2,
        h / 2,
        Math.max(1, Math.min(w, h) / 2 - inset),
        0,
        Math.PI * 2
      );
      break;
    case "squircle":
      drawSquirclePath(ctx, iw, ih, inset, inset);
      break;
    case "teardrop":
      drawTeardropPath(ctx, iw, ih, inset, inset);
      break;
    case "hex":
      drawRoundedHexPath(
        ctx,
        iw,
        ih,
        effectiveRadius(w, h, radiusPx, radiusPct),
        inset,
        inset
      );
      break;
    case "rounded":
    default:
      drawRoundedRectPath(
        ctx,
        inset,
        inset,
        iw,
        ih,
        effectiveRadius(w, h, radiusPx, radiusPct) - inset
      );
      break;
  }
}
