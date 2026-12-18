# PWA Resizer (Next.js · TypeScript · 100% client-side)

A precision PWA icon / image resizing tool. Everything runs in the browser:
no backend, no database, no API routes, no server-side image processing.

Built with Next.js (App Router) + strict TypeScript and exported as a fully
static site (`output: "export"`), so it deploys to Cloudflare Pages / Workers
as plain static assets.

## Features

- Drag-and-drop / multi-file upload (PNG, JPEG, WebP, SVG; HEIC detection)
- Live canvas preview with safe-zone overlay, crop tool, aspect lock
- Mask shapes (rounded, circle, squircle, teardrop, rounded hex), px/% radius,
  border stroke, solid/gradient/transparent background with padding
- Single-file export (PNG / JPEG / WebP) and full PWA ZIP package
  (icons, Android maskable, iOS touch + splash, favicon .ico, MS tiles,
  manifest.json, browserconfig.xml) with progress indicator
- HTML head-link snippet generator with clipboard copy
- Settings persisted in localStorage; installable PWA with offline service worker
- Accessible controls (real radio groups, labels, focus styles, aria-live)

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export into out/
```

## Deployment (Cloudflare Pages)

1. Push this repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - Framework preset: **Next.js (Static HTML Export)**
   - Build command: `npx next build`
   - Build output directory: `out`
4. Save & Deploy — Cloudflare runs `npm install` and the build for you.

No environment variables or secrets are needed.
