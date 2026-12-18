/**
 * Preset definitions: what each quick-preset and each ZIP bundle section
 * generates. Shared by the UI (file lists) and the export pipeline.
 */

export interface OutputSpec {
  /** Relative path inside the export/ZIP. */
  path: string;
  w: number;
  h: number;
  /** Maskable icons get automatic 10% safe-area padding. */
  maskablePadding?: boolean;
}

export interface PresetInfo {
  id: "android" | "ios" | "favicon" | "ms-tile";
  label: string;
  width: number;
  height: number;
  maskableZone: boolean;
  note: string;
  /** Files this preset conceptually represents (shown in the UI). */
  generates: string[];
}

export const PRESETS: PresetInfo[] = [
  {
    id: "android",
    label: "Android",
    width: 512,
    height: 512,
    maskableZone: true,
    note: "512×512 maskable icon. The safe zone (80% diameter) is shown over the preview.",
    generates: ["maskable-192x192.png", "maskable-512x512.png (with 10% padding)"],
  },
  {
    id: "ios",
    label: "iOS",
    width: 180,
    height: 180,
    maskableZone: false,
    note: "180×180 apple-touch-icon. Splash-screen ratios are included in the ZIP export.",
    generates: ["apple-touch-icon.png (180×180)", "splash screens (in ZIP export)"],
  },
  {
    id: "favicon",
    label: "Favicon",
    width: 32,
    height: 32,
    maskableZone: false,
    note: "32×32 PNG. A multi-size .ico is bundled in the ZIP export.",
    generates: ["icon-32x32.png", "favicon.ico (16/32/48, in ZIP export)"],
  },
  {
    id: "ms-tile",
    label: "MS Tile",
    width: 270,
    height: 270,
    maskableZone: false,
    note: "270×270 Microsoft tile graphic. The 310×150 wide tile is included in the ZIP.",
    generates: ["ms-tile-270x270.png", "ms-tile-310x150.png (in ZIP export)"],
  },
];

// ---------------------------------------------------------------------------
// ZIP package contents
// ---------------------------------------------------------------------------

export const PWA_ICONS: OutputSpec[] = [
  { path: "icons/icon-16x16.png", w: 16, h: 16 },
  { path: "icons/icon-32x32.png", w: 32, h: 32 },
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

export const ANDROID_MASKABLE: OutputSpec[] = [
  { path: "android/maskable-192x192.png", w: 192, h: 192, maskablePadding: true },
  { path: "android/maskable-512x512.png", w: 512, h: 512, maskablePadding: true },
];

export const IOS_ICONS: OutputSpec[] = [
  { path: "ios/apple-touch-icon.png", w: 180, h: 180 },
  { path: "ios/apple-touch-icon-120x120.png", w: 120, h: 120 },
  { path: "ios/apple-touch-icon-152x152.png", w: 152, h: 152 },
  { path: "ios/apple-touch-icon-167x167.png", w: 167, h: 167 },
];

/** Real device splash ratios (portrait), as in the original tool. */
export const IOS_SPLASH: OutputSpec[] = [
  { path: "ios/splash/apple-splash-640x1136.png", w: 640, h: 1136 },
  { path: "ios/splash/apple-splash-750x1334.png", w: 750, h: 1334 },
  { path: "ios/splash/apple-splash-1125x2436.png", w: 1125, h: 2436 },
  { path: "ios/splash/apple-splash-1242x2688.png", w: 1242, h: 2688 },
  { path: "ios/splash/apple-splash-1536x2048.png", w: 1536, h: 2048 },
  { path: "ios/splash/apple-splash-1668x2388.png", w: 1668, h: 2388 },
  { path: "ios/splash/apple-splash-2048x2732.png", w: 2048, h: 2732 },
];

export const MS_TILES: OutputSpec[] = [
  { path: "microsoft-tiles/ms-tile-70x70.png", w: 70, h: 70 },
  { path: "microsoft-tiles/ms-tile-150x150.png", w: 150, h: 150 },
  { path: "microsoft-tiles/ms-tile-270x270.png", w: 270, h: 270 },
  { path: "microsoft-tiles/ms-tile-310x310.png", w: 310, h: 310 },
  { path: "microsoft-tiles/ms-tile-310x150.png", w: 310, h: 150 },
];

export const FAVICON_PNGS: OutputSpec[] = [
  { path: "favicons/favicon-16x16.png", w: 16, h: 16 },
  { path: "favicons/favicon-32x32.png", w: 32, h: 32 },
  { path: "favicons/favicon-48x48.png", w: 48, h: 48 },
];

/** Exact pixel dimensions for the size-guide splash rows. */
export const SIZE_GUIDE_ROWS: {
  icon: string;
  size: string;
  purpose: string;
  width?: number;
  height?: number;
  maskable?: boolean;
}[] = [
  { icon: "Standard PWA", size: "192×192", purpose: "Standard Android/PWA icon", width: 192, height: 192 },
  { icon: "High-res PWA", size: "512×512", purpose: "High-resolution Android/PWA icon", width: 512, height: 512 },
  { icon: "iOS", size: "180×180", purpose: "apple-touch-icon for iOS home screen", width: 180, height: 180 },
  { icon: "Maskable PWA", size: "192×192", purpose: "Android adaptive icon (safe zone)", width: 192, height: 192, maskable: true },
  { icon: "Maskable PWA", size: "512×512", purpose: "Android adaptive icon (safe zone)", width: 512, height: 512, maskable: true },
  { icon: "Splash", size: "640×1136", purpose: "iPhone 5 / SE portrait splash", width: 640, height: 1136 },
  { icon: "Splash", size: "750×1334", purpose: "iPhone 6/7/8 portrait splash", width: 750, height: 1334 },
  { icon: "Splash", size: "1125×2436", purpose: "iPhone X/XS/11 Pro portrait splash", width: 1125, height: 2436 },
  { icon: "Splash", size: "1242×2688", purpose: "iPhone XS Max/11 Pro Max portrait splash", width: 1242, height: 2688 },
  { icon: "Splash", size: "1536×2048", purpose: "iPad portrait splash", width: 1536, height: 2048 },
  { icon: "Splash", size: "2048×2732", purpose: "iPad Pro 12.9\" portrait splash", width: 2048, height: 2732 },
];
