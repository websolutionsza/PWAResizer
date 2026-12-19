# PWA Resizer (Next.js · TypeScript · 100% client-side)

A developer-grade PWA asset generator with an interactive shape crop stage.
Everything runs in the browser: no backend, no database, no API routes, no
server-side image processing.

Built with Next.js (App Router) + strict TypeScript and exported as a fully
static site (`output: "export"`), so it deploys to Cloudflare Pages / Workers
as plain static assets.

## Workspace

- Two-zone desktop layout (65/35): interactive stage left, sticky settings
  sidebar right; stacks to one column on mobile
- Crop stage: pan by dragging (pointer events, mouse + touch), zoom with the
  wheel, slider or buttons, semi-transparent mask overlay showing exactly
  what will be cropped, shapes: square, rounded square, circle, squircle,
  teardrop, hexagon
- Real-world previews: browser tab (16 px), iOS home screen, Android launcher
  (maskable) and splash screen, all rendered from the same pipeline as export
- Trim empty space: alpha-channel scan removes uneven transparent margins
- Clipboard paste (Ctrl V / Cmd V) loads images directly into the stage

## Export

- Single file: PNG / JPEG / WebP with a quality slider and a live size
  estimate next to the download button
- ZIP package: PWA icons (16 to 512), maskable icons with 10% safe padding,
  Apple touch icons, iOS splash screens, MS tiles, a real multi-frame
  favicon.ico (16/32/48) and a generated site.webmanifest, each group
  toggleable, with progress
- Manifest form (name, short_name, theme_color, background_color) feeds both
  the webmanifest and the framework snippets
- Dominant color extraction suggests theme/background colors from the image
- Snippets for plain HTML, Next.js metadata and vite-plugin-pwa
- Renders run on a Web Worker (OffscreenCanvas) with a main-thread fallback

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export into out/
```

## Deployment

See DEPLOYMENT.md. Cloudflare Pages runs install and build for you; no
environment variables are needed.
