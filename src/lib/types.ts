/**
 * Shared types. The transform uses *relative* units (fractions of the frame
 * size) so the same settings render identically at 512px export size and at
 * a 16px browser-tab preview.
 */

export type CropShape = "square" | "rounded" | "circle" | "squircle" | "teardrop" | "hex";
export type OutputFormat = "png" | "jpeg" | "webp";
export type BackgroundType = "solid" | "gradient" | "transparent";
export type ExportMode = "single" | "zip";

export interface Transform {
  /** Horizontal shift as a fraction of the frame width (-0.5 to 0.5). */
  offsetX: number;
  /** Vertical shift as a fraction of the frame height. */
  offsetY: number;
  /** 1 = the image covers the padded frame area exactly. */
  scale: number;
}

export interface BackgroundSettings {
  enabled: boolean;
  type: BackgroundType;
  color1: string;
  color2: string;
  angle: number;
}

export interface BorderSettings {
  width: number;
  color: string;
}

export interface FrameSettings {
  shape: CropShape;
  /** Corner radius for the "rounded" shape, as % of the shortest side. */
  radiusPct: number;
  /** Padding around the image inside the frame, % of the shortest side. */
  paddingPct: number;
  background: BackgroundSettings;
  border: BorderSettings;
}

export interface ManifestForm {
  name: string;
  shortName: string;
  themeColor: string;
  backgroundColor: string;
}

export interface ZipOptions {
  pwaIcons: boolean;
  maskable: boolean;
  apple: boolean;
  splash: boolean;
  favicon: boolean;
  tiles: boolean;
  manifest: boolean;
}

export interface Settings {
  width: number;
  height: number;
  lockAspect: boolean;
  transform: Transform;
  frame: FrameSettings;
  format: OutputFormat;
  quality: number;
  exportMode: ExportMode;
  zip: ZipOptions;
  baseName: string;
  manifest: ManifestForm;
  maskableZone: boolean;
}

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;

export const DEFAULT_SETTINGS: Settings = {
  width: 512,
  height: 512,
  lockAspect: true,
  transform: { offsetX: 0, offsetY: 0, scale: 1 },
  frame: {
    shape: "rounded",
    radiusPct: 12,
    paddingPct: 0,
    background: {
      enabled: false,
      type: "solid",
      color1: "#2563eb",
      color2: "#0b0d10",
      angle: 135,
    },
    border: { width: 0, color: "#ffffff" },
  },
  format: "png",
  quality: 90,
  exportMode: "single",
  zip: {
    pwaIcons: true,
    maskable: true,
    apple: true,
    splash: true,
    favicon: true,
    tiles: true,
    manifest: true,
  },
  baseName: "icon",
  manifest: {
    name: "My PWA App",
    shortName: "My App",
    themeColor: "#2563eb",
    backgroundColor: "#ffffff",
  },
  maskableZone: false,
};

/** A decoded source image, ready to render. */
export interface LoadedImage {
  id: string;
  name: string;
  bytes: number;
  width: number;
  height: number;
  aspect: number;
  isSvg: boolean;
  source: ImageBitmap | HTMLImageElement;
  thumbUrl: string;
}

/** Everything that affects rendered pixels. */
export interface RenderSettings {
  transform: Transform;
  frame: FrameSettings;
}

export interface RenderOptions {
  /** Dashed maskable safe-zone circle (preview only). */
  maskableZone?: boolean;
  /** Darken everything outside the clip shape (preview only). */
  overlay?: boolean;
  /** Maskable ZIP assets: solid background + 10% padding, always. */
  maskablePadding?: boolean;
}

/** Context type that works on the main thread and in a Web Worker. */
export type AnyCanvasRenderingContext2D =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;
