/// <reference lib="webworker" />

/**
 * Render worker: draws one output image on an OffscreenCanvas, off the UI
 * thread. Receives a transferred ImageBitmap plus settings, returns a Blob.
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
  /** Force Android-maskable treatment: 10% solid padding, transparent -> solid. */
  maskablePadding?: boolean;
}

export interface RenderResultMessage {
  jobId: number;
  ok: boolean;
  blob?: Blob;
  error?: string;
}

function handleMessage(msg: RenderJobMessage): void {
  try {
    let settings: RenderSettings = msg.settings;
    if (msg.maskablePadding) {
      const bg = { ...msg.settings.background };
      if (bg.type === "transparent") {
        bg.type = "solid";
        bg.color1 = msg.settings.background.color1;
      }
      bg.enabled = true;
      bg.padPct = 10;
      settings = { ...msg.settings, background: bg };
    }
    const { canvas, ctx } = createCanvas(msg.w, msg.h);
    renderToContext(ctx, msg.bitmap, msg.w, msg.h, settings);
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
        const out: RenderResultMessage = {
          jobId: msg.jobId,
          ok: false,
          error: err instanceof Error ? err.message : "Render failed.",
        };
        (self as unknown as Worker).postMessage(out);
      });
  } catch (err) {
    const out: RenderResultMessage = {
      jobId: msg.jobId,
      ok: false,
      error: err instanceof Error ? err.message : "Render failed.",
    };
    (self as unknown as Worker).postMessage(out);
  }
}

self.onmessage = (e: MessageEvent<RenderJobMessage>): void => {
  handleMessage(e.data);
};
