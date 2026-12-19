/**
 * Preset definitions: quick size presets and the ZIP bundle contents.
 * Shared by the sidebar UI (file lists, previews) and the export pipeline.
 */

import type { CropShape } from "./types";

export interface OutputSpec {
  /** Relative path inside the ZIP. */
  path: string;
  w: number;
  h: number;
  /** Android maskable assets: solid background + 10% padding, always. */
  maskablePadding?: boolean;
}

export interface SizePreset {
  id: string;
  label: string;
  note: string;
  width: number;
  height: number;
  shape: CropShape;
  radiusPct: number;
  paddingPct: number;
  maskableZone: boolean;
}

export const SIZE_PRESETS: SizePreset[] = [
  {
    id: "pwa-512",
    label: "PWA icon 512",
    note: "Standard high-resolution PWA icon (any purpose).",
    width: 512,
    height: 512,
    shape: "rounded",
    radiusPct: 0,
    paddingPct: 0,
    maskableZone: false,
  },
  {
    id: "maskable-512",
    label: "Maskable 512",
    note: "Android adaptive icon with a 10% safe padding and the 80% safe-zone overlay.",
    width: 512,
    height: 512,
    shape: "rounded",
    radiusPct: 0,
    paddingPct: 10,
    maskableZone: true,
  },
  {
    id: "ios-180",
    label: "iOS 180",
    note: "apple-touch-icon for the iOS home screen.",
    width: 180,
    height: 180,
    shape: "square",
    radiusPct: 0,
    paddingPct: 0,
    maskableZone: false,
  },
  {
    id: "favicon-32",
    label: "Favicon 32",
    note: "Browser-tab favicon; a multi-size .ico is included in the ZIP.",
    width: 32,
    height: 32,
    shape: "square",
    radiusPct: 0,
    paddingPct: 0,
    maskableZone: false,
  },
];

// ---------------------------------------------------------------------------
// ZIP package contents (organized /icons/ layout)
// ---------------------------------------------------------------------------

export const PWA_ICONS: OutputSpec[] = [
  { path: "icons/icon-16x16.png", w: 16, h: 16 },
  { path: "icons/icon-32x32.png", w: 32, h: 32 },
  { path: "icons/icon-48x48.png", w: 48, h: 48 },
  { path: "icons/icon-72x72.png", w: 72, h: 72 },
  { path: "icons/icon-96x96.png", w: 96, h: 96 },
  { path: "icons/icon-128x128.png", w: 128, h: 128 },
  { path: "icons/icon-144x144.png", w: 144, h: 144 },
  { path: "icons/icon-152x152.png", w: 152, h: 152 },
  { path: "icons/icon-192x192.png", w: 192, h: 192 },
  { path: "icons/icon-256x256.png", w: 256, h: 256 },
  { path: "icons/icon-384x384.png", w: 384, h: 384 },
  { path: "icons/icon-512x512.png", w: 512, h: 512 },
];

export const MASKABLE_ICONS: OutputSpec[] = [
  { path: "icons/maskable-192x192.png", w: 192, h: 192, maskablePadding: true },
  { path: "icons/maskable-512x512.png", w: 512, h: 512, maskablePadding: true },
];

export const APPLE_ICONS: OutputSpec[] = [
  { path: "icons/apple-touch-icon.png", w: 180, h: 180 },
  { path: "icons/apple-touch-icon-120x120.png", w: 120, h: 120 },
  { path: "icons/apple-touch-icon-152x152.png", w: 152, h: 152 },
  { path: "icons/apple-touch-icon-167x167.png", w: 167, h: 167 },
];

/** Real device splash ratios (portrait). */
export const SPLASH_SCREENS: OutputSpec[] = [
  { path: "icons/splash/apple-splash-640x1136.png", w: 640, h: 1136 },
  { path: "icons/splash/apple-splash-750x1334.png", w: 750, h: 1334 },
  { path: "icons/splash/apple-splash-1125x2436.png", w: 1125, h: 2436 },
  { path: "icons/splash/apple-splash-1242x2688.png", w: 1242, h: 2688 },
  { path: "icons/splash/apple-splash-1536x2048.png", w: 1536, h: 2048 },
  { path: "icons/splash/apple-splash-1668x2388.png", w: 1668, h: 2388 },
  { path: "icons/splash/apple-splash-2048x2732.png", w: 2048, h: 2732 },
];

export const MS_TILES: OutputSpec[] = [
  { path: "tiles/ms-tile-70x70.png", w: 70, h: 70 },
  { path: "tiles/ms-tile-150x150.png", w: 150, h: 150 },
  { path: "tiles/ms-tile-270x270.png", w: 270, h: 270 },
  { path: "tiles/ms-tile-310x310.png", w: 310, h: 310 },
  { path: "tiles/ms-tile-310x150.png", w: 310, h: 150 },
];

export const FAVICON_FRAMES = [16, 32, 48] as const;

/** Rows for the size reference table in the sidebar. */
export const SIZE_GUIDE_ROWS: {
  icon: string;
  size: string;
  purpose: string;
  width?: number;
  height?: number;
  maskable?: boolean;
}[] = [
  { icon: "PWA", size: "192x192", purpose: "Standard Android/PWA icon", width: 192, height: 192 },
  { icon: "PWA", size: "512x512", purpose: "High-resolution Android/PWA icon", width: 512, height: 512 },
  { icon: "iOS", size: "180x180", purpose: "apple-touch-icon for the iOS home screen", width: 180, height: 180 },
  { icon: "Maskable", size: "192x192", purpose: "Android adaptive icon (safe zone)", width: 192, height: 192, maskable: true },
  { icon: "Maskable", size: "512x512", purpose: "Android adaptive icon (safe zone)", width: 512, height: 512, maskable: true },
  { icon: "Splash", size: "1125x2436", purpose: "iPhone X/XS/11 Pro portrait splash", width: 1125, height: 2436 },
  { icon: "Splash", size: "2048x2732", purpose: "iPad Pro 12.9 portrait splash", width: 2048, height: 2732 },
];
