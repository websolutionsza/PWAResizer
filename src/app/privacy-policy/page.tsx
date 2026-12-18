import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — PWA Resizer",
  description:
    "PWA Resizer privacy policy: your images never leave your browser. 100% client-side processing, no uploads, no tracking.",
};

const section: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: "18px 20px",
  background: "var(--surface)",
  marginBottom: 16,
};

const h2: React.CSSProperties = { fontSize: "1.1rem", fontWeight: 700, marginBottom: 10 };

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: 20, paddingBottom: 48 }}>
      <p style={{ marginBottom: 16 }}>
        <Link href="/" className="btn btn-outline btn-sm" aria-label="Back to the resizer">
          ← Back to Resizer
        </Link>
      </p>
      <h1 style={{ fontSize: "1.6rem", marginBottom: 6 }}>Privacy Policy</h1>
      <p className="safe-zone-note" style={{ fontSize: "0.9rem", marginBottom: 20 }}>
        Your images never leave your browser. Last updated: December 2026.
      </p>

      <section style={section}>
        <h2 style={h2}>100% Client-Side Processing</h2>
        <p style={{ marginBottom: 8 }}>
          PWA Resizer is built with a privacy-first architecture. Every pixel you upload
          is processed locally on your device using the HTML5 Canvas API (and, where
          available, an in-browser Web Worker with OffscreenCanvas). There is no
          server-side upload, no cloud storage, and no tracking of your files.
        </p>
        <p>
          When you select an image, it is decoded into your browser&apos;s memory with
          the browser&apos;s image decoder. Resizing, masking, background compositing and
          format conversion all happen in JavaScript on your device, and the result is
          offered back to you as a direct download. At no point is your image data
          transmitted over the network.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>What we collect</h2>
        <p>
          PWA Resizer does not require an account, login, or any personal information.
          The application sets no tracking cookies, analytics pixels or fingerprinting
          scripts. We do not collect your name, email address, IP address, location or
          device identifiers.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>The only data stored on your device</h2>
        <p>
          Your display theme and the tool&apos;s settings (mask shape, background,
          quality, format, dimensions and similar preferences) are saved in{" "}
          <code>localStorage</code> under the keys <code>pwa-theme</code> and{" "}
          <code>pwa-resizer-settings-v1</code> so the app remembers them on your next
          visit. This data never leaves your browser and can be cleared at any time via
          your browser&apos;s site data settings.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>How image processing works</h2>
        <p style={{ marginBottom: 10 }}>
          Here is exactly what happens when you upload an image, step by step:
        </p>
        <div className="help-table-container">
          <table className="help-table">
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">What happens</th>
                <th scope="col">Leaves device?</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["1. File selection", "You pick a file via the system file picker or drag it onto the upload zone.", "No"],
                ["2. Decode", "The browser decodes the file into an ImageBitmap in memory (EXIF orientation respected).", "No"],
                ["3. Draw to Canvas", "The bitmap is drawn onto a canvas (or an OffscreenCanvas inside a Web Worker) with masks, padding and backgrounds applied.", "No"],
                ["4. Export to Blob", "canvas.toBlob() encodes the result as a PNG, JPEG or WebP binary blob in memory.", "No"],
                ["5. Offer download", "A temporary object URL is created and triggered as a download. The blob is revoked shortly after.", "No"],
              ].map(([step, what, leaves]) => (
                <tr key={step}>
                  <td>{step}</td>
                  <td>{what}</td>
                  <td>{leaves}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 10 }}>
          SVG files follow the same path — they are parsed as text, their intrinsic
          dimensions are read from the viewBox or width/height attributes, and they are
          rasterized onto the canvas at your chosen output size. The SVG source text
          never leaves your browser.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>Third-party resources</h2>
        <p>
          The app is fully self-contained: the interface font, the ZIP library (fflate)
          and all icons and images are bundled with the static site and served from the
          same origin as the app itself. No CDN, font service or analytics service is
          contacted, and no resource receives your image data. If you host the site
          yourself, nothing needs to be replaced — everything is local already.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>LocalStorage and cookies</h2>
        <p>
          The application uses localStorage only for the data described above. PWA
          Resizer does not set any cookies — not session cookies, not authentication
          cookies, and not tracking cookies. There are no advertising or analytics
          scripts embedded in the application.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>Your rights</h2>
        <p>
          Because PWA Resizer does not collect, store or transmit any personal data or
          image content, there is no personal data repository to access, correct or
          delete. Your images exist only in your browser&apos;s memory for the duration
          of your session and are discarded when you close the tab or navigate away.
        </p>
      </section>

      <section style={section}>
        <h2 style={h2}>Contact</h2>
        <p style={{ marginBottom: 8 }}>
          If you have questions about this privacy policy or how PWA Resizer handles
          data, you are welcome to reach out:
        </p>
        <p style={{ marginBottom: 4 }}>
          <strong>WhatsApp:</strong> +27 64 989 0296
        </p>
        <p style={{ marginBottom: 4 }}>
          <strong>Instagram:</strong> @websolutions.sa
        </p>
        <p>
          <strong>Website:</strong>{" "}
          <a href="https://websolutionssa.pages.dev/" target="_blank" rel="noopener noreferrer">
            websolutionssa.pages.dev
          </a>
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
