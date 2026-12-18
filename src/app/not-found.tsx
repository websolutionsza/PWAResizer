import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        maxWidth: 640,
        margin: "0 auto",
        padding: 24,
        minHeight: "70dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: 14,
      }}
    >
      <img src="/icons/icon-192.png" alt="PWA Resizer logo" width={72} height={72} style={{ borderRadius: 16 }} />
      <h1 style={{ fontSize: "2.2rem" }}>404</h1>
      <p style={{ color: "var(--text-muted)", maxWidth: 420 }}>
        This page could not be found. It may have been moved, or the link you followed
        may be outdated.
      </p>
      <Link href="/" className="btn btn-primary" style={{ maxWidth: 260 }}>
        ← Back to Resizer
      </Link>
    </main>
  );
}
