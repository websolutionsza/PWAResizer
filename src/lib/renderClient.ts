/**
 * Worker client: renders export images on a Web Worker (OffscreenCanvas)
 * when possible, with a main-thread fallback (e.g. SVG sources, browsers
 * without OffscreenCanvas, or worker startup failures).
 *
 * The source bitmap is cloned (not transferred) into the worker so it
 * remains usable for a main-thread retry or further renders.
 */

import { createCanvas, canvasToBlob, mimeForFormat, renderToContext } from "../lib/render";
import type { RenderSettings } from "../lib/types";
import type { RenderJobMessage, RenderResultMessage } from "../workers/render.worker";

export interface RenderJob {
  w: number;
  h: number;
  format: "png" | "jpeg" | "webp";
  quality: number;
  settings: RenderSettings;
  /** Force Android-maskable treatment: 10% solid padding, transparent -> solid. */
  maskablePadding?: boolean;
}

let workerInstance: Worker | null = null;
let workerBroken = false;
let jobIdCounter = 0;

function getWorker(): Worker | null {
  if (workerBroken) return null;
  if (workerInstance) return workerInstance;
  try {
    workerInstance = new Worker(
      new URL("../workers/render.worker.ts", import.meta.url)
    );
    return workerInstance;
  } catch {
    workerBroken = true;
    return null;
  }
}

/** Yield to the event loop so progress updates can paint between renders. */
export function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function applyMaskableOverrides(
  job: RenderJob,
  settings: RenderSettings
): RenderSettings {
  if (!job.maskablePadding) return settings;
  const bg = { ...settings.background };
  if (bg.type === "transparent") bg.type = "solid";
  bg.enabled = true;
  bg.padPct = 10;
  return { ...settings, background: bg };
}

export function renderOnMainThread(
  source: ImageBitmap | HTMLImageElement,
  job: RenderJob
): Promise<Blob> {
  const settings = applyMaskableOverrides(job, job.settings);
  const { canvas, ctx } = createCanvas(job.w, job.h);
  renderToContext(ctx, source, job.w, job.h, settings);
  return canvasToBlob(
    canvas,
    mimeForFormat(job.format),
    job.format === "png" ? undefined : job.quality / 100
  );
}

function isImageBitmap(src: ImageBitmap | HTMLImageElement): src is ImageBitmap {
  if (typeof HTMLImageElement !== "undefined" && src instanceof HTMLImageElement) {
    return false;
  }
  return typeof (src as ImageBitmap).close === "function";
}

/** Render one image. `source` must be an ImageBitmap for the worker path. */
export function renderJob(
  source: ImageBitmap | HTMLImageElement,
  job: RenderJob
): Promise<Blob> {
  const worker = isImageBitmap(source) ? getWorker() : null;
  if (!worker) return renderOnMainThread(source, job);

  const jobId = ++jobIdCounter;
  const msg: RenderJobMessage = {
    jobId,
    bitmap: source as ImageBitmap,
    w: job.w,
    h: job.h,
    format: job.format,
    quality: job.quality,
    settings: job.settings,
    maskablePadding: job.maskablePadding,
  };

  return new Promise<Blob>((resolve, reject) => {
    const timeout = setTimeout(() => {
      worker.removeEventListener("message", handler);
      workerBroken = true;
      reject(new Error("Worker render timed out."));
    }, 30000);
    const handler = (e: MessageEvent<RenderResultMessage>): void => {
      if (e.data.jobId !== jobId) return;
      clearTimeout(timeout);
      worker.removeEventListener("message", handler);
      if (e.data.ok && e.data.blob) {
        resolve(e.data.blob);
      } else {
        workerBroken = true;
        reject(new Error(e.data.error || "Worker render failed."));
      }
    };
    worker.addEventListener("message", handler);
    const onWorkerError = (): void => {
      clearTimeout(timeout);
      worker.removeEventListener("error", onWorkerError);
      workerBroken = true;
      reject(new Error("Worker failed to start."));
    };
    worker.addEventListener("error", onWorkerError);
    // Structured clone (not transfer): the bitmap stays usable for retries.
    worker.postMessage(msg);
  }).catch(() => renderOnMainThread(source, job));
}
