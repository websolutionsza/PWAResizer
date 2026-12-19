/**
 * Export pipeline: single-file download, live size estimation, the PWA ZIP
 * package (fflate, bundled, no CDN) with a real multi-frame favicon.ico and
 * the generated site.webmanifest. Everything runs in the browser.
 */

import { zip } from "fflate";
import {
  APPLE_ICONS,
  FAVICON_FRAMES,
  MASKABLE_ICONS,
  MS_TILES,
  PWA_ICONS,
  SPLASH_SCREENS,
  type OutputSpec,
} from "./presets";
import { buildWebManifest } from "./manifest";
import { renderJob, yieldToUi, type RenderJob } from "./renderClient";
import { canvasToBlob, createCanvas, extensionFor, renderToContext, mimeForFormat } from "./render";
import type { LoadedImage, Settings } from "./types";

export interface ZipProgress {
  done: number;
  total: number;
  current: string;
}

export function sanitizeBaseName(name: string): string {
  const cleaned = name.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return cleaned || "icon";
}

export function singleFileName(baseName: string, w: number, h: number, format: string): string {
  return `${sanitizeBaseName(baseName)}-${w}x${h}.${extensionFor(format)}`;
}

export function zipFileName(baseName: string): string {
  return `${sanitizeBaseName(baseName)}-pwa-assets.zip`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 500);
}

function renderSettingsOf(settings: Settings): { transform: Settings["transform"]; frame: Settings["frame"] } {
  return { transform: settings.transform, frame: settings.frame };
}

// ---------------------------------------------------------------------------
// Size estimate + single-file export
// ---------------------------------------------------------------------------

/** Estimated output size in bytes for the current settings. */
export async function estimateSize(
  image: LoadedImage,
  w: number,
  h: number,
  settings: Settings
): Promise<number> {
  const { canvas, ctx } = createCanvas(w, h);
  renderToContext(ctx, image.source, w, h, renderSettingsOf(settings));
  const blob = await canvasToBlob(
    canvas,
    mimeForFormat(settings.format),
    settings.format === "png" ? undefined : settings.quality / 100
  );
  return blob.size;
}

export function renderSingle(
  image: LoadedImage,
  w: number,
  h: number,
  settings: Settings
): Promise<Blob> {
  return renderJob(image.source, {
    w,
    h,
    format: settings.format,
    quality: settings.quality,
    settings: renderSettingsOf(settings),
  });
}

// ---------------------------------------------------------------------------
// favicon.ico (16 + 32 + 48 PNG frames in a real ICO container)
// ---------------------------------------------------------------------------

function buildIco(entries: { size: number; bytes: Uint8Array }[]): Blob {
  const count = entries.length;
  const dirSize = 6 + count * 16;
  const totalImageLen = entries.reduce((s, e) => s + e.bytes.byteLength, 0);
  const out = new Uint8Array(dirSize + totalImageLen);
  out[2] = 1; // type: icon
  out[4] = count & 0xff;
  out[5] = (count >> 8) & 0xff;
  let offset = dirSize;
  entries.forEach((entry, i) => {
    const e = new Uint8Array(16);
    e[0] = entry.size >= 256 ? 0 : entry.size;
    e[1] = entry.size >= 256 ? 0 : entry.size;
    e[4] = 1; // planes
    e[6] = 32; // bpp
    const sz = entry.bytes.byteLength;
    e[8] = sz & 0xff;
    e[9] = (sz >> 8) & 0xff;
    e[10] = (sz >> 16) & 0xff;
    e[11] = (sz >> 24) & 0xff;
    e[12] = offset & 0xff;
    e[13] = (offset >> 8) & 0xff;
    e[14] = (offset >> 16) & 0xff;
    e[15] = (offset >> 24) & 0xff;
    out.set(e, 6 + i * 16);
    out.set(entry.bytes, offset);
    offset += entry.bytes.byteLength;
  });
  return new Blob([new Uint8Array(out)], { type: "image/x-icon" });
}

// ---------------------------------------------------------------------------
// ZIP package
// ---------------------------------------------------------------------------

function buildJobList(settings: Settings): OutputSpec[] {
  const jobs: OutputSpec[] = [];
  if (settings.zip.pwaIcons) jobs.push(...PWA_ICONS);
  if (settings.zip.maskable) jobs.push(...MASKABLE_ICONS);
  if (settings.zip.apple) jobs.push(...APPLE_ICONS);
  if (settings.zip.splash) jobs.push(...SPLASH_SCREENS);
  if (settings.zip.tiles) jobs.push(...MS_TILES);
  return jobs;
}

/** Rendered file count for the UI readout. */
export function zipFileCount(settings: Settings): number {
  let n = buildJobList(settings).length;
  if (settings.zip.favicon) n += FAVICON_FRAMES.length + 1; // frames + .ico
  if (settings.zip.manifest) n += 1; // site.webmanifest
  return n;
}

export async function exportZip(
  image: LoadedImage,
  settings: Settings,
  onProgress: (p: ZipProgress) => void
): Promise<Blob> {
  const specs = buildJobList(settings);
  const files: Record<string, Uint8Array> = {};
  let done = 0;

  // The favicon frames share sizes with the icon renders; count only once
  // toward progress by treating favicons as one logical step.
  const total = specs.length + (settings.zip.favicon ? 1 : 0) + (settings.zip.manifest ? 1 : 0);
  const encoder = new TextEncoder();

  const renderSpec = async (spec: OutputSpec): Promise<void> => {
    onProgress({ done, total, current: spec.path });
    const job: RenderJob = {
      w: spec.w,
      h: spec.h,
      format: "png",
      quality: 100,
      settings: renderSettingsOf(settings),
      maskablePadding: spec.maskablePadding,
    };
    const blob = await renderJob(image.source, job);
    files[spec.path] = new Uint8Array(await blob.arrayBuffer());
    done += 1;
  };

  for (const spec of specs) {
    await yieldToUi();
    await renderSpec(spec);
  }

  if (settings.zip.favicon) {
    onProgress({ done, total, current: "favicon.ico" });
    await yieldToUi();
    const entries: { size: number; bytes: Uint8Array }[] = [];
    for (const size of FAVICON_FRAMES) {
      const blob = await renderJob(image.source, {
        w: size,
        h: size,
        format: "png",
        quality: 100,
        settings: renderSettingsOf(settings),
      });
      entries.push({ size, bytes: new Uint8Array(await blob.arrayBuffer()) });
      files[`icons/favicon-${size}x${size}.png`] = entries[entries.length - 1].bytes;
    }
    files["favicon.ico"] = new Uint8Array(await buildIco(entries).arrayBuffer());
    done += 1;
  }

  if (settings.zip.manifest) {
    onProgress({ done, total, current: "site.webmanifest" });
    await yieldToUi();
    files["site.webmanifest"] = encoder.encode(buildWebManifest(settings.manifest));
    done += 1;
  }

  onProgress({ done: total, total, current: "Compressing ZIP" });
  await yieldToUi();
  const zipped = await new Promise<Uint8Array>((resolve, reject) => {
    zip(files, { level: 6 }, (err, data) => {
      if (err) reject(new Error("ZIP compression failed."));
      else resolve(data);
    });
  });
  return new Blob([new Uint8Array(zipped)], { type: "application/zip" });
}
