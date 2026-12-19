/**
 * site.webmanifest generation from the manifest form, plus the three
 * framework-specific snippets (plain HTML, Next.js metadata, Vite).
 */

import { PWA_ICONS } from "./presets";
import type { ManifestForm } from "./types";

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

export function buildWebManifest(form: ManifestForm): string {
  const icons: ManifestIcon[] = PWA_ICONS.filter(
    (i) => i.w >= 192
  ).map((i) => ({
    src: `/${i.path}`,
    sizes: `${i.w}x${i.h}`,
    type: "image/png",
    purpose: "any",
  }));
  icons.push(
    { src: "/icons/maskable-192x192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
    { src: "/icons/maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    { src: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }
  );
  const manifest = {
    name: form.name || "My PWA App",
    short_name: form.shortName || form.name || "My App",
    description: `${form.name || "My PWA App"} progressive web app`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: form.themeColor,
    background_color: form.backgroundColor,
    icons,
  };
  return JSON.stringify(manifest, null, 2);
}

// ---------------------------------------------------------------------------
// Snippets
// ---------------------------------------------------------------------------

export type SnippetTarget = "html" | "next" | "vite";

export function buildSnippets(
  form: ManifestForm,
  baseName: string
): Record<SnippetTarget, string> {
  const name = baseName || "icon";

  const html = [
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${form.themeColor}">`,
    "",
    '<link rel="icon" type="image/x-icon" href="/favicon.ico">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192.png">',
    "",
    '<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
    `<meta name="apple-mobile-web-app-title" content="${form.shortName || form.name}">`,
  ].join("\n");

  const next = [
    "import type { Metadata } from 'next';",
    "",
    "export const metadata: Metadata = {",
    `  title: '${form.name || "My PWA App"}',`,
    `  description: '${form.name || "My PWA App"} progressive web app',`,
    "  manifest: '/site.webmanifest',",
    "  icons: {",
    "    icon: [",
    "      { url: '/favicon.ico' },",
    "      { url: '/icons/icon-32x32.png', sizes: '32x32', type: 'image/png' },",
    "      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },",
    "    ],",
    "    apple: [",
    "      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },",
    "    ],",
    "  },",
    "};",
    "",
    "export const viewport: Viewport = {",
    `  themeColor: '${form.themeColor}',`,
    "};",
  ].join("\n");

  const vite = [
    "// vite.config.ts",
    "import { defineConfig } from 'vite';",
    "import { VitePWA } from 'vite-plugin-pwa';",
    "",
    "export default defineConfig({",
    "  plugins: [",
    "    VitePWA({",
    "      manifest: {",
    `      name: '${form.name || "My PWA App"}',`,
    `      short_name: '${form.shortName || form.name}',`,
    `      theme_color: '${form.themeColor}',`,
    `      background_color: '${form.backgroundColor}',`,
    "      display: 'standalone',",
    "      icons: [",
    "        {",
    "          src: '/icons/icon-192x192.png',",
    "          sizes: '192x192',",
    "          type: 'image/png',",
    "        },",
    "        {",
    "          src: '/icons/icon-512x512.png',",
    "          sizes: '512x512',",
    "          type: 'image/png',",
    "        },",
    "        {",
    "          src: '/icons/maskable-512x512.png',",
    "          sizes: '512x512',",
    "          type: 'image/png',",
    "          purpose: 'maskable',",
    "        },",
    "      ],",
    "    },",
    "    registerType: 'autoUpdate',",
    "    includeAssets: ['favicon.ico', 'icons/apple-touch-icon.png'],",
    "    }),",
    "  ],",
    "});",
  ].join("\n");

  void name;
  return { html, next, vite };
}
