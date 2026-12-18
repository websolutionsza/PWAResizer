/**
 * Shared types for the whole app. These are the single source of truth
 * for every setting that affects rendering or export.
 */

export type MaskShape = "rounded" | "circle" | "squircle" | "teardrop" | "hex";
export type OutputFormat = "png" | "jpeg" | "webp";
export type BackgroundType = "solid" | "gradient" | "transparent";
export type ExportMode = "single" | "zip";

export interface MaskSettings {
  enabled: boolean;
  shape: MaskShape;
  /** Corner radius in pixels (0 = off). */
  radiusPx: number;
  /** Corner radius as % of the shortest side (0-50, 0 = off). */
  radiusPct: number;
}

export interface BorderSettings {
  width: number;
  color: string;
  /** true = stroke drawn outward from the edge, false = inward. */
  outer: boolean;
}

export interface BackgroundSettings {
  enabled: boolean;
  type: BackgroundType;
  color1: string;
  /** Second stop, only used for gradient. */
  color2: string;
  /** Gradient angle in degrees (0-360). */
  angle: number;
  /** Padding around the image as % of canvas size (0-50). */
  padPct: number;
}

export interface ZipOptions {
  android: boolean;
  ios: boolean;
  favicon: boolean;
  manifest: boolean;
}

export interface Settings {
  width: number;
  height: number;
  lockAspect: boolean;
  format: OutputFormat;
  /** JPEG/WebP quality 0-100. Ignored for PNG. */
  quality: number;
  mask: MaskSettings;
  border: BorderSettings;
  background: BackgroundSettings;
  /** Overlay the Android maskable-icon safe-zone circle on the preview. */
  maskableZone: boolean;
  exportMode: ExportMode;
  zip: ZipOptions;
  /** Base filename for exports, e.g. "my-icon" -> my-icon-192x192.png */
  baseName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  width: 192,
  height: 192,
  lockAspect: true,
  format: "png",
  quality: 95,
  mask: { enabled: false, shape: "rounded", radiusPx: 0, radiusPct: 0 },
  border: { width: 0, color: "#ffffff", outer: false },
  background: {
    enabled: false,
    type: "solid",
    color1: "#4da6ff",
    color2: "#08080f",
    angle: 135,
    padPct: 10,
  },
  maskableZone: false,
  exportMode: "single",
  zip: { android: true, ios: true, favicon: true, manifest: true },
  baseName: "icon",
};

/** A decoded source image, ready to render. */
export interface LoadedImage {
  id: string;
  name: string;
  /** File size in bytes. */
  bytes: number;
  width: number;
  height: number;
  aspect: number;
  isSvg: boolean;
  /** Decoded source: ImageBitmap for raster files, HTMLImageElement for SVG. */
  source: ImageBitmap | HTMLImageElement;
  /** Object URL for thumbnails (revoked on removal). */
  thumbUrl: string;
}

/** The subset of settings that actually changes pixels. */
export interface RenderSettings {
  mask: MaskSettings;
  border: BorderSettings;
  background: BackgroundSettings;
}

/** Context type that works both on the main thread and in a Web Worker. */
export type AnyCanvasRenderingContext2D =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;
