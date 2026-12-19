/**
 * New frontend-only features: dominant color extraction, transparent-space
 * trimming, and clipboard paste support. All pure client-side canvas work.
 */

import { createCanvas } from "./render";
import type { LoadedImage } from "./types";

// ---------------------------------------------------------------------------
// Dominant color extraction (coarse k-means on a downscaled sample)
// ---------------------------------------------------------------------------

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number): string => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function samplePixels(source: ImageBitmap | HTMLImageElement, target = 64): ImageData | null {
  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!srcW || !srcH) return null;
  const scale = Math.min(target / srcW, target / srcH, 1);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const { ctx } = createCanvas(w, h);
  ctx.drawImage(source as CanvasImageSource, 0, 0, srcW, srcH, 0, 0, w, h);
  try {
    return ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }
}

/**
 * Dominant color via 5-iteration k-means (k=3) on sampled pixels, weighted
 * toward saturated colors so flat white/black backgrounds lose to a logo's
 * brand color. Returns a hex string, or null when nothing usable is found.
 */
export function extractDominantColor(source: ImageBitmap | HTMLImageElement): string | null {
  const data = samplePixels(source);
  if (!data) return null;
  const px = data.data;
  const pts: { r: number; g: number; b: number; w: number }[] = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue; // skip transparent
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    // Weight: favor saturated, mid-brightness pixels (typical brand marks).
    const weight = 0.15 + sat * 0.85 * (1 - Math.abs(lum - 0.5) * 1.2);
    pts.push({ r, g, b, w: Math.max(0.05, weight) });
  }
  if (pts.length === 0) return null;

  const centroids = [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]].map((p) => ({
    r: p.r,
    g: p.g,
    b: p.b,
  }));
  for (let iter = 0; iter < 5; iter++) {
    const sums = centroids.map(() => ({ r: 0, g: 0, b: 0, w: 0 }));
    for (const p of pts) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const dr = p.r - centroids[c].r;
        const dg = p.g - centroids[c].g;
        const db = p.b - centroids[c].b;
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      sums[best].r += p.r * p.w;
      sums[best].g += p.g * p.w;
      sums[best].b += p.b * p.w;
      sums[best].w += p.w;
    }
    for (let c = 0; c < centroids.length; c++) {
      if (sums[c].w > 0) {
        centroids[c].r = sums[c].r / sums[c].w;
        centroids[c].g = sums[c].g / sums[c].w;
        centroids[c].b = sums[c].b / sums[c].w;
      }
    }
  }
  // Winner: the centroid with the highest total pixel WEIGHT (not raw count),
  // so a small saturated brand mark beats a large flat white background.
  let winner = centroids[0];
  let winnerScore = -1;
  for (let c = 0; c < centroids.length; c++) {
    let score = 0;
    for (const p of pts) {
      const dr = p.r - centroids[c].r;
      const dg = p.g - centroids[c].g;
      const db = p.b - centroids[c].b;
      if (dr * dr + dg * dg + db * db < 4096) score += p.w;
    }
    if (score > winnerScore) {
      winnerScore = score;
      winner = centroids[c];
    }
  }
  return rgbToHex(winner.r, winner.g, winner.b);
}

// ---------------------------------------------------------------------------
// Trim empty (transparent) space
// ---------------------------------------------------------------------------

export interface TrimBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Alpha threshold: pixels below it count as empty space. */
const TRIM_ALPHA = 8;

/**
 * Scan the source alpha channel and return the bounding box of non-empty
 * pixels, or null when the image has no transparency to trim (or is blank).
 */
export function findTrimBounds(source: ImageBitmap | HTMLImageElement, tolerance = 8): TrimBounds | null {
  const srcW = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcH = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!srcW || !srcH) return null;
  // Scan at a bounded resolution: big images only need coarse bounds, and
  // the error stays within the tolerance.
  const maxDim = 512;
  const scale = Math.min(maxDim / srcW, maxDim / srcH, 1);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const { ctx } = createCanvas(w, h);
  ctx.drawImage(source as CanvasImageSource, 0, 0, srcW, srcH, 0, 0, w, h);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    return null;
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > TRIM_ALPHA) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null; // fully transparent
  if (minX === 0 && minY === 0 && maxX === w - 1 && maxY === h - 1) {
    return null; // no transparent border to trim
  }
  const pad = tolerance;
  return {
    x: Math.max(0, Math.round(minX / scale) - pad),
    y: Math.max(0, Math.round(minY / scale) - pad),
    w: Math.min(srcW, Math.round((maxX - minX + 1) / scale) + pad * 2),
    h: Math.min(srcH, Math.round((maxY - minY + 1) / scale) + pad * 2),
  };
}

/** Crop the source to bounds and return a new LoadedImage. */
export async function applyTrim(
  image: LoadedImage,
  bounds: TrimBounds
): Promise<LoadedImage> {
  const { canvas, ctx } = createCanvas(bounds.w, bounds.h);
  ctx.drawImage(image.source as CanvasImageSource, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, bounds.w, bounds.h);
  const blob = await new Promise<Blob>((resolve, reject) => {
    if ("convertToBlob" in canvas) {
      canvas.convertToBlob({ type: "image/png" }).then(resolve, reject);
    } else {
      (canvas as HTMLCanvasElement).toBlob((b) => (b ? resolve(b) : reject(new Error("Trim failed."))), "image/png");
    }
  });
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    source = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Trim failed."));
      img.src = url;
    });
  }
  const base = image.name.replace(/\.[^.]+$/, "") || "image";
  return {
    id: `trim-${Date.now()}`,
    name: `${base}-trimmed.png`,
    bytes: blob.size,
    width: bounds.w,
    height: bounds.h,
    aspect: bounds.w / bounds.h,
    isSvg: false,
    source,
    thumbUrl: URL.createObjectURL(blob),
  };
}

// ---------------------------------------------------------------------------
// Clipboard paste
// ---------------------------------------------------------------------------

/** Extract image files from a paste event, if any. */
export function filesFromPaste(e: ClipboardEvent): File[] {
  const items = e.clipboardData?.items;
  if (!items) return [];
  const files: File[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const f = item.getAsFile();
      if (f) files.push(f);
    }
  }
  return files;
}
