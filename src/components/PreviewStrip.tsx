"use client";

/**
 * Real-world preview tiles: browser tab (16px), iOS home screen (60px
 * rounded mask), Android launcher (circular adaptive mask) and a splash
 * screen. All rendered from the SAME render pipeline as the export.
 */

import { useEffect, useRef } from "react";
import { renderToContext } from "../lib/render";
import type { LoadedImage, Settings } from "../lib/types";

interface PreviewStripProps {
  image: LoadedImage | null;
  settings: Settings;
}

function PreviewCanvas({
  image,
  settings,
  w,
  h,
  maskablePadding,
  className,
  scale,
}: {
  image: LoadedImage;
  settings: Settings;
  w: number;
  h: number;
  maskablePadding?: boolean;
  className?: string;
  scale: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    renderToContext(ctx, image.source, w, h, {
      transform: settings.transform,
      frame: settings.frame,
    }, { maskablePadding });
  }, [image, settings, w, h, maskablePadding]);
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: w * scale, height: h * scale }}
      role="img"
      aria-label={`${w} by ${h} pixel preview`}
    />
  );
}

export default function PreviewStrip({ image, settings }: PreviewStripProps) {
  if (!image) {
    return (
      <div className="preview-strip">
        {["Browser tab", "iOS home screen", "Android launcher", "Splash screen"].map((t) => (
          <div key={t} className="preview-tile">
            <div className="preview-tile-header">{t}</div>
            <div className="preview-tile-body">
              <span className="note">Upload an image to see this preview.</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const appName = settings.manifest.shortName || settings.manifest.name || "My App";

  return (
    <div className="preview-strip">
      <div className="preview-tile">
        <div className="preview-tile-header">
          <span>Browser tab</span>
          <span className="preview-tile-meta">16 px</span>
        </div>
        <div className="preview-tile-body">
          <div style={{ width: "100%" }}>
            <div className="tab-mock">
              <PreviewCanvas image={image} settings={settings} w={16} h={16} scale={1} />
              <span className="title">{appName}</span>
              <span className="close" aria-hidden="true">×</span>
            </div>
            <div
              style={{
                height: 18,
                background: "var(--elevated)",
                border: 1,
                borderColor: "var(--border)",
                borderStyle: "solid",
                borderTop: "none",
                borderRadius: "0 0 6px 6px",
              }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <div className="preview-tile">
        <div className="preview-tile-header">
          <span>iOS home screen</span>
          <span className="preview-tile-meta">180 px</span>
        </div>
        <div className="preview-tile-body">
          <div className="ios-mock">
            <div className="app-icon">
              <PreviewCanvas image={image} settings={settings} w={180} h={180} scale={60 / 180} />
            </div>
            <span className="label">{appName}</span>
          </div>
        </div>
      </div>

      <div className="preview-tile">
        <div className="preview-tile-header">
          <span>Android launcher</span>
          <span className="preview-tile-meta">maskable 192 px</span>
        </div>
        <div className="preview-tile-body">
          <div className="android-mock">
            <div className="app-icon">
              <PreviewCanvas
                image={image}
                settings={settings}
                w={192}
                h={192}
                maskablePadding
                scale={56 / 192}
              />
            </div>
            <span className="label">{appName}</span>
          </div>
        </div>
      </div>

      <div className="preview-tile">
        <div className="preview-tile-header">
          <span>Splash screen</span>
          <span className="preview-tile-meta">750 x 1334</span>
        </div>
        <div className="preview-tile-body">
          <div className="splash-mock" style={{ maxWidth: 120 }}>
            <PreviewCanvas image={image} settings={settings} w={750} h={1334} scale={120 / 750} />
          </div>
        </div>
      </div>
    </div>
  );
}
