import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Guide — PWA Resizer",
  description:
    "How to use PWA Resizer: the interactive crop stage, shapes, zoom, trimming, presets, real-world previews, and single-file or ZIP export. All processing stays in your browser.",
};

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 8,
  padding: "16px 20px",
  background: "var(--panel)",
  marginBottom: 14,
};

const h2: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  fontSize: 15,
  fontWeight: 700,
  marginBottom: 8,
};

const num: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: 6,
  background: "var(--accent-soft)",
  color: "var(--accent-text)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 700,
  fontSize: 12,
  flexShrink: 0,
};

export default function HelpPage() {
  return (
    <main style={{ maxWidth: 780, margin: "0 auto", padding: 20, paddingBottom: 48 }}>
      <p style={{ marginBottom: 14 }}>
        <Link href="/" className="btn btn-secondary btn-sm">
          Back to the workspace
        </Link>
      </p>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Guide</h1>
      <p className="note" style={{ marginBottom: 18 }}>
        PWA Resizer generates app icons, favicons, splash screens and manifest packages.
        Every pixel is processed by your own browser; nothing is uploaded anywhere.
      </p>

      <section style={card}>
        <h2 style={h2}>
          <span style={num}>1</span> Loading an image
        </h2>
        <p style={{ marginBottom: 8 }}>
          Click <strong>Upload</strong>, drag files onto the crop stage, or paste an
          image straight from the clipboard with <strong>Ctrl V</strong> (Cmd V on
          macOS). PNG, JPEG, WebP and SVG are accepted; HEIC photos are reported since
          browsers cannot decode them. Multiple files stack up in the thumbnail strip
          at the top, and clicking a thumbnail switches the active image.
        </p>
        <p>
          If a photo has uneven transparent margins, press <strong>Trim empty
          space</strong> in the stage controls. It scans the alpha channel and crops to
          the visible content before any shape crop is applied.
        </p>
      </section>

      <section style={card}>
        <h2 style={h2}>
          <span style={num}>2</span> The crop stage
        </h2>
        <p style={{ marginBottom: 8 }}>
          The stage shows your frame with a semi-transparent mask over the area that
          will be cut away, so what you see is exactly what exports. <strong>Drag</strong>
          the canvas to pan. <strong>Scroll</strong> to zoom, or use the zoom slider
          and the plus and minus buttons. <strong>Reset view</strong> recenters at
          100%.
        </p>
        <p style={{ marginBottom: 8 }}>
          Pick a crop shape in the stage controls: square, rounded square, circle,
          squircle, teardrop or hexagon. The corner radius slider (Size and Export
          tabs) adjusts the rounded-square shape, and the padding slider shrinks the
          image inside the frame, which is what maskable Android icons need.
        </p>
        <p>
          The real-world previews under the stage render the same image as a browser
          tab favicon, an iOS home screen icon, an Android launcher icon and a splash
          screen, so you can check legibility at each size before exporting.
        </p>
      </section>

      <section style={card}>
        <h2 style={h2}>
          <span style={num}>3</span> Exporting
        </h2>
        <p style={{ marginBottom: 8 }}>
          <strong>Single file</strong> exports the frame at the set dimensions in PNG,
          JPEG or WebP, with a quality slider for the lossy formats. The download bar
          shows a live size estimate, for example <code>~38 KB</code>, next to the
          button.
        </p>
        <p style={{ marginBottom: 8 }}>
          <strong>ZIP package</strong> renders a complete asset kit: PWA icons from 16
          to 512 px, Android maskable icons with 10% safe padding, Apple touch icons,
          iOS splash screens, a real multi-frame <code>favicon.ico</code> (16, 32 and
          48 px), MS tiles, and a <code>site.webmanifest</code> generated from the
          manifest form in the Export tab. Each group can be toggled, and a progress
          bar tracks generation.
        </p>
        <p>
          Exports render on a background worker thread where the browser supports it,
          keeping the interface responsive even for large sources.
        </p>
      </section>

      <section style={card}>
        <h2 style={h2}>
          <span style={num}>4</span> Presets, colors and snippets
        </h2>
        <p style={{ marginBottom: 8 }}>
          The <strong>Presets</strong> tab sets common targets in one click (PWA 512,
          maskable 512, iOS 180, favicon 32), including shape and safe-zone defaults.
          The <strong>Size</strong> tab has exact dimension fields plus a reference
          table with one-click Apply.
        </p>
        <p style={{ marginBottom: 8 }}>
          PWA Resizer extracts the dominant color of your image and offers it as the
          manifest theme color, background color, or frame background via the
          <strong> Use image color</strong> buttons.
        </p>
        <p>
          The <strong>Snippets</strong> tab generates ready-to-paste install code for
          plain HTML, Next.js metadata and vite-plugin-pwa, kept in sync with your
          manifest form as you type. Your format, quality, shape, padding and theme
          choices persist in localStorage across visits.
        </p>
      </section>

      <p style={{ marginTop: 20 }}>
        <Link href="/" className="btn btn-primary" style={{ maxWidth: 260 }}>
          Back to the workspace
        </Link>
      </p>
    </main>
  );
}
