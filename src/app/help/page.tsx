import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help Guide — PWA Resizer",
  description:
    "Step-by-step user guide for PWA Resizer: uploads, maskable safe-zones, padding, backgrounds and exporting single files or full PWA ZIP packages.",
};

const stepCard: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: "18px 20px",
  background: "var(--surface)",
  marginBottom: 16,
};

const stepTitle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  fontSize: "1.05rem",
  fontWeight: 700,
  marginBottom: 10,
};

const stepNum: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 9,
  background: "var(--blue-soft)",
  color: "var(--blue)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 800,
  fontSize: "0.85rem",
  flexShrink: 0,
};

export default function HelpPage() {
  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: 20, paddingBottom: 48 }}>
      <p style={{ marginBottom: 16 }}>
        <Link href="/" className="btn btn-outline btn-sm" aria-label="Back to the resizer">
          ← Back to Resizer
        </Link>
      </p>
      <h1 style={{ fontSize: "1.6rem", marginBottom: 6 }}>User Guide</h1>
      <p className="safe-zone-note" style={{ fontSize: "0.9rem", marginBottom: 20 }}>
        A clear, step-by-step walkthrough covering image uploads, maskable safe-zones,
        padding and backgrounds, and exporting single files or full ZIP packages — all
        processed privately in your browser.
      </p>

      <section style={stepCard}>
        <h2 style={stepTitle}>
          <span style={stepNum}>1</span> Uploading Images
        </h2>
        <p style={{ marginBottom: 10 }}>
          PWA Resizer accepts <strong>PNG, JPEG, WebP and SVG</strong> files. Everything
          you upload stays on your device — the image is decoded into memory and drawn
          onto an HTML5 Canvas entirely in your browser. No file is ever transmitted to a
          server. HEIC/HEIF photos are detected and reported, since most browsers cannot
          decode them; convert them to JPEG first.
        </p>
        <p style={{ marginBottom: 10 }}>
          <strong>Single file upload.</strong> Click the dashed upload zone (or tap it on
          mobile). The file picker opens; pick an image and it loads into the preview with
          its dimensions, file size and filename shown beneath.
        </p>
        <p style={{ marginBottom: 10 }}>
          <strong>Multi-file drag and drop.</strong> Drag several files onto the zone, or
          hold Ctrl (Windows) / Cmd (macOS) to select multiple files. A thumbnail strip
          appears below the upload zone — click a thumbnail to make it active, use the
          small × to remove a file from the batch, and the counter badge in the card
          header shows how many images are loaded.
        </p>
        <p style={{ marginBottom: 10 }}>
          <strong>SVG files</strong> are rasterized cleanly at any chosen dimension. If
          your SVG has no intrinsic size, its viewBox is used as the source dimensions,
          defaulting to 512×512 if neither is present.
        </p>
        <p>
          <strong>Cropping before resizing.</strong> The crop button in the Preview card
          header opens a cropping overlay. Drag the blue selection box or its corner
          handles, then apply — the cropped result becomes the new active image.
        </p>
      </section>

      <section style={stepCard}>
        <h2 style={stepTitle}>
          <span style={stepNum}>2</span> Using the Maskable Safe-Zone Toggle
        </h2>
        <p style={{ marginBottom: 10 }}>
          Android adaptive (&ldquo;maskable&rdquo;) icons can be cropped by the device
          launcher into circles, squircles or teardrops. To survive every mask, keep the
          icon&apos;s important content inside a central safe zone — a circle with a
          diameter of 80% of the icon size.
        </p>
        <p style={{ marginBottom: 10 }}>
          Flip the <strong>Show maskable safe-zone</strong> toggle directly under the
          preview. A dashed circle appears over your preview marking the boundary. It is a
          preview guide only — never burned into the exported file.
        </p>
        <p style={{ marginBottom: 10 }}>
          The <strong>Android quick preset</strong> sets 512×512 and turns the safe zone
          on automatically. Apple touch icons and favicons do not need it; iOS applies its
          own mask, and favicons can use the full frame.
        </p>
      </section>

      <section style={stepCard}>
        <h2 style={stepTitle}>
          <span style={stepNum}>3</span> Adjusting Padding and Backgrounds
        </h2>
        <p style={{ marginBottom: 10 }}>
          The <strong>Canvas Background</strong> card places your image on a colored or
          transparent backdrop with adjustable padding — essential for maskable icons.
        </p>
        <p style={{ marginBottom: 10 }}>
          <strong>Solid:</strong> one flat color, ideal for a consistent brand
          background. <strong>Gradient:</strong> two stops plus an angle from 0° to 360°.
          <strong> Transparent:</strong> no fill — use PNG output, since JPEG has no
          transparency.
        </p>
        <p style={{ marginBottom: 10 }}>
          The <strong>padding slider</strong> (0–50%) insets your image by that percentage
          on every side. 10% padding plus the safe-zone overlay typically keeps your logo
          inside the protected area.
        </p>
        <p>
          Separately, the <strong>Edges and Mask</strong> card rounds the output itself
          (rounded, circle, squircle, teardrop, rounded hex) and can add a border stroke.
          Masks produce transparent corners, so PNG is the recommended format when a mask
          is active. The radius sliders in pixels and percent stay in sync — change one
          and the other follows.
        </p>
      </section>

      <section style={stepCard}>
        <h2 style={stepTitle}>
          <span style={stepNum}>4</span> Exporting Single Files vs ZIP Packages
        </h2>
        <p style={{ marginBottom: 10 }}>
          <strong>Single File</strong> exports the current image at the chosen dimensions
          and format (PNG, JPEG or WebP). File sizes are estimated live next to each
          format button so you can compare before exporting. Output names follow the base
          name you set, e.g. <code>logo-192x192.png</code>.
        </p>
        <p style={{ marginBottom: 10 }}>
          <strong>ZIP Package</strong> generates a complete PWA icon set: standard sizes
          (16–512) in <code>icons/</code>, Android maskable icons with padding in{" "}
          <code>android/</code>, iOS touch icons and seven splash ratios in{" "}
          <code>ios/</code> and <code>ios/splash/</code>, a multi-size{" "}
          <code>favicon.ico</code> in <code>favicons/</code>, Microsoft tiles in{" "}
          <code>microsoft-tiles/</code>, plus <code>manifest.json</code> and{" "}
          <code>browserconfig.xml</code>. A progress bar tracks generation. Each category
          can be toggled before exporting.
        </p>
        <p style={{ marginBottom: 10 }}>
          Renders run off the main thread where the browser supports it, so the interface
          stays responsive. Keep the tab focused during generation — some browsers
          throttle background work.
        </p>
        <p>
          The <strong>HTML Metadata Snippet</strong> card auto-generates ready-to-paste
          manifest and apple-touch-icon link tags based on your settings — copy it with
          the Copy button (it falls back to selecting the text if the clipboard is
          unavailable).
        </p>
      </section>

      <section style={stepCard}>
        <h2 style={stepTitle}>
          <span style={stepNum}>5</span> Settings, Reset and Offline Use
        </h2>
        <p style={{ marginBottom: 10 }}>
          Your mask, background, quality, format and other choices are remembered in{" "}
          <code>localStorage</code> and restored on your next visit. The{" "}
          <strong>Reset — start over</strong> button clears the loaded images and restores
          default settings.
        </p>
        <p>
          PWA Resizer is itself a PWA: install it from your browser menu and it works
          offline after the first load, thanks to a service worker that caches the static
          assets.
        </p>
      </section>

      <p style={{ marginTop: 24 }}>
        <Link href="/" className="btn btn-primary" style={{ maxWidth: 280 }}>
          ← Back to Resizer
        </Link>
      </p>
    </main>
  );
}
