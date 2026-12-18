# Deploying PWA Resizer to Cloudflare — browser-only workflow

This project is a **fully static** Next.js site (`output: "export"`). There is no
server code, no API routes, no database. Cloudflare runs `npm install` and the
production build for you — you never need a local terminal.

## What changed vs. your current deployment

Your live site (`pwaresizer.websolutionssa.workers.dev`) is a single static
HTML file served by a Worker. The new version is a Next.js/TypeScript app that
builds to the same kind of static output. The recommended path is
**Cloudflare Pages** (it has first-class Next.js static support, build
automation, and instant rollbacks). Nothing is changed on your existing Worker
until you decide to switch — the two can run side by side while you verify.

## Step-by-step (Cloudflare Pages, all in the dashboard)

### 1. Put the code on GitHub

1. Download and unzip the project (this folder — everything except
   `node_modules/`, `.next/`, `out/`).
2. GitHub.com → **New repository** → name it e.g. `pwa-resizer` → Public or
   Private (Pages works with both) → Create.
3. Use the **"uploading an existing file"** link on the empty repo page and
   drag the project files in (keep the folder structure), or use GitHub's web
   editor. Commit to `main`.

### 2. Create the Pages project

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** tab →
   **Connect to Git**.
2. Authorize GitHub, select the `pwa-resizer` repository → **Begin setup**.
3. Build settings:
   - **Project name**: `pwa-resizer` (this becomes `pwa-resizer.pages.dev`)
   - **Production branch**: `main`
   - **Framework preset**: **Next.js (Static HTML Export)**
   - **Build command**: `npx next build`
   - **Build output directory**: `out`
4. **Environment variables**: none needed. Leave everything else default.
5. Click **Save and Deploy**. Cloudflare installs dependencies and builds
   (~1–2 minutes). Every push to `main` redeploys automatically; pull requests
   get preview URLs.

### 3. Verify

Open the `*.pages.dev` URL and run through: upload an image, check the live
preview, export a single file, switch to ZIP Package and download, open
`/help/` and `/privacy-policy/`. Check the deploy log for a clean build.

### 4. (Optional) Move your domain

- To serve the new app from a custom domain: Pages project → **Custom
  domains** → **Set up a custom domain** → follow the CNAME instructions.
- The old Worker keeps running at `pwaresizer.websolutionssa.workers.dev`
  until you retire it. When you're happy with the new site you can simply
  leave the Worker as-is (both stay online), or delete/park it — that is your
  call and nothing in this migration touches it.

### Rollback

Cloudflare Pages keeps every deployment. Pages project → **Deployments** →
open a previous deployment → **⋯ → Restore this deployment**. Instant and
non-destructive. You can also `git revert` a bad commit and push.

## Alternative: keep using a Worker

If you prefer to stay on Workers, the static `out/` folder can be served by a
Worker using [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
(`wrangler.jsonc` with `"assets": { "directory": "out" }`). That requires
running a build + `wrangler deploy` (CLI), or uploading assets through the
dashboard's Worker editor — Pages is the better fit for your browser-only
workflow, which is why it is the documented path here.

## Local development (optional)

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # static export into out/
```
