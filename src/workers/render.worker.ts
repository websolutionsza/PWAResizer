/// <reference lib="webworker" />

/**
 * Render worker: draws one output image on an OffscreenCanvas, off the UI
 * thread. Receives an ImageBitmap plus settings, returns a Blob.
 * renderToContext already handles maskablePadding via RenderOptions.
 */

import { createCanvas, canvasToBlob, renderToContext, mimeForFormat } from "../lib/render";
import type { RenderSettings } from "../lib/types";

export interface RenderJobMessage {
  jobId: number;
  bitmap: ImageBitmap;
  w: number;
  h: number;
  format: "png" | "jpeg" | "webp";
  quality: number;
  settings: RenderSettings;
  /** Android maskable ZIP assets: solid background and 10% padding. */
  maskablePadding?: boolean;
}

export interface RenderResultMessage {
  jobId: number;
  ok: boolean;
  blob?: Blob;
  error?: string;
}

function handleMessage(msg: RenderJobMessage): void {
  const fail = (error: string): void => {
    const out: RenderResultMessage = { jobId: msg.jobId, ok: false, error };
    (self as unknown as Worker).postMessage(out);
  };
  try {
    const { canvas, ctx } = createCanvas(msg.w, msg.h);
    renderToContext(ctx, msg.bitmap, msg.w, msg.h, msg.settings, {
      maskablePadding: msg.maskablePadding,
    });
    canvasToBlob(
      canvas,
      mimeForFormat(msg.format),
      msg.format === "png" ? undefined : msg.quality / 100
    )
      .then((blob) => {
        const out: RenderResultMessage = { jobId: msg.jobId, ok: true, blob };
        (self as unknown as Worker).postMessage(out, [blob]);
      })
      .catch((err: unknown) => {
        fail(err instanceof Error ? err.message : "Render failed.");
      });
  } catch (err) {
    fail(err instanceof Error ? err.message : "Render failed.");
  }
}

self.onmessage = (e: MessageEvent<RenderJobMessage>): void => {
  handleMessage(e.data);
};
